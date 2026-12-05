import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faBullseye, faPen, faTrash, faPiggyBank, faMinus, faRepeat, faPause, faPlay,
  faCheck, faBolt, faBell, faTrophy, faWallet, faRightLeft,
} from '@fortawesome/free-solid-svg-icons';
import { Empty, Progress } from './Sheet';
import { useUI } from '../../lib/ui';
import { categoryIcon, daysUntil, formatDate, formatMonth, monthISO, WALLET_TYPES } from '../../lib/format';

function Header({ title, subtitle, action, onAction, icon = faPlus }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <h1 className="text-lg font-black text-slate-900">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action && (
        <button type="button" onClick={onAction} className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-700 text-white text-xs font-bold rounded-2xl shadow-lg shadow-slate-900/20">
          <FontAwesomeIcon icon={icon} /> {action}
        </button>
      )}
    </div>
  );
}

function IconBtn({ icon, label, onClick, danger }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs transition-colors bg-slate-100 text-slate-500 ${danger ? 'hover:bg-rose-100 hover:text-rose-600' : 'hover:bg-slate-200 hover:text-slate-800'}`}>
      <FontAwesomeIcon icon={icon} />
    </button>
  );
}

export function BudgetView({ budgets, onAdd, onEdit, onDelete }) {
  const { money } = useUI();
  const now = new Date();
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  return (
    <div className="space-y-4">
      <Header title="Anggaran" subtitle={formatMonth(monthISO())} action="Atur" onAction={onAdd} />
      {budgets.length === 0 ? (
        <Empty icon={faBullseye} title="Belum ada anggaran" text="Tetapkan batas bulanan per kategori. FinTrack akan memberi notifikasi saat hampir habis."
          action={<button type="button" onClick={onAdd} className="mt-4 px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl">Buat anggaran</button>} />
      ) : (
        <>
          <div className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-bold text-slate-700">Total terpakai</span>
              <span className="font-black text-slate-900">{money(totalSpent)} <span className="text-slate-400 font-bold">/ {money(totalLimit)}</span></span>
            </div>
            <Progress value={(totalSpent / totalLimit) * 100} color={totalSpent > totalLimit ? '#f43f5e' : '#10b981'} />
            <p className="text-xs text-slate-500 mt-2">{daysLeft} hari tersisa bulan ini</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {budgets.map(b => {
              const pct = b.limit ? (b.spent / b.limit) * 100 : 0;
              const over = b.spent > b.limit;
              const warn = !over && pct >= 80;
              const color = over ? '#f43f5e' : warn ? '#f59e0b' : '#10b981';
              const perDay = Math.max(0, b.limit - b.spent) / daysLeft;
              return (
                <div key={b.id} className={`bg-white rounded-3xl border-2 p-4 ${over ? 'border-rose-200' : warn ? 'border-amber-200' : 'border-slate-100'}`}>
                  <div className="flex items-start gap-3 mb-3">
                    <span className="h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0" style={{ background: color }}><FontAwesomeIcon icon={categoryIcon(b.category)} /></span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 truncate">{b.category}</p>
                      <p className="text-xs text-slate-500">{money(b.spent)} dari {money(b.limit)}</p>
                    </div>
                    <div className="flex gap-1">
                      <IconBtn icon={faPen} label="Ubah" onClick={() => onEdit(b)} />
                      <IconBtn icon={faTrash} label="Hapus" danger onClick={() => onDelete(b)} />
                    </div>
                  </div>
                  <Progress value={pct} color={color} />
                  <div className="flex justify-between mt-2 text-xs">
                    <span className={`font-bold ${over ? 'text-rose-600' : warn ? 'text-amber-700' : 'text-emerald-700'}`}>{over ? `Lebih ${money(b.spent - b.limit)}` : `Sisa ${money(b.limit - b.spent)}`}</span>
                    {!over && <span className="text-slate-500">≈ {money(perDay)}/hari</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function GoalsView({ goals, onAdd, onEdit, onDelete, onDeposit, onWithdraw }) {
  const { money } = useUI();
  const saved = goals.reduce((s, g) => s + g.saved, 0);
  return (
    <div className="space-y-4">
      <Header title="Target tabungan" subtitle={goals.length ? `Total terkumpul ${money(saved)}` : 'Wujudkan impianmu sedikit demi sedikit'} action="Target baru" onAction={onAdd} />
      {goals.length === 0 ? (
        <Empty icon={faPiggyBank} title="Belum ada target" text="Contoh: laptop baru, dana darurat, atau liburan. FinTrack menghitung berapa yang perlu ditabung tiap bulan."
          action={<button type="button" onClick={onAdd} className="mt-4 px-5 py-2.5 bg-indigo-600 text-white text-sm font-bold rounded-xl">Buat target</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {goals.map(g => {
            const pct = Math.min(100, (g.saved / g.target) * 100);
            const done = Boolean(g.achieved_at);
            return (
              <div key={g.id} className={`relative overflow-hidden bg-white rounded-3xl border-2 p-4 ${done ? 'border-emerald-200' : 'border-slate-100'}`}>
                {done && <div className="confetti" aria-hidden />}
                <div className="flex items-start gap-3">
                  <span className="h-12 w-12 rounded-2xl flex items-center justify-center text-2xl shrink-0" style={{ background: `${g.color}1a` }} aria-hidden>{g.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 truncate">{g.name}</p>
                    <p className="text-xs text-slate-500">{g.deadline ? `Tenggat ${formatDate(g.deadline)}` : 'Tanpa tenggat'}</p>
                  </div>
                  <div className="flex gap-1">
                    <IconBtn icon={faPen} label="Ubah" onClick={() => onEdit(g)} />
                    <IconBtn icon={faTrash} label="Hapus" danger onClick={() => onDelete(g)} />
                  </div>
                </div>
                <div className="flex items-end justify-between mt-4 mb-1.5">
                  <p className="text-xl font-black text-slate-900">{money(g.saved)}</p>
                  <p className="text-xs font-bold" style={{ color: g.color }}>{Math.floor(pct)}%</p>
                </div>
                <Progress value={pct} color={g.color} />
                <p className="text-xs text-slate-500 mt-1.5">dari {money(g.target)}</p>
                {done ? (
                  <p className="mt-3 text-sm font-bold text-emerald-700 flex items-center gap-2"><FontAwesomeIcon icon={faTrophy} /> Target tercapai!</p>
                ) : g.monthly_needed > 0 && (
                  <p className="mt-3 text-xs text-indigo-700 bg-indigo-50 rounded-xl px-3 py-2">Tabung <b>{money(g.monthly_needed)}</b>/bulan selama {g.months_left} bulan agar tepat waktu.</p>
                )}
                <div className="flex gap-2 mt-3">
                  <button type="button" onClick={() => onDeposit(g)} className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5" style={{ background: g.color }}>
                    <FontAwesomeIcon icon={faPlus} /> Nabung
                  </button>
                  {g.saved > 0 && (
                    <button type="button" onClick={() => onWithdraw(g)} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 flex items-center gap-1.5">
                      <FontAwesomeIcon icon={faMinus} /> Ambil
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RecurringView({ recurring, wallets, onAdd, onEdit, onDelete, onPay, onToggle }) {
  const { money } = useUI();
  const active = recurring.filter(r => r.active);
  const monthlyOut = active.filter(r => r.type === 'pengeluaran').reduce((s, r) => s + r.amount, 0);
  const monthlyIn = active.filter(r => r.type === 'pemasukan').reduce((s, r) => s + r.amount, 0);
  const walletName = (id) => wallets.find(w => w.id === id)?.name;
  return (
    <div className="space-y-4">
      <Header title="Tagihan & rutin" subtitle="Langganan, cicilan, kos, gaji bulanan" action="Tambah" onAction={onAdd} />
      {recurring.length === 0 ? (
        <Empty icon={faRepeat} title="Belum ada tagihan rutin" text="Tambahkan tagihan bulanan. FinTrack akan mengingatkan sebelum jatuh tempo, atau mencatatnya otomatis."
          action={<button type="button" onClick={onAdd} className="mt-4 px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl">Tambah tagihan</button>} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-rose-50 rounded-3xl p-4"><p className="text-[11px] font-bold text-rose-700">Tagihan per bulan</p><p className="text-lg font-black text-rose-700">{money(monthlyOut)}</p></div>
            <div className="bg-emerald-50 rounded-3xl p-4"><p className="text-[11px] font-bold text-emerald-700">Pemasukan rutin</p><p className="text-lg font-black text-emerald-700">{money(monthlyIn)}</p></div>
          </div>
          <div className="space-y-2">
            {recurring.map(r => {
              const d = daysUntil(r.next_date);
              const due = r.active && d <= 0;
              return (
                <div key={r.id} className={`bg-white rounded-3xl border-2 p-4 ${!r.active ? 'opacity-60 border-slate-100' : due ? 'border-rose-200' : 'border-slate-100'}`}>
                  <div className="flex items-start gap-3">
                    <span className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${r.type === 'pemasukan' ? 'bg-emerald-100 text-emerald-600' : 'bg-sky-100 text-sky-600'}`}><FontAwesomeIcon icon={categoryIcon(r.category)} /></span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 truncate">{r.name}</p>
                      <p className="text-xs text-slate-500">Tiap tanggal {r.day}{walletName(r.wallet_id) ? ` · ${walletName(r.wallet_id)}` : ''}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {r.auto_create && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-violet-100 text-violet-700"><FontAwesomeIcon icon={faBolt} /> Otomatis</span>}
                        {r.remind_days > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-700"><FontAwesomeIcon icon={faBell} /> H-{r.remind_days}</span>}
                        {!r.active && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-600">Dijeda</span>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-black ${r.type === 'pemasukan' ? 'text-emerald-700' : 'text-slate-900'}`}>{money(r.amount)}</p>
                      {r.active && <p className={`text-[11px] font-bold ${due ? 'text-rose-600' : 'text-slate-500'}`}>{due ? 'Jatuh tempo' : d === 1 ? 'Besok' : `${d} hari lagi`}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 mt-3">
                    {r.active && (
                      <button type="button" onClick={() => onPay(r)} className="flex-1 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-white flex items-center justify-center gap-1.5">
                        <FontAwesomeIcon icon={faCheck} /> {r.type === 'pemasukan' ? 'Tandai diterima' : 'Tandai dibayar'}
                      </button>
                    )}
                    <IconBtn icon={r.active ? faPause : faPlay} label={r.active ? 'Jeda' : 'Aktifkan'} onClick={() => onToggle(r)} />
                    <IconBtn icon={faPen} label="Ubah" onClick={() => onEdit(r)} />
                    <IconBtn icon={faTrash} label="Hapus" danger onClick={() => onDelete(r)} />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function WalletsView({ wallets, onAdd, onEdit, onDelete, onTransfer }) {
  const { money } = useUI();
  const total = wallets.reduce((s, w) => s + w.balance, 0);
  return (
    <div className="space-y-4">
      <Header title="Dompet" subtitle={`Total ${money(total)}`} action="Tambah" onAction={onAdd} />
      {wallets.length >= 2 && (
        <button type="button" onClick={onTransfer} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-indigo-200 text-indigo-700 text-sm font-bold hover:bg-indigo-50">
          <FontAwesomeIcon icon={faRightLeft} /> Transfer antar dompet
        </button>
      )}
      {wallets.length === 0 ? (
        <Empty icon={faWallet} title="Belum ada dompet" text="Tambahkan rekening bank, e-wallet, atau uang tunai." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {wallets.map(w => (
            <div key={w.id} className="relative overflow-hidden rounded-3xl p-5 text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${w.color}, ${w.color}cc)` }}>
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15" aria-hidden />
              <div className="flex items-start justify-between relative">
                <div>
                  <p className="text-sm font-extrabold">{w.name}</p>
                  <p className="text-[11px] font-bold text-white/80">{WALLET_TYPES[w.type] || 'Lainnya'} · {w.count} transaksi</p>
                </div>
                <div className="flex gap-1">
                  <button type="button" aria-label={`Ubah ${w.name}`} onClick={() => onEdit(w)} className="h-8 w-8 rounded-lg bg-white/20 hover:bg-white/30 text-xs"><FontAwesomeIcon icon={faPen} /></button>
                  <button type="button" aria-label={`Hapus ${w.name}`} onClick={() => onDelete(w)} className="h-8 w-8 rounded-lg bg-white/20 hover:bg-white/30 text-xs"><FontAwesomeIcon icon={faTrash} /></button>
                </div>
              </div>
              <p className="text-2xl font-black mt-5 relative">{money(w.balance)}</p>
              <div className="flex gap-4 mt-3 text-[11px] font-bold text-white/90 relative">
                <span>▲ {money(w.income)}</span>
                <span>▼ {money(w.expense)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
