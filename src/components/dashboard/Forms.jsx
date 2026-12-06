import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowTrendUp, faArrowTrendDown, faArrowRight, faBell, faCheckDouble,
  faTriangleExclamation, faRepeat, faBullseye, faTrophy, faChartLine, faFire,
} from '@fortawesome/free-solid-svg-icons';
import { Sheet, Field, inputCls, AmountInput, Actions } from './Sheet';
import { CATEGORIES, categoryIcon, todayISO, dateKey, WALLET_TYPES, WALLET_COLORS, rupiah } from '../../lib/format';

function useSubmit(onSubmit, onClose) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e, payload) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };
  return { submitting, error, setError, submit };
}

function ErrorText({ error }) {
  if (!error) return null;
  return <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">{error}</p>;
}

function TypeSwitch({ value, onChange }) {
  return (
    <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1">
      {['pengeluaran', 'pemasukan'].map(t => (
        <button key={t} type="button" onClick={() => onChange(t)} aria-pressed={value === t}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold capitalize transition-colors ${
            value === t ? (t === 'pemasukan' ? 'bg-emerald-500 text-white shadow-md' : 'bg-rose-500 text-white shadow-md') : 'text-slate-600 hover:bg-white/70'
          }`}>
          <FontAwesomeIcon icon={t === 'pemasukan' ? faArrowTrendUp : faArrowTrendDown} />{t}
        </button>
      ))}
    </div>
  );
}

function CategoryPicker({ type, value, onChange, extra = [] }) {
  const base = CATEGORIES[type];
  const list = [...base, ...extra.filter(c => !base.includes(c) && c !== 'Transfer')];
  const [custom, setCustom] = useState(!list.includes(value) && value !== '');
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {list.map(c => (
          <button key={c} type="button" onClick={() => { setCustom(false); onChange(c); }} aria-pressed={!custom && value === c}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 transition-colors ${
              !custom && value === c ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
            }`}>
            <FontAwesomeIcon icon={categoryIcon(c)} className="text-[10px]" />{c}
          </button>
        ))}
        <button type="button" onClick={() => { setCustom(true); onChange(''); }} aria-pressed={custom}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 border-dashed transition-colors ${custom ? 'border-emerald-400 text-emerald-700 bg-emerald-50' : 'border-slate-300 text-slate-500'}`}>
          + Kategori baru
        </button>
      </div>
      {custom && (
        <input autoFocus className={`${inputCls} mt-2`} placeholder="Nama kategori" maxLength={40} value={value} onChange={e => onChange(e.target.value)} />
      )}
    </div>
  );
}

function WalletSelect({ wallets, value, onChange, allowEmpty }) {
  return (
    <select className={inputCls} value={value ?? ''} onChange={e => onChange(e.target.value === '' ? null : Number(e.target.value))}>
      {allowEmpty && <option value="">Tanpa dompet</option>}
      {wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
    </select>
  );
}

const QUICK = [10000, 20000, 50000, 100000];

function TxForm({ initial, wallets, usedCategories, onSubmit, onClose, onDelete, defaultWallet }) {
  const [form, setForm] = useState(() => initial ? {
    type: initial.type, category: initial.category, description: initial.description || '',
    amount: initial.amount, date: dateKey(initial.date), wallet_id: initial.wallet_id,
  } : {
    type: 'pengeluaran', category: 'Makanan', description: '', amount: '', date: todayISO(),
    wallet_id: defaultWallet ?? wallets[0]?.id ?? null,
  });
  const { submitting, error, setError, submit } = useSubmit(onSubmit, onClose);
  const set = (p) => setForm(f => ({ ...f, ...p }));
  return (
    <form className="space-y-4" onSubmit={e => {
      if (!form.amount) { e.preventDefault(); setError('Isi jumlah transaksi.'); return; }
      if (!form.category.trim()) { e.preventDefault(); setError('Pilih atau tulis kategori.'); return; }
      submit(e, form);
    }}>
      <TypeSwitch value={form.type} onChange={t => set({ type: t, category: CATEGORIES[t][0] })} />
      <Field label="Jumlah">
        <AmountInput autoFocus={!initial} value={form.amount} onChange={v => set({ amount: v })} />
        <div className="flex gap-1.5 mt-2 overflow-x-auto">
          {QUICK.map(q => (
            <button key={q} type="button" onClick={() => set({ amount: (Number(form.amount) || 0) + q })}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-600 whitespace-nowrap">+{q / 1000}rb</button>
          ))}
        </div>
      </Field>
      <Field label="Kategori">
        <CategoryPicker key={form.type} type={form.type} value={form.category} onChange={c => set({ category: c })} extra={usedCategories[form.type]} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tanggal">
          <input type="date" className={inputCls} value={form.date} max="2099-12-31" onChange={e => set({ date: e.target.value })} required />
        </Field>
        <Field label="Dompet">
          <WalletSelect wallets={wallets} value={form.wallet_id} onChange={v => set({ wallet_id: v })} allowEmpty={wallets.length === 0} />
        </Field>
      </div>
      <Field label="Catatan (opsional)">
        <input className={inputCls} value={form.description} maxLength={200} placeholder="Contoh: makan siang bareng tim" onChange={e => set({ description: e.target.value })} />
      </Field>
      <ErrorText error={error} />
      <Actions onCancel={onClose} submitting={submitting} label={initial ? 'Simpan perubahan' : 'Simpan'} />
      {initial && onDelete && (
        <button type="button" onClick={() => onDelete(initial)} className="w-full py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 rounded-2xl">Hapus transaksi ini</button>
      )}
    </form>
  );
}

export function TransactionModal({ show, onClose, initial, ...rest }) {
  return (
    <Sheet show={show} onClose={onClose} title={initial ? 'Edit transaksi' : 'Catat transaksi'} subtitle={initial ? 'Perbarui detail transaksi' : 'Catat sekarang biar tidak lupa'}>
      <TxForm initial={initial} onClose={onClose} {...rest} />
    </Sheet>
  );
}

function TransferForm({ wallets, onSubmit, onClose }) {
  const [form, setForm] = useState({ from_wallet_id: wallets[0]?.id, to_wallet_id: wallets[1]?.id, amount: '', date: todayISO(), description: '' });
  const { submitting, error, setError, submit } = useSubmit(onSubmit, onClose);
  const set = (p) => setForm(f => ({ ...f, ...p }));
  const from = wallets.find(w => w.id === form.from_wallet_id);
  return (
    <form className="space-y-4" onSubmit={e => {
      if (!form.amount) { e.preventDefault(); setError('Isi jumlah transfer.'); return; }
      if (form.from_wallet_id === form.to_wallet_id) { e.preventDefault(); setError('Pilih dua dompet yang berbeda.'); return; }
      submit(e, form);
    }}>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
        <Field label="Dari"><WalletSelect wallets={wallets} value={form.from_wallet_id} onChange={v => set({ from_wallet_id: v })} /></Field>
        <FontAwesomeIcon icon={faArrowRight} className="text-slate-400 mb-3.5" />
        <Field label="Ke"><WalletSelect wallets={wallets} value={form.to_wallet_id} onChange={v => set({ to_wallet_id: v })} /></Field>
      </div>
      {from && <p className="text-xs text-slate-500 -mt-2">Saldo {from.name}: <b className="text-slate-700">{rupiah(from.balance)}</b></p>}
      <Field label="Jumlah"><AmountInput value={form.amount} onChange={v => set({ amount: v })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tanggal"><input type="date" className={inputCls} value={form.date} onChange={e => set({ date: e.target.value })} required /></Field>
        <Field label="Catatan"><input className={inputCls} value={form.description} maxLength={100} placeholder="Opsional" onChange={e => set({ description: e.target.value })} /></Field>
      </div>
      <p className="text-[11px] text-slate-500">Transfer memindahkan saldo antar dompet dan tidak dihitung sebagai pemasukan atau pengeluaran.</p>
      <ErrorText error={error} />
      <Actions onCancel={onClose} submitting={submitting} label="Transfer" />
    </form>
  );
}

export function TransferModal({ show, onClose, ...rest }) {
  return (
    <Sheet show={show} onClose={onClose} title="Transfer antar dompet" size="max-w-md">
      <TransferForm onClose={onClose} {...rest} />
    </Sheet>
  );
}

function WalletForm({ initial, onSubmit, onClose }) {
  const [form, setForm] = useState(() => initial
    ? { name: initial.name, type: initial.type, color: initial.color, initial_balance: initial.initial_balance }
    : { name: '', type: 'bank', color: WALLET_COLORS[1], initial_balance: '' });
  const { submitting, error, submit } = useSubmit(onSubmit, onClose);
  const set = (p) => setForm(f => ({ ...f, ...p }));
  return (
    <form className="space-y-4" onSubmit={e => submit(e, { ...form, initial_balance: Number(form.initial_balance) || 0 })}>
      <Field label="Nama dompet">
        <input data-autofocus className={inputCls} value={form.name} maxLength={40} required placeholder="Contoh: BCA, GoPay, Dompet" onChange={e => set({ name: e.target.value })} />
      </Field>
      <Field label="Jenis">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(WALLET_TYPES).map(([k, v]) => (
            <button key={k} type="button" onClick={() => set({ type: k })} aria-pressed={form.type === k}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 ${form.type === k ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'}`}>{v}</button>
          ))}
        </div>
      </Field>
      <Field label="Warna">
        <div className="flex gap-2">
          {WALLET_COLORS.map(c => (
            <button key={c} type="button" aria-label={`Warna ${c}`} aria-pressed={form.color === c} onClick={() => set({ color: c })}
              className={`h-8 w-8 rounded-full ring-offset-2 transition ${form.color === c ? 'ring-2 ring-slate-900' : ''}`} style={{ background: c }} />
          ))}
        </div>
      </Field>
      <Field label="Saldo awal" hint="Saldo sebelum mulai dicatat di FinTrack.">
        <AmountInput value={form.initial_balance} onChange={v => set({ initial_balance: v })} />
      </Field>
      <ErrorText error={error} />
      <Actions onCancel={onClose} submitting={submitting} />
    </form>
  );
}

export function WalletModal({ show, onClose, initial, onSubmit }) {
  return (
    <Sheet show={show} onClose={onClose} title={initial ? 'Edit dompet' : 'Tambah dompet'} size="max-w-md">
      <WalletForm initial={initial} onSubmit={onSubmit} onClose={onClose} />
    </Sheet>
  );
}

function BudgetForm({ initial, categories, onSubmit, onClose }) {
  const [form, setForm] = useState(() => initial ? { category: initial.category, limit: initial.limit } : { category: categories[0] || 'Makanan', limit: '' });
  const { submitting, error, setError, submit } = useSubmit(onSubmit, onClose);
  return (
    <form className="space-y-4" onSubmit={e => {
      if (!form.limit) { e.preventDefault(); setError('Isi batas anggaran.'); return; }
      submit(e, form);
    }}>
      <Field label="Kategori pengeluaran">
        {initial ? <p className="font-bold text-slate-800">{initial.category}</p> : (
          <CategoryPicker type="pengeluaran" value={form.category} onChange={c => setForm(f => ({ ...f, category: c }))} extra={categories} />
        )}
      </Field>
      <Field label="Batas per bulan" hint="Kamu akan dapat notifikasi saat terpakai 80% dan saat terlampaui.">
        <AmountInput autoFocus={!!initial} value={form.limit} onChange={v => setForm(f => ({ ...f, limit: v }))} />
      </Field>
      <ErrorText error={error} />
      <Actions onCancel={onClose} submitting={submitting} />
    </form>
  );
}

export function BudgetModal({ show, onClose, ...rest }) {
  return (
    <Sheet show={show} onClose={onClose} title={rest.initial ? 'Ubah anggaran' : 'Atur anggaran'} size="max-w-md">
      <BudgetForm onClose={onClose} {...rest} />
    </Sheet>
  );
}

const EMOJIS = ['🎯', '💻', '📱', '🏍️', '🚗', '🏠', '✈️', '🎓', '💍', '🎮', '🛡️', '🎁'];

function GoalForm({ initial, onSubmit, onClose }) {
  const [form, setForm] = useState(() => initial
    ? { name: initial.name, emoji: initial.emoji, color: initial.color, target: initial.target, deadline: initial.deadline ? dateKey(initial.deadline) : '' }
    : { name: '', emoji: '🎯', color: '#6366f1', target: '', deadline: '' });
  const { submitting, error, setError, submit } = useSubmit(onSubmit, onClose);
  const set = (p) => setForm(f => ({ ...f, ...p }));
  return (
    <form className="space-y-4" onSubmit={e => {
      if (!form.target) { e.preventDefault(); setError('Isi target dana.'); return; }
      submit(e, form);
    }}>
      <Field label="Ikon">
        <div className="flex flex-wrap gap-1.5">
          {EMOJIS.map(em => (
            <button key={em} type="button" aria-label={`Ikon ${em}`} aria-pressed={form.emoji === em} onClick={() => set({ emoji: em })}
              className={`h-10 w-10 rounded-xl text-xl border-2 ${form.emoji === em ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'}`}>{em}</button>
          ))}
        </div>
      </Field>
      <Field label="Nama target">
        <input data-autofocus className={inputCls} value={form.name} maxLength={60} required placeholder="Contoh: Laptop baru" onChange={e => set({ name: e.target.value })} />
      </Field>
      <Field label="Target dana"><AmountInput value={form.target} onChange={v => set({ target: v })} /></Field>
      <Field label="Tenggat (opsional)" hint="FinTrack menghitung berapa yang perlu ditabung tiap bulan.">
        <input type="date" className={inputCls} min={todayISO()} value={form.deadline} onChange={e => set({ deadline: e.target.value })} />
      </Field>
      <Field label="Warna">
        <div className="flex gap-2">
          {WALLET_COLORS.map(c => (
            <button key={c} type="button" aria-label={`Warna ${c}`} aria-pressed={form.color === c} onClick={() => set({ color: c })}
              className={`h-8 w-8 rounded-full ring-offset-2 ${form.color === c ? 'ring-2 ring-slate-900' : ''}`} style={{ background: c }} />
          ))}
        </div>
      </Field>
      <ErrorText error={error} />
      <Actions onCancel={onClose} submitting={submitting} />
    </form>
  );
}

export function GoalModal({ show, onClose, ...rest }) {
  return (
    <Sheet show={show} onClose={onClose} title={rest.initial ? 'Edit target' : 'Target tabungan baru'} size="max-w-md">
      <GoalForm onClose={onClose} {...rest} />
    </Sheet>
  );
}

function AmountForm({ withdraw, goal, onSubmit, onClose }) {
  const [amount, setAmount] = useState('');
  const { submitting, error, setError, submit } = useSubmit(onSubmit, onClose);
  const left = Math.max(0, goal.target - goal.saved);
  return (
    <form className="space-y-4" onSubmit={e => {
      if (!amount) { e.preventDefault(); setError('Isi jumlahnya.'); return; }
      submit(e, withdraw ? -amount : amount);
    }}>
      <p className="text-sm text-slate-600">Terkumpul <b>{rupiah(goal.saved)}</b> dari {rupiah(goal.target)}.</p>
      <AmountInput autoFocus value={amount} onChange={setAmount} />
      {!withdraw && left > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          {[goal.monthly_needed, left].filter((v, i, a) => v > 0 && a.indexOf(v) === i).map(v => (
            <button key={v} type="button" onClick={() => setAmount(v)} className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold">
              {v === left ? 'Lunasi' : 'Jatah bulan ini'} · {rupiah(v)}
            </button>
          ))}
        </div>
      )}
      <ErrorText error={error} />
      <Actions onCancel={onClose} submitting={submitting} label={withdraw ? 'Ambil dana' : 'Tambah tabungan'} danger={withdraw} />
    </form>
  );
}

export function AmountModal({ show, onClose, goal, withdraw, onSubmit }) {
  return (
    <Sheet show={show} onClose={onClose} title={withdraw ? `Ambil dari ${goal?.name}` : `Nabung untuk ${goal?.name}`} size="max-w-sm">
      {goal && <AmountForm goal={goal} withdraw={withdraw} onSubmit={onSubmit} onClose={onClose} />}
    </Sheet>
  );
}

function RecurringForm({ initial, wallets, onSubmit, onClose }) {
  const [form, setForm] = useState(() => initial ? {
    name: initial.name, type: initial.type, category: initial.category, amount: initial.amount, wallet_id: initial.wallet_id,
    day: initial.day, auto_create: initial.auto_create, remind_days: initial.remind_days,
  } : { name: '', type: 'pengeluaran', category: 'Tagihan', amount: '', wallet_id: wallets[0]?.id ?? null, day: new Date().getDate(), auto_create: false, remind_days: 3 });
  const { submitting, error, setError, submit } = useSubmit(onSubmit, onClose);
  const set = (p) => setForm(f => ({ ...f, ...p }));
  return (
    <form className="space-y-4" onSubmit={e => {
      if (!form.amount) { e.preventDefault(); setError('Isi jumlahnya.'); return; }
      submit(e, { ...form, day: Number(form.day), remind_days: Number(form.remind_days) });
    }}>
      <TypeSwitch value={form.type} onChange={t => set({ type: t, category: t === 'pemasukan' ? 'Gaji' : 'Tagihan' })} />
      <Field label="Nama">
        <input data-autofocus className={inputCls} value={form.name} required maxLength={60} placeholder={form.type === 'pemasukan' ? 'Contoh: Gaji bulanan' : 'Contoh: Listrik, Netflix, Kos'} onChange={e => set({ name: e.target.value })} />
      </Field>
      <Field label="Jumlah"><AmountInput value={form.amount} onChange={v => set({ amount: v })} /></Field>
      <Field label="Kategori">
        <CategoryPicker key={form.type} type={form.type} value={form.category} onChange={c => set({ category: c })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tanggal tiap bulan">
          <select className={inputCls} value={form.day} onChange={e => set({ day: e.target.value })}>
            {Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d === 31 ? '31 / akhir bulan' : d}</option>)}
          </select>
        </Field>
        <Field label="Dompet">
          <WalletSelect wallets={wallets} value={form.wallet_id} onChange={v => set({ wallet_id: v })} allowEmpty />
        </Field>
      </div>
      <Field label="Ingatkan sebelumnya">
        <select className={inputCls} value={form.remind_days} onChange={e => set({ remind_days: e.target.value })}>
          <option value={0}>Hanya saat jatuh tempo</option>
          {[1, 2, 3, 5, 7].map(d => <option key={d} value={d}>{d} hari sebelumnya</option>)}
        </select>
      </Field>
      <label className="flex items-start gap-3 p-3 rounded-2xl border-2 border-slate-200 cursor-pointer has-[:checked]:border-emerald-400 has-[:checked]:bg-emerald-50">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-emerald-600" checked={form.auto_create} onChange={e => set({ auto_create: e.target.checked })} />
        <span>
          <span className="block text-sm font-bold text-slate-800">Catat otomatis</span>
          <span className="block text-xs text-slate-500">Transaksi dibuat sendiri saat jatuh tempo. Cocok untuk langganan dan gaji tetap.</span>
        </span>
      </label>
      <ErrorText error={error} />
      <Actions onCancel={onClose} submitting={submitting} />
    </form>
  );
}

export function RecurringModal({ show, onClose, ...rest }) {
  return (
    <Sheet show={show} onClose={onClose} title={rest.initial ? 'Edit tagihan rutin' : 'Tagihan & rutin baru'}>
      <RecurringForm onClose={onClose} {...rest} />
    </Sheet>
  );
}

const KIND_ICON = { budget: faTriangleExclamation, recurring: faRepeat, goal: faTrophy, recap: faChartLine, reminder: faFire, test: faBell };
const KIND_COLOR = { budget: 'bg-amber-100 text-amber-600', recurring: 'bg-sky-100 text-sky-600', goal: 'bg-indigo-100 text-indigo-600', recap: 'bg-emerald-100 text-emerald-600', reminder: 'bg-orange-100 text-orange-600' };

function timeAgo(v) {
  const s = Math.max(0, (Date.now() - new Date(v).getTime()) / 1000);
  if (s < 60) return 'baru saja';
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}

export function NotificationsPanel({ show, onClose, items, unread, onReadAll, onOpen }) {
  return (
    <Sheet show={show} onClose={onClose} title="Notifikasi" subtitle={unread ? `${unread} belum dibaca` : 'Semua sudah dibaca'} size="max-w-md">
      {unread > 0 && (
        <button type="button" onClick={onReadAll} className="mb-3 text-xs font-bold text-emerald-700 flex items-center gap-1.5">
          <FontAwesomeIcon icon={faCheckDouble} /> Tandai semua dibaca
        </button>
      )}
      {items.length === 0 ? (
        <div className="py-10 text-center">
          <FontAwesomeIcon icon={faBell} className="text-3xl text-slate-300" />
          <p className="text-sm font-bold text-slate-600 mt-3">Belum ada notifikasi</p>
          <p className="text-xs text-slate-500 mt-1">Peringatan anggaran, tagihan, dan pencapaian akan muncul di sini.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map(n => (
            <li key={n.id}>
              <button type="button" onClick={() => onOpen(n)} className={`w-full text-left flex gap-3 p-3 rounded-2xl transition-colors ${n.read ? 'hover:bg-slate-50' : 'bg-emerald-50/60 hover:bg-emerald-50'}`}>
                <span className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center text-sm ${KIND_COLOR[n.kind] || 'bg-slate-100 text-slate-600'}`}>
                  <FontAwesomeIcon icon={KIND_ICON[n.kind] || faBullseye} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-800">{n.title}</span>
                  <span className="block text-xs text-slate-600 mt-0.5">{n.body}</span>
                  <span className="block text-[11px] text-slate-400 mt-1">{timeAgo(n.created_at)}</span>
                </span>
                {!n.read && <span className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" aria-label="Belum dibaca" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
