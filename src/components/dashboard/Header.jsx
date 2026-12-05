import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faWallet, faPlus, faBell, faChevronDown, faChevronRight, faGear, faRightFromBracket, faEye, faEyeSlash, faSeedling,
} from '@fortawesome/free-solid-svg-icons';
import { initials, greeting, rupiah, rupiahShort } from '../../lib/format';
import { useUI } from '../../lib/ui';

const TONES = [
  'from-indigo-500 to-purple-600', 'from-emerald-500 to-teal-600', 'from-rose-500 to-orange-500',
  'from-sky-500 to-indigo-600', 'from-fuchsia-500 to-pink-600', 'from-amber-500 to-rose-500',
];

function toneFor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

export default function Header({ user, unread, stats, onAdd, onBell, onSettings, onLogout }) {
  const { hide, setHide } = useUI();
  const [open, setOpen] = useState(false);
  const [ringing, setRinging] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    let id;
    const onNew = () => {
      setRinging(true);
      clearTimeout(id);
      id = setTimeout(() => setRinging(false), 1200);
    };
    window.addEventListener('ft:new-notification', onNew);
    return () => {
      clearTimeout(id);
      window.removeEventListener('ft:new-notification', onNew);
    };
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const name = user?.name || localStorage.getItem('ft_username') || 'Pengguna';
  const tone = toneFor(name);
  const joined = user?.created_at ? new Date(user.created_at) : null;
  const since = joined && joined.getFullYear() > 2000 ? joined.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }) : '';
  const item = 'w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-sm font-bold text-slate-700 hover:bg-slate-50';
  const iconBtn = 'relative h-10 w-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors';

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200/70 px-4 sm:px-6 sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
      <div className="flex justify-between items-center h-14 sm:h-16">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-200">
            <FontAwesomeIcon icon={faWallet} className="text-sm" />
          </span>
          <span className="font-black text-lg tracking-tight text-slate-900">FinTrack</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button type="button" onClick={onBell} className={iconBtn} aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ''}`}>
            <FontAwesomeIcon icon={faBell} className={ringing ? 'animate-ring text-amber-500' : ''} />
            {unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
          </button>
          <button type="button" onClick={onAdd} className="hidden md:flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-200 ml-1">
            <FontAwesomeIcon icon={faPlus} /> Catat
          </button>
          <div className="relative ml-1" ref={ref}>
            <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu" aria-label={`Akun ${name}`}
              className={`group flex items-center gap-2.5 pl-1 pr-2 sm:pr-3 py-1 rounded-2xl border transition ${open ? 'bg-slate-50 border-slate-200' : 'border-transparent hover:bg-slate-50 hover:border-slate-200'}`}>
              <span className="relative">
                <span className={`h-9 w-9 rounded-[14px] bg-gradient-to-br ${tone} flex items-center justify-center text-white text-xs font-black shadow-md ring-2 ring-white transition-transform group-hover:-rotate-6 group-hover:scale-105`}>{initials(name)}</span>
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" aria-hidden />
              </span>
              <span className="hidden sm:flex flex-col items-start leading-tight text-left">
                <span className="text-[10px] font-bold text-slate-400">{greeting()}</span>
                <span className="text-xs font-extrabold text-slate-800 max-w-[110px] truncate">{name.split(' ')[0]}</span>
              </span>
              <FontAwesomeIcon icon={faChevronDown} className={`text-[10px] text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <div role="menu" className="absolute right-0 top-full mt-2 w-[19rem] max-w-[calc(100vw-2rem)] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-pop">
                <div className={`relative overflow-hidden bg-gradient-to-br ${tone} p-4 text-white`}>
                  <span className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/15" aria-hidden />
                  <span className="absolute right-12 -bottom-12 h-24 w-24 rounded-full bg-white/10" aria-hidden />
                  <div className="relative flex items-center gap-3">
                    <span className="h-14 w-14 shrink-0 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-lg font-black ring-2 ring-white/40">{initials(name)}</span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-white/80">{greeting()} 👋</p>
                      <p className="text-base font-black truncate">{name}</p>
                      <p className="text-[11px] text-white/80 truncate">{user?.email}</p>
                    </div>
                  </div>
                  {since && (
                    <span className="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/15 px-2.5 py-1 text-[10px] font-bold">
                      <FontAwesomeIcon icon={faSeedling} /> Member sejak {since}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5 p-3 border-b border-slate-100">
                  <div className="rounded-2xl bg-emerald-50 px-2 py-2 text-center">
                    <p className="text-[10px] font-bold text-emerald-700">Saldo</p>
                    <p className="text-[11px] font-black text-emerald-900 truncate" title={hide ? undefined : rupiah(stats.balance)}>{hide ? 'Rp •••' : `Rp ${rupiahShort(stats.balance)}`}</p>
                  </div>
                  <div className="rounded-2xl bg-orange-50 px-2 py-2 text-center">
                    <p className="text-[10px] font-bold text-orange-700">Streak</p>
                    <p className="text-[11px] font-black text-orange-900">🔥 {stats.streak} hari</p>
                  </div>
                  <div className="rounded-2xl bg-sky-50 px-2 py-2 text-center">
                    <p className="text-[10px] font-bold text-sky-700">Skor</p>
                    <p className="text-[11px] font-black text-sky-900">{stats.score}<span className="text-sky-500 font-bold">/100</span></p>
                  </div>
                </div>

                <div className="p-1.5">
                  <button type="button" role="menuitem" onClick={() => setHide(!hide)} className={item}>
                    <span className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"><FontAwesomeIcon icon={hide ? faEye : faEyeSlash} /></span>
                    <span className="flex-1 text-left">{hide ? 'Tampilkan nominal' : 'Sembunyikan nominal'}</span>
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setOpen(false); onSettings(); }} className={item}>
                    <span className="h-8 w-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600"><FontAwesomeIcon icon={faGear} /></span>
                    <span className="flex-1 text-left">Pengaturan akun</span>
                    <FontAwesomeIcon icon={faChevronRight} className="text-[10px] text-slate-300" />
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setOpen(false); onLogout(); }} className={`${item} text-rose-600 hover:bg-rose-50`}>
                    <span className="h-8 w-8 rounded-xl bg-rose-50 flex items-center justify-center"><FontAwesomeIcon icon={faRightFromBracket} /></span>
                    <span className="flex-1 text-left">Keluar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
