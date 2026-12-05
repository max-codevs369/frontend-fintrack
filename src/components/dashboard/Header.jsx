import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWallet, faPlus, faBell, faChevronDown, faGear, faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { initials } from '../../lib/format';

export default function Header({ user, unread, onAdd, onBell, onSettings, onLogout }) {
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
            <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100">
              <span className="h-8 w-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white text-xs font-black">{initials(name)}</span>
              <span className="hidden sm:block text-xs font-bold text-slate-800 max-w-[110px] truncate">{name}</span>
              <FontAwesomeIcon icon={faChevronDown} className={`text-[10px] text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <div role="menu" className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-pop">
                <div className="px-4 py-3 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900 truncate">{name}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <div className="p-1.5">
                  <button type="button" role="menuitem" onClick={() => { setOpen(false); onSettings(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50">
                    <FontAwesomeIcon icon={faGear} className="w-4" /> Pengaturan
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setOpen(false); onLogout(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50">
                    <FontAwesomeIcon icon={faRightFromBracket} className="w-4" /> Keluar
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
