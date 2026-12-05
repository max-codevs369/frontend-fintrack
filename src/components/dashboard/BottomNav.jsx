import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHouse, faReceipt, faChartPie, faGrip, faPlus } from '@fortawesome/free-solid-svg-icons';

const ITEMS = [
  { id: 'home', label: 'Beranda', icon: faHouse },
  { id: 'transactions', label: 'Riwayat', icon: faReceipt },
  { id: 'add' },
  { id: 'charts', label: 'Analisis', icon: faChartPie },
  { id: 'menu', label: 'Menu', icon: faGrip },
];

export default function BottomNav({ activeTab, navigateTo, onAdd, onMenu, menuActive, badge }) {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 z-30 pb-[env(safe-area-inset-bottom)]" aria-label="Navigasi">
      <div className="flex items-stretch h-16">
        {ITEMS.map(item => {
          if (item.id === 'add') {
            return (
              <div key="add" className="flex-1 flex items-center justify-center">
                <button type="button" onClick={onAdd} aria-label="Catat transaksi" className="-mt-7 h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xl shadow-emerald-500/40 flex items-center justify-center active:scale-95 transition-transform">
                  <FontAwesomeIcon icon={faPlus} className="text-xl" />
                </button>
              </div>
            );
          }
          const active = item.id === 'menu' ? menuActive : activeTab === item.id;
          return (
            <button key={item.id} type="button" onClick={() => (item.id === 'menu' ? onMenu() : navigateTo(item.id))} aria-current={active ? 'page' : undefined}
              className="relative flex-1 flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform">
              {active && <span className="absolute top-0 h-[3px] w-7 bg-emerald-500 rounded-full" aria-hidden />}
              <span className="relative">
                <FontAwesomeIcon icon={item.icon} className={`text-lg ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                {item.id === 'menu' && badge > 0 && <span className="absolute -top-1 -right-2 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" aria-label="Ada tagihan jatuh tempo" />}
              </span>
              <span className={`text-[10px] font-bold ${active ? 'text-emerald-700' : 'text-slate-500'}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
