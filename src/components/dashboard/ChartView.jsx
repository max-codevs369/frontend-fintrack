import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useUI } from '../../lib/ui';
import { CHART_COLORS, dateKey, formatMonth, isTransfer, monthISO, rupiahShort, todayISO } from '../../lib/format';

function shiftMonth(key, n) {
  const d = new Date(`${key}-01T00:00:00`);
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function ChartTip({ active, payload, label }) {
  const { money } = useUI();
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-xl px-3.5 py-2.5 text-xs">
      {label && <p className="font-bold text-slate-700 mb-1">{label}</p>}
      {payload.map(p => (
        <p key={p.name} className="font-bold" style={{ color: p.color || p.payload?.fill }}>{p.name}: {money(p.value)}</p>
      ))}
    </div>
  );
}

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function ChartView({ transactions }) {
  const { money, hide } = useUI();
  const [month, setMonth] = useState(monthISO());
  const real = useMemo(() => transactions.filter(t => !isTransfer(t)), [transactions]);

  const trend = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const key = shiftMonth(month, i - 5);
    const rows = real.filter(t => dateKey(t.date).startsWith(key));
    return {
      label: formatMonth(key, { month: 'short' }),
      Pemasukan: rows.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0),
      Pengeluaran: rows.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0),
    };
  }), [real, month]);

  const { expenseNow, expensePrev, incomeNow } = useMemo(() => {
    const byCat = (type, key) => {
      const map = {};
      real.filter(t => t.type === type && dateKey(t.date).startsWith(key)).forEach(t => { map[t.category] = (map[t.category] || 0) + t.amount; });
      return map;
    };
    return { expenseNow: byCat('pengeluaran', month), expensePrev: byCat('pengeluaran', shiftMonth(month, -1)), incomeNow: byCat('pemasukan', month) };
  }, [real, month]);
  const toList = (m) => Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const expenseList = toList(expenseNow);
  const incomeList = toList(incomeNow);
  const totalExpense = expenseList.reduce((s, c) => s + c.value, 0);

  const calendar = useMemo(() => {
    const start = new Date(`${month}-01T00:00:00`);
    const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    const lead = (start.getDay() + 6) % 7;
    const daily = Array(days).fill(0);
    real.filter(t => t.type === 'pengeluaran' && dateKey(t.date).startsWith(month)).forEach(t => { daily[Number(dateKey(t.date).slice(8)) - 1] += t.amount; });
    const max = Math.max(...daily, 1);
    return { lead, daily, max };
  }, [real, month]);
  const today = todayISO();

  const heat = (v) => {
    if (v <= 0) return 'bg-slate-50 text-slate-400';
    const r = v / calendar.max;
    if (r > 0.75) return 'bg-rose-500 text-white';
    if (r > 0.5) return 'bg-rose-400 text-white';
    if (r > 0.25) return 'bg-rose-200 text-rose-900';
    return 'bg-rose-100 text-rose-800';
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-black text-slate-900">Analisis</h1>
        <div className="flex items-center gap-1 bg-white rounded-2xl border border-slate-200 p-1">
          <button type="button" aria-label="Bulan sebelumnya" onClick={() => setMonth(m => shiftMonth(m, -1))} className="h-8 w-8 rounded-xl hover:bg-slate-100 text-slate-600"><FontAwesomeIcon icon={faChevronLeft} /></button>
          <span className="text-sm font-bold text-slate-800 min-w-28 text-center">{formatMonth(month)}</span>
          <button type="button" aria-label="Bulan berikutnya" disabled={month >= monthISO()} onClick={() => setMonth(m => shiftMonth(m, 1))} className="h-8 w-8 rounded-xl hover:bg-slate-100 text-slate-600 disabled:opacity-30"><FontAwesomeIcon icon={faChevronRight} /></button>
        </div>
      </div>

      <section className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm">
        <h2 className="text-xs font-extrabold text-slate-600 uppercase tracking-wider mb-3">Tren 6 bulan</h2>
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={trend} barCategoryGap="28%" barGap={3}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => (hide ? '' : rupiahShort(v))} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} width={44} />
            <Tooltip content={<ChartTip />} cursor={{ fill: '#f8fafc' }} />
            <Bar dataKey="Pemasukan" fill="#10b981" radius={[6, 6, 0, 0]} />
            <Bar dataKey="Pengeluaran" fill="#f43f5e" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">Kalender pengeluaran</h2>
          <span className="text-xs text-slate-500">Makin merah, makin boros</span>
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center max-w-md mx-auto">
          {DAYS.map(d => <div key={d} className="text-[10px] font-bold text-slate-500 pb-1">{d}</div>)}
          {Array.from({ length: calendar.lead }, (_, i) => <div key={`e${i}`} />)}
          {calendar.daily.map((v, i) => {
            const key = `${month}-${String(i + 1).padStart(2, '0')}`;
            return (
              <div key={key} title={`${i + 1} ${formatMonth(month, { month: 'long' })}: ${money(v)}`}
                className={`aspect-square rounded-lg sm:rounded-xl flex flex-col items-center justify-center ${heat(v)} ${key === today ? 'ring-2 ring-emerald-500' : ''}`}>
                <span className="text-[11px] font-bold leading-none">{i + 1}</span>
                {v > 0 && !hide && <span className="hidden sm:block text-[9px] font-semibold leading-none mt-0.5 opacity-90">{rupiahShort(v)}</span>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm">
        <h2 className="text-xs font-extrabold text-slate-600 uppercase tracking-wider mb-3">Pengeluaran per kategori</h2>
        {expenseList.length === 0 ? <p className="text-sm text-slate-500 py-6 text-center">Belum ada pengeluaran di bulan ini.</p> : (
          <div className="grid sm:grid-cols-[200px_1fr] gap-4 items-center">
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={expenseList} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2}>
                  {expenseList.map((c, i) => <Cell key={c.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<ChartTip />} />
              </PieChart>
            </ResponsiveContainer>
            <ul className="space-y-2.5">
              {expenseList.map((c, i) => {
                const prev = expensePrev[c.name] || 0;
                const diff = prev ? Math.round(((c.value - prev) / prev) * 100) : null;
                return (
                  <li key={c.name}>
                    <div className="flex items-center justify-between text-sm gap-2">
                      <span className="flex items-center gap-2 min-w-0"><span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} /><span className="font-semibold text-slate-700 truncate">{c.name}</span></span>
                      <span className="font-black text-slate-900 whitespace-nowrap">{money(c.value)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(c.value / totalExpense) * 100}%`, background: CHART_COLORS[i % CHART_COLORS.length] }} /></div>
                      <span className="text-[10px] font-bold text-slate-500 w-9 text-right">{Math.round((c.value / totalExpense) * 100)}%</span>
                      {diff !== null && <span className={`text-[10px] font-bold w-14 text-right ${diff > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{diff > 0 ? '▲' : '▼'} {Math.abs(diff)}%</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <section className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm">
        <h2 className="text-xs font-extrabold text-slate-600 uppercase tracking-wider mb-3">Sumber pemasukan</h2>
        {incomeList.length === 0 ? <p className="text-sm text-slate-500 py-4 text-center">Belum ada pemasukan di bulan ini.</p> : (
          <ul className="space-y-2">
            {incomeList.map((c, i) => (
              <li key={c.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_COLORS[(i + 2) % CHART_COLORS.length] }} /><span className="font-semibold text-slate-700">{c.name}</span></span>
                <span className="font-black text-emerald-700">{money(c.value)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
