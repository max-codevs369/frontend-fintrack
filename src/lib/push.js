import { api } from './api';

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export function isIOSWithoutInstall() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return ios && !standalone;
}

function keyToBytes(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function enablePush() {
  if (!pushSupported()) throw new Error('Browser ini belum mendukung notifikasi push.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Izin notifikasi ditolak. Aktifkan lewat pengaturan situs di browser.');
  const reg = await navigator.serviceWorker.ready;
  const { key } = await api('/push/key', { auth: false });
  if (!key) throw new Error('Server belum siap mengirim notifikasi.');
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const current = sub.options?.applicationServerKey;
    const fresh = keyToBytes(key);
    const same = current && new Uint8Array(current).every((b, i) => b === fresh[i]);
    if (!same) {
      await sub.unsubscribe();
      sub = null;
    }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(key) });
  await api('/push/subscribe', { method: 'POST', body: sub.toJSON() });
  localStorage.removeItem('ft_push_off');
  return sub;
}

export async function syncPush() {
  if (!pushSupported() || Notification.permission !== 'granted' || localStorage.getItem('ft_push_off') === '1') return;
  try {
    await enablePush();
  } catch {
    return;
  }
}

export async function disablePush() {
  localStorage.setItem('ft_push_off', '1');
  const sub = await currentSubscription();
  if (!sub) return;
  await api('/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }).catch(() => {});
  await sub.unsubscribe();
}
