import { useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark, faTriangleExclamation, faCircleCheck, faCircleNotch, faBell } from '@fortawesome/free-solid-svg-icons';

export function Sheet({ show, onClose, title, subtitle, children, size = 'max-w-lg' }) {
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [show, onClose]);

  if (!show) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade" />
      <div className={`relative bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full ${size} max-h-[92vh] flex flex-col animate-sheet`}>
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex justify-between items-center gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-900 truncate">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup"
            className="h-9 w-9 shrink-0 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-500 hover:bg-rose-50 transition-colors">
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-500 mt-1">{hint}</span>}
    </label>
  );
}

export const inputCls = 'w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:border-emerald-400 focus:bg-white transition-colors placeholder:text-slate-400';

export function AmountInput({ value, onChange, autoFocus, placeholder = '0' }) {
  const display = value === '' || value === undefined ? '' : new Intl.NumberFormat('id-ID').format(value);
  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">Rp</span>
      <input inputMode="numeric" autoFocus={autoFocus} value={display} placeholder={placeholder}
        onChange={e => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 13);
          onChange(digits === '' ? '' : Number(digits));
        }}
        className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-xl font-black text-slate-900 focus:outline-none focus:border-emerald-400 focus:bg-white transition-colors placeholder:text-slate-300" />
    </div>
  );
}

export function Actions({ onCancel, submitting, label = 'Simpan', danger }) {
  return (
    <div className="flex gap-3 pt-2">
      <button type="button" onClick={onCancel} className="flex-1 py-3 rounded-2xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">Batal</button>
      <button type="submit" disabled={submitting}
        className={`flex-1 flex justify-center items-center gap-2 py-3 rounded-2xl text-sm font-bold text-white disabled:opacity-60 transition-colors shadow-lg ${danger ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20' : 'bg-slate-900 hover:bg-slate-700 shadow-slate-900/20'}`}>
        {submitting && <FontAwesomeIcon icon={faCircleNotch} spin />}
        {label}
      </button>
    </div>
  );
}

export function ConfirmModal({ show, title, message, confirmLabel = 'Hapus', onCancel, onConfirm, busy, children }) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Batal" onClick={onCancel} className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade" />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center animate-pop">
        <div className="h-14 w-14 bg-rose-100 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <FontAwesomeIcon icon={faTriangleExclamation} className="text-xl" />
        </div>
        <h3 className="text-base font-black text-slate-900 mb-1.5">{title}</h3>
        <p className="text-sm text-slate-500 mb-5">{message}</p>
        {children}
        <div className="flex gap-3">
          <button type="button" onClick={onCancel} className="flex-1 py-3 rounded-2xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">Batal</button>
          <button type="button" onClick={onConfirm} disabled={busy} className="flex-1 py-3 rounded-2xl text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 flex items-center justify-center gap-2">
            {busy && <FontAwesomeIcon icon={faCircleNotch} spin />}{confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  const error = toast.type === 'error';
  const bell = toast.type === 'notification';
  return (
    <div className="fixed bottom-24 md:bottom-6 inset-x-0 z-[70] flex justify-center px-4 pointer-events-none" role="status" aria-live="polite">
      <div className={`max-w-md rounded-2xl shadow-2xl px-4 py-3 flex items-center gap-3 animate-pop ${error ? 'bg-rose-600' : 'bg-slate-900'} text-white`}>
        <FontAwesomeIcon icon={error ? faTriangleExclamation : bell ? faBell : faCircleCheck} className={error ? 'text-white' : bell ? 'text-amber-300 animate-ring' : 'text-emerald-400'} />
        <p className="text-sm font-bold">{toast.message}</p>
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }) {
  return (
    <div className="py-12 px-6 flex flex-col items-center text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
      <div className="h-14 w-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
        <FontAwesomeIcon icon={icon} className="text-xl" />
      </div>
      <p className="text-sm font-bold text-slate-700">{title}</p>
      {text && <p className="text-xs mt-1 text-slate-500 max-w-xs">{text}</p>}
      {action}
    </div>
  );
}

export function Progress({ value, color }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}
