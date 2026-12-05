import { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faRightLeft, faFileImport, faFileExport, faFire, faLeaf, faLightbulb,
  faArrowTrendUp, faArrowTrendDown, faCalendarCheck, faChevronRight, faWallet, faBullseye, faEye, faEyeSlash,
} from '@fortawesome/free-solid-svg-icons';
import TxItem from './TxItem';
import { Progress } from './Sheet';
import { useUI } from '../../lib/ui';
import { greeting, formatMonth, daysUntil, formatDate, isTransfer, monthISO, dateKey } from '../../lib/format';

function ScoreRing({ score }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#f43f5e';
  return (
    <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden>
      <circle cx="40" cy="40" r={r} stroke="#e2e8f0" strokeWidth="8" fill="none" />
      <circle cx="40" cy="40" r={r} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="transition-[stroke-dashoffset] duration-1000" />
    </svg>
  );
}

function scoreLabel(s) {
  if (s >= 80) return ['Sangat sehat', 'text-emerald-600'];
  if (s >= 65) return ['Sehat', 'text-emerald-600'];
  if (s >= 50) return ['Cukup', 'text-amber-600'];
  return ['Perlu perhatian', 'text-rose-600'];
}

export default function HomeView({ data, go, onAdd, onEdit, onTransfer, onExport, onPay }) {
  const { money, hide, setHide } = useUI();
  const { user, wallets, transactions, insights, recurring, goals } = data;
  const walletMap = useMemo(() => Object.fromEntries(wallets.map(w => [w.id, w])), [wallets]);
  const total = wallets.reduce((s, w) => s + w.balance, 0);
  const month = monthISO();
  const monthTx = transactions.filter(t => dateKey(t.date).startsWith(month) && !isTransfer(t));
  const income = monthTx.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
  const upcoming = recurring.filter(r => r.active && daysUntil(r.next_date) <= 7).slice(0, 3);
  const activeGoals = goals.filter(g => !g.achieved_at).slice(0, 2);
  const score = insights?.score ?? 0;
  const [label, labelColor] = scoreLabel(score);

  const actions = [
    { label: 'Catat', icon: faPlus, color: 'bg-emerald-500', onClick: onAdd },
    { label: 'Transfer', icon: faRightLeft, color: 'bg-indigo-500', onClick: onTransfer },
    { label: 'Impor', icon: faFileImport, color: 'bg-sky-500', onClick: () => go('import') },
    { label: 'Ekspor', icon: faFileExport, color: 'bg-slate-700', onClick: onExport },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-slate-500">{greeting()},</p>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{user?.name?.split(' ')[0] || 'Kamu'} 👋</h1>
      </div>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 text-white p-5 sm:p-6 shadow-xl shadow-emerald-600/20">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="absolute right-10 -bottom-16 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <p className="text-xs font-bold uppercase tracking-widest text-white/80">Total saldo</p>
        <div className="relative flex items-center gap-2 mt-1">
          <p className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums">{money(total)}</p>
          <button type="button" onClick={() => setHide(!hide)} aria-pressed={hide}
            aria-label={hide ? 'Tampilkan saldo' : 'Sembunyikan saldo'} title={hide ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            className="h-11 w-11 -my-1.5 shrink-0 rounded-full flex items-center justify-center text-white/90 hover:bg-white/15 active:scale-90 transition">
            <FontAwesomeIcon icon={hide ? faEyeSlash : faEye} />
          </button>
        </div>
        <p className="text-xs text-white/80 mt-1">{wallets.length} dompet</p>
        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="rounded-2xl bg-white/15 p-3">
            <p className="text-[11px] font-bold text-white/80 flex items-center gap-1.5"><FontAwesomeIcon icon={faArrowTrendUp} /> Masuk {formatMonth(month, { month: 'short' })}</p>
            <p className="text-base sm:text-lg font-black mt-0.5">{money(income)}</p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3">
            <p className="text-[11px] font-bold text-white/80 flex items-center gap-1.5"><FontAwesomeIcon icon={faArrowTrendDown} /> Keluar {formatMonth(month, { month: 'short' })}</p>
            <p className="text-base sm:text-lg font-black mt-0.5">{money(expense)}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {actions.map(a => (
          <button key={a.label} type="button" onClick={a.onClick} className="flex flex-col items-center gap-2 py-3 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition active:scale-95">
            <span className={`h-10 w-10 ${a.color} rounded-xl flex items-center justify-center text-white shadow-md`}><FontAwesomeIcon icon={a.icon} /></span>
            <span className="text-[11px] font-bold text-slate-700">{a.label}</span>
          </button>
        ))}
      </div>

      {insights && (
        <section className="grid sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => go('charts')} className="text-left bg-white rounded-3xl border border-slate-100 p-4 shadow-sm flex items-center gap-4 hover:shadow-md transition">
            <div className="relative shrink-0">
              <ScoreRing score={score} />
              <span className="absolute inset-0 flex items-center justify-center text-xl font-black text-slate-900">{score}</span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Skor kesehatan keuangan</p>
              <p className={`text-lg font-black ${labelColor}`}>{label}</p>
              <p className="text-xs text-slate-500">Rasio tabungan {insights.savings_rate}% bulan ini</p>
            </div>
          </button>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-orange-50 border border-orange-100 rounded-3xl p-4">
              <FontAwesomeIcon icon={faFire} className="text-orange-500 text-lg" />
              <p className="text-2xl font-black text-slate-900 mt-1">{insights.streak} <span className="text-sm font-bold text-slate-500">hari</span></p>
              <p className="text-[11px] font-bold text-orange-700">Streak mencatat</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-4">
              <FontAwesomeIcon icon={faLeaf} className="text-emerald-500 text-lg" />
              <p className="text-2xl font-black text-slate-900 mt-1">{insights.no_spend_days} <span className="text-sm font-bold text-slate-500">hari</span></p>
              <p className="text-[11px] font-bold text-emerald-700">Tanpa pengeluaran</p>
            </div>
          </div>
        </section>
      )}

      {insights && (
        <section className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <span className="h-8 w-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center"><FontAwesomeIcon icon={faLightbulb} /></span>
            <h2 className="text-sm font-extrabold text-slate-900">Insight bulan ini</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-[11px] font-bold text-slate-500">Rata-rata per hari</p>
              <p className="text-sm font-black text-slate-900">{money(insights.avg_daily)}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-[11px] font-bold text-slate-500">Perkiraan akhir bulan</p>
              <p className="text-sm font-black text-slate-900">{money(insights.projected_expense)}</p>
            </div>
          </div>
          <ul className="space-y-2">
            {insights.tips.map(t => (
              <li key={t} className="text-sm text-slate-700 flex gap-2"><span className="text-emerald-500 font-black" aria-hidden>•</span>{t}</li>
            ))}
          </ul>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Tagihan terdekat</h2>
            <button type="button" onClick={() => go('recurring')} className="text-xs font-bold text-emerald-700">Semua</button>
          </div>
          {upcoming.map(r => {
            const d = daysUntil(r.next_date);
            return (
              <div key={r.id} className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 p-3">
                <span className={`h-10 w-10 rounded-xl flex items-center justify-center ${d <= 0 ? 'bg-rose-100 text-rose-600' : 'bg-sky-100 text-sky-600'}`}><FontAwesomeIcon icon={faCalendarCheck} /></span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{r.name}</p>
                  <p className="text-[11px] text-slate-500">{d <= 0 ? 'Jatuh tempo hari ini' : `${d} hari lagi · ${formatDate(r.next_date, { day: 'numeric', month: 'short' })}`}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-900">{money(r.amount)}</p>
                  {!r.auto_create && <button type="button" onClick={() => onPay(r)} className="text-[11px] font-bold text-emerald-700">Tandai dibayar</button>}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {activeGoals.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Target tabungan</h2>
            <button type="button" onClick={() => go('goals')} className="text-xs font-bold text-emerald-700">Semua</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {activeGoals.map(g => (
              <button type="button" key={g.id} onClick={() => go('goals')} className="text-left bg-white rounded-2xl border border-slate-100 p-3.5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl" aria-hidden>{g.emoji}</span>
                  <p className="text-sm font-bold text-slate-900 truncate flex-1">{g.name}</p>
                  <span className="text-xs font-black" style={{ color: g.color }}>{Math.floor((g.saved / g.target) * 100)}%</span>
                </div>
                <Progress value={(g.saved / g.target) * 100} color={g.color} />
                <p className="text-[11px] text-slate-500 mt-1.5">{money(g.saved)} dari {money(g.target)}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">Transaksi terakhir</h2>
          {transactions.length > 0 && (
            <button type="button" onClick={() => go('transactions')} className="text-xs font-bold text-emerald-700 flex items-center gap-1">Lihat semua <FontAwesomeIcon icon={faChevronRight} className="text-[10px]" /></button>
          )}
        </div>
        {transactions.length === 0 ? (
          <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-8 text-center">
            <div className="flex justify-center gap-3 text-2xl text-slate-300 mb-3"><FontAwesomeIcon icon={faWallet} /><FontAwesomeIcon icon={faBullseye} /></div>
            <p className="text-sm font-bold text-slate-700">Mulai catat transaksi pertamamu</p>
            <p className="text-xs text-slate-500 mt-1">Semakin rutin mencatat, semakin akurat insight dan skor keuanganmu.</p>
            <button type="button" onClick={onAdd} className="mt-4 px-5 py-2.5 bg-emerald-500 text-white text-sm font-bold rounded-xl">Catat sekarang</button>
          </div>
        ) : (
          <div className="space-y-2">
            {transactions.slice(0, 6).map(t => (
              <TxItem key={t.id} tx={t} wallet={walletMap[t.wallet_id]} onClick={() => onEdit(t)} showDate={formatDate(t.date, { day: 'numeric', month: 'short' })} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
