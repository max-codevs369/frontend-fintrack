import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleNotch, faPlugCircleXmark, faRotateRight } from '@fortawesome/free-solid-svg-icons';

import { syncPush } from '../lib/push';
import Header from './dashboard/Header';
import Sidebar from './dashboard/Sidebar';
import BottomNav from './dashboard/BottomNav';
import HomeView from './dashboard/HomeView';
import TransactionsView from './dashboard/TransactionsView';
import ChartView from './dashboard/ChartView';
import ImportPanel from './dashboard/ImportPanel';
import SettingsView from './dashboard/SettingsView';
import { BudgetView, GoalsView, RecurringView, WalletsView } from './dashboard/PlanViews';
import { Sheet, ConfirmModal, Toast, inputCls } from './dashboard/Sheet';
import {
  TransactionModal, TransferModal, WalletModal, BudgetModal, GoalModal, AmountModal, RecurringModal, NotificationsPanel,
} from './dashboard/Forms';
import useFinance from '../hooks/useFinance';
import { api, clearSession } from '../lib/api';
import { disablePush } from '../lib/push';
import { UIContext } from '../lib/ui';
import { TABS, ALIASES } from '../lib/nav';
import { rupiah, dateKey, todayISO, downloadFile, isTransfer, daysUntil } from '../lib/format';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') || 'home';
  const tab = TABS.some(t => t.id === (ALIASES[raw] || raw)) ? (ALIASES[raw] || raw) : 'home';
  const { data, loading, offline, patch, loadAll, refreshMoney, refreshNotifications } = useFinance();
  const [hide, setHideState] = useState(() => localStorage.getItem('ft_hide') === '1');
  const [toast, setToast] = useState(null);
  const [txModal, setTxModal] = useState({ open: params.get('add') === '1', initial: null });
  const [transferOpen, setTransferOpen] = useState(false);
  const [walletModal, setWalletModal] = useState({ open: false, initial: null });
  const [budgetModal, setBudgetModal] = useState({ open: false, initial: null });
  const [goalModal, setGoalModal] = useState({ open: false, initial: null });
  const [amountModal, setAmountModal] = useState({ open: false, goal: null, withdraw: false });
  const [recModal, setRecModal] = useState({ open: false, initial: null });
  const [confirm, setConfirm] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const setHide = (v) => {
    setHideState(v);
    localStorage.setItem('ft_hide', v ? '1' : '0');
  };
  const ui = useMemo(() => ({ hide, setHide, money: (v) => (hide ? 'Rp ••••••' : rupiah(v)) }), [hide]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);
  useEffect(() => {
    const onNew = (e) => {
      const n = e.detail;
      notify(n.count > 1 ? `${n.title} (+${n.count - 1} lainnya)` : n.title, 'notification');
    };
    window.addEventListener('ft:new-notification', onNew);
    return () => window.removeEventListener('ft:new-notification', onNew);
  }, [notify]);
  const userId = data.user?.id;
  useEffect(() => {
    if (userId) syncPush();
  }, [userId]);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const navigateTo = useCallback((id) => {
    setMenuOpen(false);
    setParams(id === 'home' ? {} : { tab: id });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [setParams]);

  useEffect(() => {
    if (params.get('add') === '1') {
      const next = new URLSearchParams(params);
      next.delete('add');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const goLogin = useCallback(() => navigate('/login', { replace: true }), [navigate]);
  useEffect(() => {
    window.addEventListener('ft:logout', goLogin);
    return () => window.removeEventListener('ft:logout', goLogin);
  }, [goLogin]);

  const logout = async () => {
    await disablePush().catch(() => {});
    clearSession();
    goLogin();
  };

  const run = async (fn, message) => {
    const res = await fn();
    await refreshMoney().catch(() => {});
    if (message) notify(typeof message === 'function' ? message(res) : message);
    return res;
  };

  const usedCategories = useMemo(() => {
    const out = { pemasukan: new Set(), pengeluaran: new Set() };
    data.transactions.forEach(t => !isTransfer(t) && out[t.type]?.add(t.category));
    return { pemasukan: [...out.pemasukan], pengeluaran: [...out.pengeluaran] };
  }, [data.transactions]);

  const ask = (opts) => setConfirm({ ...opts, open: true });
  const closeConfirm = () => setConfirm(c => (c ? { ...c, open: false } : c));
  const doConfirm = async () => {
    setConfirmBusy(true);
    try {
      await confirm.action();
      closeConfirm();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  const saveTx = (payload) => run(
    () => (txModal.initial
      ? api(`/transactions/${txModal.initial.id}`, { method: 'PUT', body: payload })
      : api('/transactions', { method: 'POST', body: payload })),
    txModal.initial ? 'Transaksi diperbarui.' : 'Transaksi dicatat.',
  );

  const deleteTx = (tx) => ask({
    title: isTransfer(tx) ? 'Hapus transfer?' : 'Hapus transaksi?',
    message: isTransfer(tx) ? 'Kedua sisi transfer akan dihapus dan saldo dompet kembali seperti semula.' : `${tx.description || tx.category} · ${rupiah(tx.amount)}`,
    action: async () => {
      await run(() => api(`/transactions/${tx.id}`, { method: 'DELETE' }), 'Transaksi dihapus.');
      setTxModal({ open: false, initial: null });
    },
  });

  const editTx = (tx) => (isTransfer(tx) ? deleteTx(tx) : setTxModal({ open: true, initial: tx }));

  const exportTx = (rows, kind = 'xls') => {
    if (!rows.length) { notify('Tidak ada transaksi untuk diekspor.', 'error'); return; }
    const walletName = Object.fromEntries(data.wallets.map(w => [w.id, w.name]));
    const stamp = todayISO();
    if (kind === 'csv') {
      const lines = [['Tanggal', 'Jenis', 'Kategori', 'Catatan', 'Dompet', 'Jumlah'].join(',')];
      rows.forEach(t => lines.push([dateKey(t.date), isTransfer(t) ? 'transfer' : t.type, t.category, t.description, walletName[t.wallet_id] || '', t.type === 'pemasukan' ? t.amount : -t.amount].map(csvCell).join(',')));
      downloadFile(`FinTrack_${stamp}.csv`, String.fromCharCode(0xfeff) + lines.join(String.fromCharCode(10)), 'text/csv;charset=utf-8');
    } else {
      const cell = 'border:1px solid #e2e8f0;padding:8px 12px;font-size:12px';
      const body = rows.map(t => {
        const inc = t.type === 'pemasukan';
        return `<tr><td style="${cell}">${dateKey(t.date)}</td><td style="${cell}">${isTransfer(t) ? 'Transfer' : inc ? 'Pemasukan' : 'Pengeluaran'}</td><td style="${cell}">${escapeHtml(t.category)}</td><td style="${cell}">${escapeHtml(t.description || '-')}</td><td style="${cell}">${escapeHtml(walletName[t.wallet_id] || '-')}</td><td style="${cell};text-align:right;font-weight:bold;color:${inc ? '#059669' : '#e11d48'}">${inc ? '' : '-'}${t.amount}</td></tr>`;
      }).join('');
      const head = ['Tanggal', 'Jenis', 'Kategori', 'Catatan', 'Dompet', 'Jumlah'].map(h => `<th style="background:#0f172a;color:#fff;padding:10px 12px;font-size:11px">${h}</th>`).join('');
      const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table><tr><td colspan="6" style="font-size:18pt;font-weight:900;padding:12px 0">Laporan FinTrack · ${stamp}</td></tr><tr>${head}</tr>${body}</table></body></html>`;
      downloadFile(`Laporan_FinTrack_${stamp}.xls`, html, 'application/vnd.ms-excel;charset=utf-8');
    }
    notify('Laporan diunduh.');
  };

  const saveWallet = (payload) => run(
    () => (walletModal.initial ? api(`/wallets/${walletModal.initial.id}`, { method: 'PUT', body: payload }) : api('/wallets', { method: 'POST', body: payload })),
    'Dompet disimpan.',
  );

  const deleteWallet = (w) => {
    const others = data.wallets.filter(x => x.id !== w.id);
    if (w.count > 0 && others.length === 0) { notify('Buat dompet lain dulu untuk menampung transaksinya.', 'error'); return; }
    let target = others[0]?.id;
    ask({
      title: `Hapus ${w.name}?`,
      message: w.count > 0 ? `${w.count} transaksi di dompet ini akan dipindahkan ke:` : 'Dompet ini belum punya transaksi.',
      extra: w.count > 0 && (
        <select className={`${inputCls} mb-4`} defaultValue={target} onChange={e => { target = Number(e.target.value); }} aria-label="Dompet tujuan">
          {others.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      ),
      action: () => run(() => api(`/wallets/${w.id}`, { method: 'DELETE', body: w.count > 0 ? { move_to: target } : undefined }), 'Dompet dihapus.'),
    });
  };

  const payRecurring = (r) => run(() => api(`/recurring/${r.id}/pay`, { method: 'POST' }), res => res.message).then(res => patch({ recurring: res.recurring })).catch(e => notify(e.message, 'error'));
  const toggleRecurring = (r) => api(`/recurring/${r.id}`, { method: 'PUT', body: { ...r, active: !r.active } })
    .then(res => { patch({ recurring: res.recurring }); notify(r.active ? 'Tagihan dijeda.' : 'Tagihan diaktifkan lagi.'); })
    .catch(e => notify(e.message, 'error'));

  const openNotifications = () => {
    setNotifOpen(true);
    if (data.unread > 0) setTimeout(() => api('/notifications/read', { method: 'POST' }).then(() => refreshNotifications()).catch(() => {}), 1500);
  };
  const openNotification = (n) => {
    setNotifOpen(false);
    const url = new URL(n.url || '/dashboard', window.location.origin);
    if (url.searchParams.get('add') === '1') setTxModal({ open: true, initial: null });
    navigateTo(url.searchParams.get('tab') || 'home');
  };

  const openTransfer = () => {
    if (data.wallets.length >= 2) {
      setTransferOpen(true);
      return;
    }
    notify('Tambah dompet kedua dulu untuk transfer.', 'error');
    setWalletModal({ open: true, initial: null });
  };

  const dueCount = data.recurring.filter(r => r.active && daysUntil(r.next_date) <= 0 && !r.auto_create).length;

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50">
        <FontAwesomeIcon icon={faCircleNotch} spin className="text-3xl text-emerald-500" />
        <p className="text-sm font-bold text-slate-600">Menyiapkan FinTrack...</p>
      </div>
    );
  }

  if (!data.user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-sm text-center">
          <span className="h-16 w-16 mx-auto rounded-2xl bg-rose-100 text-rose-500 flex items-center justify-center text-2xl"><FontAwesomeIcon icon={faPlugCircleXmark} /></span>
          <h1 className="text-lg font-black text-slate-900 mt-4">Server sedang offline</h1>
          <p className="text-sm text-slate-500 mt-1">Server FinTrack belum menyala. Coba lagi beberapa saat lagi.</p>
          <button type="button" onClick={loadAll} className="mt-5 w-full py-3 rounded-2xl bg-slate-900 text-white text-sm font-bold flex items-center justify-center gap-2"><FontAwesomeIcon icon={faRotateRight} /> Coba lagi</button>
          <button type="button" onClick={logout} className="mt-2 w-full py-3 rounded-2xl text-sm font-bold text-slate-600">Keluar</button>
        </div>
      </div>
    );
  }

  const views = {
    home: <HomeView data={data} go={navigateTo} onAdd={() => setTxModal({ open: true, initial: null })} onEdit={editTx}
      onTransfer={openTransfer}
      onExport={() => exportTx(data.transactions, 'xls')} onPay={payRecurring} />,
    transactions: <TransactionsView transactions={data.transactions} wallets={data.wallets} onEdit={editTx} onExport={exportTx} onAdd={() => setTxModal({ open: true, initial: null })} />,
    charts: <ChartView transactions={data.transactions} />,
    budget: <BudgetView budgets={data.budgets} onAdd={() => setBudgetModal({ open: true, initial: null })} onEdit={b => setBudgetModal({ open: true, initial: b })}
      onDelete={b => ask({ title: `Hapus anggaran ${b.category}?`, message: 'Transaksinya tetap aman.', action: () => api(`/budgets/${b.id}`, { method: 'DELETE' }).then(res => { patch({ budgets: res.budgets }); notify('Anggaran dihapus.'); }) })} />,
    goals: <GoalsView goals={data.goals} onAdd={() => setGoalModal({ open: true, initial: null })} onEdit={g => setGoalModal({ open: true, initial: g })}
      onDelete={g => ask({ title: `Hapus target ${g.name}?`, message: 'Catatan tabungan untuk target ini ikut terhapus.', action: () => api(`/goals/${g.id}`, { method: 'DELETE' }).then(res => { patch({ goals: res.goals }); notify('Target dihapus.'); }) })}
      onDeposit={g => setAmountModal({ open: true, goal: g, withdraw: false })} onWithdraw={g => setAmountModal({ open: true, goal: g, withdraw: true })} />,
    recurring: <RecurringView recurring={data.recurring} wallets={data.wallets} onAdd={() => setRecModal({ open: true, initial: null })} onEdit={r => setRecModal({ open: true, initial: r })}
      onDelete={r => ask({ title: `Hapus ${r.name}?`, message: 'Transaksi yang sudah tercatat tidak ikut terhapus.', action: () => api(`/recurring/${r.id}`, { method: 'DELETE' }).then(res => { patch({ recurring: res.recurring }); notify('Tagihan dihapus.'); }) })}
      onPay={payRecurring} onToggle={toggleRecurring} />,
    wallets: <WalletsView wallets={data.wallets} onAdd={() => setWalletModal({ open: true, initial: null })} onEdit={w => setWalletModal({ open: true, initial: w })} onDelete={deleteWallet} onTransfer={() => setTransferOpen(true)} />,
    import: <ImportPanel wallets={data.wallets} navigateTo={navigateTo} onDone={refreshMoney} notify={notify} />,
    settings: <SettingsView user={data.user} hide={hide} setHide={setHide} notify={notify} onUserChange={user => patch({ user })} reload={loadAll}
      onExportAll={() => exportTx(data.transactions, 'csv')} onLogout={logout} onDeleted={() => { clearSession(); navigate('/register', { replace: true }); }} />,
  };

  return (
    <UIContext.Provider value={ui}>
      <div className="min-h-screen bg-slate-50 font-sans">
        <Header user={data.user} unread={data.unread} stats={{ balance: data.wallets.reduce((t, w) => t + w.balance, 0), streak: data.insights?.streak ?? 0, score: data.insights?.score ?? 0 }} onAdd={() => setTxModal({ open: true, initial: null })}
          onBell={openNotifications} onSettings={() => navigateTo('settings')} onLogout={logout} />
        {offline && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-center gap-3 text-xs font-bold text-amber-800" role="status">
            <FontAwesomeIcon icon={faPlugCircleXmark} /> Server sedang offline. Data mungkin belum terbaru.
            <button type="button" onClick={loadAll} className="underline">Coba lagi</button>
          </div>
        )}
        <div className="flex">
          <Sidebar activeTab={tab} navigateTo={navigateTo} handleLogout={logout} badges={{ recurring: dueCount }} />
          <main className="flex-1 min-w-0 px-4 sm:px-6 pt-5 pb-28 md:pb-10">
            <div className="max-w-4xl mx-auto animate-fade" key={tab}>{views[tab]}</div>
          </main>
        </div>
        <BottomNav activeTab={tab} navigateTo={navigateTo} onAdd={() => setTxModal({ open: true, initial: null })} onMenu={() => setMenuOpen(true)}
          menuActive={!['home', 'transactions', 'charts'].includes(tab)} badge={dueCount} />

        <Sheet show={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" size="max-w-md">
          <div className="grid grid-cols-3 gap-2">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => navigateTo(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`relative flex flex-col items-center gap-2 py-4 rounded-2xl border-2 ${tab === t.id ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-100 text-slate-700'}`}>
                <FontAwesomeIcon icon={t.icon} className="text-lg" />
                <span className="text-[11px] font-bold">{t.label}</span>
                {t.id === 'recurring' && dueCount > 0 && <span className="absolute top-2 right-2 h-5 min-w-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">{dueCount}</span>}
              </button>
            ))}
          </div>
        </Sheet>

        <TransactionModal show={txModal.open} initial={txModal.initial} onClose={() => setTxModal(m => ({ ...m, open: false }))} wallets={data.wallets}
          usedCategories={usedCategories} onSubmit={saveTx} onDelete={deleteTx} />
        <TransferModal show={transferOpen} onClose={() => setTransferOpen(false)} wallets={data.wallets}
          onSubmit={payload => run(() => api('/transfers', { method: 'POST', body: payload }), 'Transfer dicatat.')} />
        <WalletModal show={walletModal.open} initial={walletModal.initial} onClose={() => setWalletModal(m => ({ ...m, open: false }))} onSubmit={saveWallet} />
        <BudgetModal show={budgetModal.open} initial={budgetModal.initial} categories={usedCategories.pengeluaran} onClose={() => setBudgetModal(m => ({ ...m, open: false }))}
          onSubmit={payload => api('/budgets', { method: 'POST', body: payload }).then(res => { patch({ budgets: res.budgets }); notify('Anggaran disimpan.'); refreshNotifications(); })} />
        <GoalModal show={goalModal.open} initial={goalModal.initial} onClose={() => setGoalModal(m => ({ ...m, open: false }))}
          onSubmit={payload => (goalModal.initial ? api(`/goals/${goalModal.initial.id}`, { method: 'PUT', body: payload }) : api('/goals', { method: 'POST', body: payload }))
            .then(res => { patch({ goals: res.goals }); notify('Target disimpan.'); })} />
        <AmountModal show={amountModal.open} goal={amountModal.goal} withdraw={amountModal.withdraw} onClose={() => setAmountModal(m => ({ ...m, open: false }))}
          onSubmit={amount => api(`/goals/${amountModal.goal.id}/deposit`, { method: 'POST', body: { amount } }).then(res => {
            patch({ goals: res.goals });
            const g = res.goals.find(x => x.id === amountModal.goal.id);
            notify(g?.achieved_at && !amountModal.goal.achieved_at ? `🎉 Target ${g.name} tercapai!` : amount > 0 ? 'Tabungan ditambahkan.' : 'Dana diambil.');
            refreshNotifications();
          })} />
        <RecurringModal show={recModal.open} initial={recModal.initial} wallets={data.wallets} onClose={() => setRecModal(m => ({ ...m, open: false }))}
          onSubmit={payload => (recModal.initial ? api(`/recurring/${recModal.initial.id}`, { method: 'PUT', body: payload }) : api('/recurring', { method: 'POST', body: payload }))
            .then(res => { patch({ recurring: res.recurring }); notify('Tagihan disimpan.'); })} />
        <NotificationsPanel show={notifOpen} onClose={() => setNotifOpen(false)} items={data.notifications} unread={data.unread}
          onReadAll={() => api('/notifications/read', { method: 'POST' }).then(refreshNotifications)} onOpen={openNotification} />
        <ConfirmModal show={!!confirm?.open} title={confirm?.title} message={confirm?.message} busy={confirmBusy} onCancel={closeConfirm} onConfirm={doConfirm}>
          {confirm?.extra}
        </ConfirmModal>
        <Toast toast={toast} />
      </div>
    </UIContext.Provider>
  );
}
