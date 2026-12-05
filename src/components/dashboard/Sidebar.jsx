import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { TABS } from '../../lib/nav';

export default function Sidebar({ activeTab, navigateTo, handleLogout, badges = {} }) {
  return (
    <aside className="hidden md:flex flex-col w-60 shrink-0 bg-white border-r border-slate-200 h-[calc(100vh-64px)] sticky top-16 overflow-y-auto">
      <nav className="flex-1 p-3 space-y-0.5" aria-label="Menu utama">
        {TABS.map(tab => {
          const active = activeTab === tab.id;
          return (
            <button key={tab.id} type="button" onClick={() => navigateTo(tab.id)} aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors text-left ${active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              <span className={`h-8 w-8 rounded-xl flex items-center justify-center text-xs ${active ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200' : 'bg-slate-100 text-slate-500'}`}>
                <FontAwesomeIcon icon={tab.icon} />
              </span>
              {tab.label}
              {badges[tab.id] > 0 && <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">{badges[tab.id]}</span>}
            </button>
          );
        })}
      </nav>
      <div className="p-3 border-t border-slate-100">
        <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors">
          <span className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-xs"><FontAwesomeIcon icon={faRightFromBracket} /></span>
          Keluar
        </button>
      </div>
    </aside>
  );
}
