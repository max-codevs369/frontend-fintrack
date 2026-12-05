import { faHouse, faReceipt, faChartPie, faBullseye, faPiggyBank, faRepeat, faWallet, faFileImport, faGear } from '@fortawesome/free-solid-svg-icons';

export const TABS = [
  { id: 'home', label: 'Beranda', icon: faHouse },
  { id: 'transactions', label: 'Riwayat', icon: faReceipt },
  { id: 'charts', label: 'Analisis', icon: faChartPie },
  { id: 'budget', label: 'Anggaran', icon: faBullseye },
  { id: 'goals', label: 'Target', icon: faPiggyBank },
  { id: 'recurring', label: 'Tagihan', icon: faRepeat },
  { id: 'wallets', label: 'Dompet', icon: faWallet },
  { id: 'import', label: 'Impor mutasi', icon: faFileImport },
  { id: 'settings', label: 'Pengaturan', icon: faGear },
];

export const ALIASES = { dashboard: 'home', chart: 'charts', insights: 'charts' };
