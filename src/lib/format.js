import {
  faUtensils, faMugHot, faCar, faBagShopping, faFileInvoice, faWifi, faHeartPulse,
  faGraduationCap, faGamepad, faHouse, faHandHoldingHeart, faEllipsis, faBriefcase,
  faLaptopCode, faStore, faChartLine, faGift, faAward, faRightLeft, faPiggyBank,
} from '@fortawesome/free-solid-svg-icons';

export const CATEGORIES = {
  pemasukan: ['Gaji', 'Freelance', 'Bisnis', 'Investasi', 'Bonus', 'Hadiah', 'Lainnya'],
  pengeluaran: ['Makanan', 'Minuman', 'Transportasi', 'Belanja', 'Tagihan', 'Pulsa & Internet', 'Kesehatan', 'Pendidikan', 'Hiburan', 'Rumah', 'Donasi', 'Lainnya'],
};

const ICONS = {
  Makanan: faUtensils, Minuman: faMugHot, Transportasi: faCar, Belanja: faBagShopping,
  Tagihan: faFileInvoice, 'Pulsa & Internet': faWifi, Kesehatan: faHeartPulse,
  Pendidikan: faGraduationCap, Hiburan: faGamepad, Rumah: faHouse, Donasi: faHandHoldingHeart,
  Gaji: faBriefcase, Freelance: faLaptopCode, Bisnis: faStore, Investasi: faChartLine,
  Bonus: faAward, Hadiah: faGift, Transfer: faRightLeft, Tabungan: faPiggyBank,
};

export const CHART_COLORS = ['#10b981', '#6366f1', '#f59e0b', '#f43f5e', '#8b5cf6', '#0ea5e9', '#ec4899', '#14b8a6', '#84cc16', '#f97316'];

export function categoryIcon(name) {
  return ICONS[name] || faEllipsis;
}

export const WALLET_TYPES = { cash: 'Tunai', bank: 'Bank', ewallet: 'E-Wallet', card: 'Kartu Kredit', other: 'Lainnya' };
export const WALLET_COLORS = ['#10b981', '#6366f1', '#0ea5e9', '#f59e0b', '#f43f5e', '#8b5cf6', '#ec4899', '#0f172a'];

const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

export function rupiah(v) {
  return idr.format(Math.round(v ?? 0)).replace(/\s/g, '');
}

export function rupiahShort(v) {
  const n = Math.abs(v || 0);
  const sign = v < 0 ? '-' : '';
  if (n >= 1e9) return `${sign}${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace('.', ',')} M`;
  if (n >= 1e6) return `${sign}${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',')} jt`;
  if (n >= 1e3) return `${sign}${Math.round(n / 1e3)} rb`;
  return `${sign}${Math.round(n)}`;
}

export function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function monthISO(offset = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function dateKey(v) {
  return (v || '').slice(0, 10);
}

export function toDate(v) {
  return new Date(`${dateKey(v)}T00:00:00`);
}

export function formatDate(v, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return toDate(v).toLocaleDateString('id-ID', opts);
}

export function formatMonth(key, opts = { month: 'long', year: 'numeric' }) {
  return new Date(`${key}-01T00:00:00`).toLocaleDateString('id-ID', opts);
}

export function dayLabel(v) {
  const key = dateKey(v);
  const today = todayISO();
  const y = new Date(`${today}T00:00:00`);
  y.setDate(y.getDate() - 1);
  const yesterday = new Date(y.getTime() - y.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  if (key === today) return 'Hari ini';
  if (key === yesterday) return 'Kemarin';
  return formatDate(key, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function daysUntil(v) {
  return Math.round((toDate(v) - toDate(todayISO())) / 86400000);
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export function initials(name) {
  return (name || 'U').split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function isTransfer(t) {
  return Boolean(t.transfer_id);
}

export function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
