import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRepeat } from '@fortawesome/free-solid-svg-icons';
import { categoryIcon, isTransfer } from '../../lib/format';
import { useUI } from '../../lib/ui';

export default function TxItem({ tx, wallet, onClick, showDate }) {
  const { money } = useUI();
  const income = tx.type === 'pemasukan';
  const transfer = isTransfer(tx);
  const tone = transfer ? 'bg-slate-100 text-slate-600' : income ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600';
  return (
    <button type="button" onClick={onClick} className="w-full flex items-center gap-3 px-3.5 py-3 bg-white rounded-2xl border border-slate-100 hover:border-slate-200 hover:shadow-sm transition text-left">
      <span className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm shrink-0 ${tone}`}>
        <FontAwesomeIcon icon={categoryIcon(tx.category)} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold text-slate-900 truncate">{tx.description || tx.category}</span>
        <span className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 truncate">
          <span className="font-semibold">{tx.category}</span>
          {wallet && <><span aria-hidden>·</span><span className="truncate">{wallet.name}</span></>}
          {showDate && <><span aria-hidden>·</span><span>{showDate}</span></>}
          {tx.recurring_id && <FontAwesomeIcon icon={faRepeat} className="text-sky-500" title="Dari tagihan rutin" />}
        </span>
      </span>
      <span className={`text-sm font-black whitespace-nowrap ${transfer ? 'text-slate-500' : income ? 'text-emerald-600' : 'text-rose-600'}`}>
        {income ? '+' : '-'}{money(tx.amount)}
      </span>
    </button>
  );
}
