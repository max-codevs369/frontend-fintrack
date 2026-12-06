import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark, faTriangleExclamation, faCircleCheck, faCircleNotch, faBell } from '@fortawesome/free-solid-svg-icons';

const EXIT_MS = 220;
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

let locks = 0;

function lockScroll() {
  locks += 1;
  if (locks === 1) document.documentElement.classList.add('ft-locked');
  return () => {
    locks = Math.max(0, locks - 1);
    if (locks === 0) document.documentElement.classList.remove('ft-locked');
  };
}

function usePresence(show) {
  const [mounted, setMounted] = useState(show);
  const [prev, setPrev] = useState(show);
  if (show !== prev) {
    setPrev(show);
    if (show) setMounted(true);
  }
  useEffect(() => {
    if (show || !mounted) return undefined;
    const timer = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(timer);
  }, [show, mounted]);
  return mounted;
}

function useDialog(show, onClose, panelRef) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!show) return undefined;
    const opener = document.activeElement;
    const unlock = lockScroll();
    const onKey = (e) => {
      const panel = panelRef.current;
      if (!panel || !panel.contains(document.activeElement) && document.activeElement !== document.body) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [show, panelRef]);
}

function focusFirst(panel) {
  const target = panel?.querySelector('[data-autofocus]');
  if (target && (document.activeElement === panel || !panel.contains(document.activeElement))) target.focus({ preventScroll: true });
}

function useDragToClose(panelRef, onClose) {
  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' || window.matchMedia('(min-width: 640px)').matches) return;
    if (e.target.closest('button,a,input,select,textarea')) return;
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    const panel = panelRef.current;
    if (!d || !panel) return;
    d.dy = Math.max(0, e.clientY - d.y);
    panel.style.transition = 'none';
    panel.style.transform = `translate3d(0, ${d.dy}px, 0)`;
  };
  const onPointerUp = () => {
    const d = drag.current;
    const panel = panelRef.current;
    drag.current = null;
    if (!d || !panel) return;
    const speed = d.dy / Math.max(1, performance.now() - d.t);
    panel.style.transition = '';
    panel.style.transform = '';
    if (d.dy > 110 || speed > 0.6) {
      panel.style.setProperty('--ft-drag', `${d.dy}px`);
      onClose();
    }
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}

export function Sheet({ show, onClose, title, subtitle, children, size = 'max-w-lg' }) {
  const mounted = usePresence(show);
  const panelRef = useRef(null);
  useDialog(show && mounted, onClose, panelRef);
  const dragHandlers = useDragToClose(panelRef, onClose);

  if (!mounted) return null;
  const state = show ? 'open' : 'closed';
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" data-state={state} inert={!show}>
      <div aria-hidden onClick={onClose} className="ft-backdrop absolute inset-0 bg-slate-900/55" data-state={state} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} data-state={state}
        onAnimationEnd={(e) => { if (show && e.target === e.currentTarget) focusFirst(panelRef.current); }}
        className={`ft-sheet relative bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full ${size} max-h-[92dvh] flex flex-col outline-none`}>
        <div className="shrink-0 touch-none select-none sm:touch-auto sm:select-text" {...dragHandlers}>
          <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden>
            <span className="h-1.5 w-10 rounded-full bg-slate-200" />
          </div>
          <div className="px-5 sm:px-6 pt-2 pb-4 sm:py-4 border-b border-slate-100 flex justify-between items-center gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-slate-900 truncate">{title}</h3>
              {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup"
              className="h-9 w-9 shrink-0 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-500 hover:bg-rose-50 transition-colors">
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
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
      <input inputMode="numeric" data-autofocus={autoFocus ? '' : undefined} value={display} placeholder={placeholder}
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
  const mounted = usePresence(show);
  const panelRef = useRef(null);
  useDialog(show && mounted, onCancel, panelRef);

  if (!mounted) return null;
  const state = show ? 'open' : 'closed';
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" data-state={state} inert={!show}>
      <div aria-hidden onClick={onCancel} className="ft-backdrop absolute inset-0 bg-slate-900/55" data-state={state} />
      <div ref={panelRef} role="alertdialog" aria-modal="true" aria-label={title} tabIndex={-1} data-state={state}
        className="ft-dialog relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center outline-none">
        <div className="h-14 w-14 bg-rose-100 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <FontAwesomeIcon icon={faTriangleExclamation} className="text-xl" />
        </div>
        <h3 className="text-base font-black text-slate-900 mb-1.5">{title}</h3>
        <p className="text-sm text-slate-500 mb-5">{message}</p>
        {children}
        <div className="flex gap-3">
          <button type="button" onClick={onCancel} className="flex-1 py-3 rounded-2xl text-sm font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">Batal</button>
          <button type="button" onClick={onConfirm} disabled={busy} className="flex-1 py-3 rounded-2xl text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors">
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
