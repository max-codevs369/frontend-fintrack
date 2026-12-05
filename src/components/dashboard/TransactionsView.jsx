import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faFileExcel, faFileCsv, faReceipt, faXmark } from '@fortawesome/free-solid-svg-icons';
import TxItem from './TxItem';
import MonthPicker from './MonthPicker';
import { Empty, inputCls } from './Sheet';
import { useUI } from '../../lib/ui';
import { dateKey, dayLabel, isTransfer } from '../../lib/format';

export default function TransactionsView({ transactions, wallets, onEdit, onExport, onAdd }) {
  const { money } = useUI();
  const [q, setQ] = useState('');
  const [type, setType] = useState('semua');
  const [month, setMonth] = useState('');
  const [wallet, setWallet] = useState('');
  const walletMap = useMemo(() => Object.fromEntries(wallets.map(w => [w.id, w])), [wallets]);
  const activeMonths = useMemo(() => new Set(transactions.map(t => dateKey(t.date).slice(0, 7))), [transactions]);

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return transactions.filter(t => {
      if (type === 'transfer' ? !isTransfer(t) : type !== 'semua' && (t.type !== type || isTransfer(t))) return false;
      if (month && !dateKey(t.date).startsWith(month)) return false;
      if (wallet && String(t.wallet_id) !== wallet) return false;
      if (kw && !`${t.description} ${t.category} ${t.amount}`.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [transactions, q, type, month, wallet]);

  const groups = useMemo(() => {
    const out = [];
    let cur = null;
    for (const t of filtered) {
      const k = dateKey(t.date);
      if (!cur || cur.key !== k) {
        cur = { key: k, items: [], net: 0 };
        out.push(cur);
      }
      cur.items.push(t);
      if (!isTransfer(t)) cur.net += t.type === 'pemasukan' ? t.amount : -t.amount;
    }
    return out;
  }, [filtered]);

  const inSum = filtered.filter(t => t.type === 'pemasukan' && !isTransfer(t)).reduce((s, t) => s + t.amount, 0);
  const outSum = filtered.filter(t => t.type === 'pengeluaran' && !isTransfer(t)).reduce((s, t) => s + t.amount, 0);
  const filteredOn = q || type !== 'semua' || month || wallet;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-black text-slate-900">Riwayat transaksi</h1>
          <p className="text-xs text-slate-500">{filtered.length} transaksi</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => onExport(filtered, 'xls')} className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 hover:bg-slate-50">
            <FontAwesomeIcon icon={faFileExcel} className="text-emerald-600" /> <span className="hidden sm:inline">Excel</span>
          </button>
          <button type="button" onClick={() => onExport(filtered, 'csv')} className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 hover:bg-slate-50">
            <FontAwesomeIcon icon={faFileCsv} className="text-sky-600" /> <span className="hidden sm:inline">CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 p-3 sm:p-4 space-y-3 shadow-sm">
        <div className="relative">
          <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input className={`${inputCls} pl-10`} placeholder="Cari catatan, kategori, atau nominal" value={q} onChange={e => setQ(e.target.value)} aria-label="Cari transaksi" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[['semua', 'Semua'], ['pemasukan', 'Masuk'], ['pengeluaran', 'Keluar'], ['transfer', 'Transfer']].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setType(k)} aria-pressed={type === k}
              className={`h-[34px] px-3 rounded-xl text-xs font-bold border-2 ${type === k ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{l}</button>
          ))}
          <MonthPicker value={month} onChange={setMonth} marked={activeMonths} />
          <select className="h-[34px] min-h-0 py-0 pl-3 pr-8 rounded-xl text-xs font-bold border-2 border-slate-200 text-slate-700 bg-white" value={wallet} onChange={e => setWallet(e.target.value)} aria-label="Filter dompet">
            <option value="">Semua dompet</option>
            {wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          {filteredOn && (
            <button type="button" onClick={() => { setQ(''); setType('semua'); setMonth(''); setWallet(''); }} className="px-2 text-xs font-bold text-rose-600 flex items-center gap-1">
              <FontAwesomeIcon icon={faXmark} /> Reset
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-emerald-50 py-2"><p className="text-[10px] font-bold text-emerald-700">Masuk</p><p className="text-xs sm:text-sm font-black text-emerald-700">{money(inSum)}</p></div>
          <div className="rounded-2xl bg-rose-50 py-2"><p className="text-[10px] font-bold text-rose-700">Keluar</p><p className="text-xs sm:text-sm font-black text-rose-700">{money(outSum)}</p></div>
          <div className="rounded-2xl bg-slate-100 py-2"><p className="text-[10px] font-bold text-slate-600">Selisih</p><p className={`text-xs sm:text-sm font-black ${inSum - outSum >= 0 ? 'text-slate-900' : 'text-rose-700'}`}>{money(inSum - outSum)}</p></div>
        </div>
      </div>

      {groups.length === 0 ? (
        <Empty icon={filteredOn ? faMagnifyingGlass : faReceipt} title={filteredOn ? 'Tidak ada yang cocok' : 'Belum ada transaksi'}
          text={filteredOn ? 'Coba ubah kata kunci atau filter.' : 'Transaksi yang kamu catat akan muncul di sini.'}
          action={!filteredOn && <button type="button" onClick={onAdd} className="mt-4 px-5 py-2.5 bg-emerald-500 text-white text-sm font-bold rounded-xl">Catat transaksi</button>} />
      ) : (
        <div className="space-y-4">
          {groups.map(g => (
            <section key={g.key}>
              <div className="flex items-center justify-between px-1 mb-1.5">
                <h2 className="text-xs font-extrabold text-slate-600">{dayLabel(g.key)}</h2>
                <span className={`text-xs font-bold ${g.net >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{g.net >= 0 ? '+' : '-'}{money(Math.abs(g.net))}</span>
              </div>
              <div className="space-y-1.5">
                {g.items.map(t => <TxItem key={t.id} tx={t} wallet={walletMap[t.wallet_id]} onClick={() => onEdit(t)} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
