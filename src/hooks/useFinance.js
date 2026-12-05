import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { playSound } from '../lib/sound';

const EMPTY = {
  user: null, pushDevices: 0, transactions: [], wallets: [], budgets: [],
  recurring: [], goals: [], insights: null, notifications: [], unread: 0,
};

function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

export default function useFinance() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const busy = useRef(false);
  const lastSeen = useRef(null);

  const patch = useCallback((p) => setData(d => ({ ...d, ...p })), []);

  const loadAll = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const me = await api('/me');
      const flag = `ft_synced_${me.user.id}`;
      if (!localStorage.getItem(flag)) {
        const wallets = readLocal('ft_wallets').map(w => ({
          name: w.name, type: w.type, color: w.color, initial_balance: parseFloat(w.balance) || 0,
        }));
        const budgets = readLocal('ft_budgets').map(b => ({ category: b.category, limit: parseFloat(b.limit) || 0 }));
        await api('/wallets/bootstrap', { method: 'POST', body: { wallets, budgets } });
        localStorage.setItem(flag, '1');
        localStorage.removeItem('ft_wallets');
        localStorage.removeItem('ft_budgets');
      }
      const [w, t, b, r, g, i, n] = await Promise.all([
        api('/wallets'), api('/transactions'), api('/budgets'), api('/recurring'),
        api('/goals'), api('/insights'), api('/notifications'),
      ]);
      localStorage.setItem('ft_username', me.user.name);
      setData({
        user: me.user, pushDevices: me.push_devices, wallets: w.wallets, transactions: t.transactions,
        budgets: b.budgets, recurring: r.recurring, goals: g.goals, insights: i,
        notifications: n.notifications, unread: n.unread,
      });
      setOffline(false);
    } catch (e) {
      if (e.offline) setOffline(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  const refreshMoney = useCallback(async () => {
    const [w, t, b, i, n] = await Promise.all([
      api('/wallets'), api('/transactions'), api('/budgets'), api('/insights'), api('/notifications'),
    ]);
    patch({ wallets: w.wallets, transactions: t.transactions, budgets: b.budgets, insights: i, notifications: n.notifications, unread: n.unread });
  }, [patch]);

  const refreshNotifications = useCallback(async () => {
    try {
      const n = await api('/notifications');
      patch({ notifications: n.notifications, unread: n.unread });
      setOffline(false);
    } catch (e) {
      if (e.offline) setOffline(true);
    }
  }, [patch]);

  useEffect(() => {
    const list = data.notifications;
    if (loading) return;
    const newest = list.reduce((m, n) => Math.max(m, n.id), 0);
    if (lastSeen.current !== null) {
      const fresh = list.filter(n => n.id > lastSeen.current && !n.read);
      if (fresh.length) {
        playSound(fresh[0].kind);
        window.dispatchEvent(new CustomEvent('ft:new-notification', { detail: { ...fresh[0], count: fresh.length } }));
      }
    }
    lastSeen.current = Math.max(lastSeen.current ?? 0, newest);
  }, [data.notifications, loading]);

  useEffect(() => {
    const id = setTimeout(loadAll, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') refreshNotifications();
    };
    const id = setInterval(tick, 60000);
    const onMessage = (e) => {
      if (e.data?.type === 'ft:notification') refreshNotifications();
    };
    document.addEventListener('visibilitychange', tick);
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      navigator.serviceWorker?.removeEventListener('message', onMessage);
    };
  }, [refreshNotifications]);

  return { data, loading, offline, patch, loadAll, refreshMoney, refreshNotifications };
}
