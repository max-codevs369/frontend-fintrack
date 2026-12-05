import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays, faChevronLeft, faChevronRight, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { monthISO } from '../../lib/format';

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function shift(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function label(key) {
  const [y, m] = key.split('-').map(Number);
  return `${LONG[m - 1]} ${y}`;
}

export default function MonthPicker({ value, onChange, marked }) {
  const thisMonth = monthISO();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => Number((value || thisMonth).slice(0, 4)));
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) setYear(Number((value || thisMonth).slice(0, 4)));
    setOpen(o => !o);
  };
  const pick = (key) => { onChange(key); setOpen(false); };
  const step = 'h-full w-7 flex items-center justify-center text-emerald-700 hover:bg-emerald-100 disabled:opacity-30';

  return (
    <div className="relative" ref={ref}>
      {value ? (
        <div className="flex items-stretch h-[34px] rounded-xl border-2 border-emerald-500 bg-emerald-50 overflow-hidden">
          <button type="button" onClick={() => onChange(shift(value, -1))} className={step} aria-label="Bulan sebelumnya">
            <FontAwesomeIcon icon={faChevronLeft} className="text-[10px]" />
          </button>
          <button type="button" onClick={toggle} aria-expanded={open} aria-haspopup="dialog"
            className="flex items-center gap-1.5 px-1.5 text-xs font-bold text-emerald-800">
            <FontAwesomeIcon icon={faCalendarDays} /> {label(value)}
          </button>
          <button type="button" onClick={() => onChange(shift(value, 1))} disabled={value >= thisMonth} className={step} aria-label="Bulan berikutnya">
            <FontAwesomeIcon icon={faChevronRight} className="text-[10px]" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={toggle} aria-expanded={open} aria-haspopup="dialog"
          className="h-[34px] flex items-center gap-2 px-3 rounded-xl text-xs font-bold border-2 border-slate-200 text-slate-600 hover:border-emerald-300 hover:text-emerald-700 bg-white">
          <FontAwesomeIcon icon={faCalendarDays} className="text-emerald-500" /> Semua bulan
          <FontAwesomeIcon icon={faChevronDown} className={`text-[9px] transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}

      {open && (
        <div role="dialog" aria-label="Pilih bulan" className="absolute left-0 top-full mt-2 z-40 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 animate-pop">
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => setYear(y => y - 1)} className="h-8 w-8 rounded-lg hover:bg-slate-100 text-slate-600" aria-label="Tahun sebelumnya">
              <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
            </button>
            <span className="text-sm font-black text-slate-900">{year}</span>
            <button type="button" onClick={() => setYear(y => y + 1)} disabled={year >= Number(thisMonth.slice(0, 4))} className="h-8 w-8 rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-30" aria-label="Tahun berikutnya">
              <FontAwesomeIcon icon={faChevronRight} className="text-xs" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SHORT.map((m, i) => {
              const key = `${year}-${String(i + 1).padStart(2, '0')}`;
              const selected = key === value;
              const future = key > thisMonth;
              const has = marked?.has(key);
              return (
                <button key={key} type="button" disabled={future} onClick={() => pick(key)} aria-pressed={selected}
                  className={`relative py-2.5 rounded-xl text-xs font-bold transition ${selected ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200' : key === thisMonth ? 'ring-2 ring-emerald-300 text-emerald-700 hover:bg-emerald-50' : 'text-slate-700 hover:bg-slate-100'} disabled:text-slate-300 disabled:hover:bg-transparent`}>
                  {m}
                  {has && <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full ${selected ? 'bg-white' : 'bg-emerald-500'}`} aria-hidden />}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => pick('')} className={`flex-1 py-2 rounded-xl text-xs font-bold ${value ? 'bg-slate-100 text-slate-700' : 'bg-slate-900 text-white'}`}>Semua bulan</button>
            <button type="button" onClick={() => pick(thisMonth)} className="flex-1 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700">Bulan ini</button>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-emerald-500" aria-hidden /> ada transaksi</p>
        </div>
      )}
    </div>
  );
}
