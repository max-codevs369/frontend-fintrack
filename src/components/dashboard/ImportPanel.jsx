import { useState } from 'react';
import ImportView from './ImportView';
import { api } from '../../lib/api';

function parseCSV(text) {
  const clean = (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const sep = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const lines = clean.trim().split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };
  const parseRow = (line) => {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
        continue;
      }
      if (ch === sep && !quoted) { out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const headers = parseRow(lines[0]);
  const rows = lines.slice(1).map(l => {
    const vals = parseRow(l);
    return Object.fromEntries(headers.map((h, i) => [h, vals[i] || '']));
  });
  return { headers, rows };
}

const MONTHS = { jan: '01', feb: '02', mar: '03', apr: '04', mei: '05', may: '05', jun: '06', jul: '07', agu: '08', agt: '08', aug: '08', sep: '09', okt: '10', oct: '10', nov: '11', des: '12', dec: '12' };

function parseDate(str) {
  if (!str) return null;
  const part = str.trim().split(' ')[0];
  const dmy = part.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (dmy) {
    const y = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${y}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(part)) return part;
  const named = str.trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (named && MONTHS[named[2].toLowerCase().slice(0, 3)]) return `${named[3]}-${MONTHS[named[2].toLowerCase().slice(0, 3)]}-${named[1].padStart(2, '0')}`;
  return null;
}

function parseNominal(str) {
  if (!str) return 0;
  let s = String(str).replace(/[^\d,.-]/g, '');
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/\.\d{1,2}$/.test(s) && (s.match(/\./g) || []).length === 1 && !/,/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(/[.,]/g, '');
  return Math.abs(parseFloat(s)) || 0;
}

const GUESS = [
  [/gaji|salary|payroll/i, 'pemasukan', 'Gaji'],
  [/gofood|grabfood|shopeefood|resto|cafe|kopi|makan|warung|bakso|ayam/i, 'pengeluaran', 'Makanan'],
  [/gojek|goride|grab|maxim|bensin|pertamina|shell|parkir|tol|krl|mrt|transjakarta/i, 'pengeluaran', 'Transportasi'],
  [/pln|listrik|pdam|bpjs|tagihan/i, 'pengeluaran', 'Tagihan'],
  [/pulsa|paket data|telkomsel|indihome|xl |smartfren|internet/i, 'pengeluaran', 'Pulsa & Internet'],
  [/tokopedia|shopee|lazada|blibli|alfamart|indomaret|belanja/i, 'pengeluaran', 'Belanja'],
  [/netflix|spotify|youtube|steam|bioskop|cgv|xxi/i, 'pengeluaran', 'Hiburan'],
  [/apotek|klinik|rumah sakit|dokter/i, 'pengeluaran', 'Kesehatan'],
];

function guessCategory(desc, type) {
  for (const [re, t, cat] of GUESS) if (t === type && re.test(desc)) return cat;
  return 'Lainnya';
}

export default function ImportPanel({ wallets, navigateTo, onDone, notify }) {
  const [importStep, setImportStep] = useState(1);
  const [importBank, setImportBank] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [importCSV, setImportCSV] = useState({ headers: [], rows: [] });
  const [importMapping, setImportMapping] = useState({ date: '', description: '', debit: '', credit: '' });
  const [importPreview, setImportPreview] = useState([]);
  const [importWalletId, setImportWalletId] = useState(wallets[0]?.id ?? '');
  const [importLoading, setImportLoading] = useState(false);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { notify('File terlalu besar (maks 2 MB).', 'error'); return; }
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseCSV(ev.target.result);
      if (!parsed.headers.length) { notify('File kosong atau bukan CSV.', 'error'); return; }
      setImportCSV(parsed);
      const tmpl = importBank && importBank.id !== 'custom' ? importBank.columns : null;
      const find = (want, idx) => parsed.headers.find(h => tmpl && h.toLowerCase() === want.toLowerCase()) || parsed.headers[idx] || '';
      setImportMapping({
        date: find(tmpl?.date || '', 0), description: find(tmpl?.description || '', 1),
        debit: find(tmpl?.debit || '', 2), credit: find(tmpl?.credit || '', 3),
      });
      setImportStep(3);
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleBuildPreview = () => {
    if (!importMapping.date || !importMapping.description) { notify('Pilih kolom Tanggal dan Keterangan.', 'error'); return; }
    const preview = importCSV.rows.map((row, i) => {
      const debit = importMapping.debit ? parseNominal(row[importMapping.debit]) : 0;
      const credit = importMapping.credit ? parseNominal(row[importMapping.credit]) : 0;
      const date = parseDate(row[importMapping.date] || '');
      if (!date || (debit <= 0 && credit <= 0)) return null;
      const type = debit > 0 ? 'pengeluaran' : 'pemasukan';
      const description = (row[importMapping.description] || '').slice(0, 200);
      return { _idx: i, date, description, amount: debit > 0 ? debit : credit, type, category: guessCategory(description, type), wallet_id: importWalletId || null, selected: true };
    }).filter(Boolean);
    setImportPreview(preview);
    setImportStep(4);
  };

  const handleImportSubmit = async () => {
    const selected = importPreview.filter(r => r.selected);
    if (!selected.length) { notify('Tidak ada transaksi dipilih.', 'error'); return; }
    setImportLoading(true);
    try {
      const res = await api('/transactions/bulk', {
        method: 'POST',
        body: { transactions: selected.map(r => ({ type: r.type, category: r.category, description: r.description, amount: r.amount, date: r.date, wallet_id: importWalletId || null })) },
      });
      await onDone();
      setImportStep(5);
      notify(`${res.imported} transaksi berhasil diimpor.`);
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setImportLoading(false);
    }
  };

  const resetImport = () => {
    setImportStep(1); setImportBank(null); setImportFile(null);
    setImportCSV({ headers: [], rows: [] });
    setImportMapping({ date: '', description: '', debit: '', credit: '' });
    setImportPreview([]);
  };

  return (
    <ImportView
      importStep={importStep} setImportStep={setImportStep}
      importBank={importBank} setImportBank={setImportBank}
      importFile={importFile} setImportFile={setImportFile}
      importCSV={importCSV} setImportCSV={setImportCSV}
      importMapping={importMapping} setImportMapping={setImportMapping}
      importPreview={importPreview} setImportPreview={setImportPreview}
      importWalletId={importWalletId} setImportWalletId={setImportWalletId}
      importLoading={importLoading} wallets={wallets}
      handleFileUpload={handleFileUpload} handleBuildPreview={handleBuildPreview}
      handleImportSubmit={handleImportSubmit} resetImport={resetImport} navigateTo={navigateTo}
    />
  );
}
