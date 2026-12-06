import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { clientsClaim } from 'workbox-core';

const API_URL = (import.meta.env.VITE_API_URL || 'https://fintrack-api.mibersduoanam.my.id').replace(/\/$/, '');

self.skipWaiting();
clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')));

self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      clients.forEach((c) => c.postMessage({ type: 'ft:notification' }));
      return self.registration.showNotification(data.title || 'FinTrack', {
        body: data.body || '',
        icon: '/wallet-icon-192.png',
        badge: '/badge-96.png',
        tag: data.tag || 'fintrack',
        renotify: true,
        vibrate: [180, 80, 180, 80, 320],
        timestamp: Date.now(),
        data: { url: data.url || '/dashboard' },
      });
    }),
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  const old = event.oldSubscription;
  event.waitUntil((async () => {
    const options = old?.options || { userVisibleOnly: true, applicationServerKey: (await (await fetch(`${API_URL}/push/key`)).json()).key };
    const fresh = event.newSubscription || await self.registration.pushManager.subscribe(options);
    if (!old?.endpoint) return;
    await fetch(`${API_URL}/push/renew`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ old_endpoint: old.endpoint, ...fresh.toJSON() }),
    });
  })().catch(() => {}));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/dashboard', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
