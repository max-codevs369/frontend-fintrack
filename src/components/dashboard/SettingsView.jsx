import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBell, faUser, faLock, faDatabase, faEyeSlash, faTriangleExclamation, faCircleNotch,
  faPaperPlane, faServer, faMobileScreen, faRightFromBracket, faMusic,
} from '@fortawesome/free-solid-svg-icons';
import { Field, inputCls, ConfirmModal } from './Sheet';
import { api, API_URL } from '../../lib/api';
import { soundEnabled, setSoundEnabled, playSound } from '../../lib/sound';
import { pushSupported, currentSubscription, enablePush, disablePush, isIOSWithoutInstall } from '../../lib/push';

function Card({ icon, title, children, tone = 'bg-slate-100 text-slate-600' }) {
  return (
    <section className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2.5 mb-4">
        <span className={`h-9 w-9 rounded-xl flex items-center justify-center ${tone}`}><FontAwesomeIcon icon={icon} /></span>
        <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, label, hint, disabled }) {
  return (
    <label className={`flex items-center justify-between gap-4 py-2 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <span>
        <span className="block text-sm font-bold text-slate-800">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" aria-hidden />
    </label>
  );
}

const btn = 'px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60';

export default function SettingsView({ user, hide, setHide, onUserChange, notify, onExportAll, onLogout, onDeleted, reload }) {
  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [sound, setSound] = useState(soundEnabled);
  const [soundIdx, setSoundIdx] = useState(0);
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [del, setDel] = useState({ open: false, password: '', busy: false });
  const [server, setServer] = useState('checking');

  useEffect(() => {
    let alive = true;
    currentSubscription().then(s => alive && setPushOn(Boolean(s))).catch(() => {});
    api('/ping', { auth: false }).then(() => alive && setServer('online')).catch(() => alive && setServer('offline'));
    return () => { alive = false; };
  }, []);

  const update = async (body, msg) => {
    try {
      const res = await api('/me', { method: 'PATCH', body });
      onUserChange(res.user);
      if (msg) notify(msg);
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const togglePush = async (on) => {
    setPushBusy(true);
    try {
      if (on) {
        await enablePush();
        setPushOn(true);
        notify('Notifikasi aktif di perangkat ini.');
      } else {
        await disablePush();
        setPushOn(false);
        notify('Notifikasi dimatikan di perangkat ini.');
      }
      reload();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setPushBusy(false);
    }
  };

  const testPush = async () => {
    setPushBusy(true);
    try {
      await api('/push/test', { method: 'POST' });
      notify('Notifikasi uji dikirim.');
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setPushBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      const res = await api('/me/password', { method: 'POST', body: pw });
      localStorage.setItem('token', res.token);
      setPw({ current_password: '', new_password: '' });
      notify(res.message);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setPwBusy(false);
    }
  };

  const deleteAccount = async () => {
    setDel(d => ({ ...d, busy: true }));
    try {
      await api('/me', { method: 'DELETE', body: { password: del.password } });
      onDeleted();
    } catch (e) {
      notify(e.message, 'error');
      setDel(d => ({ ...d, busy: false }));
    }
  };

  const supported = pushSupported();
  const iosHint = isIOSWithoutInstall();

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-black text-slate-900">Pengaturan</h1>

      <Card icon={faBell} title="Notifikasi" tone="bg-amber-100 text-amber-600">
        {!supported ? (
          <p className="text-sm text-slate-600 bg-slate-50 rounded-2xl p-3">
            {iosHint ? 'Di iPhone, tambahkan FinTrack ke Layar Utama dulu (Bagikan → Tambah ke Layar Utama), lalu buka dari ikonnya untuk mengaktifkan notifikasi.' : 'Browser ini belum mendukung notifikasi push.'}
          </p>
        ) : (
          <Toggle checked={pushOn} disabled={pushBusy} onChange={togglePush} label="Notifikasi push di perangkat ini" hint="Peringatan anggaran, tagihan, target, dan pengingat." />
        )}
        {pushOn && (
          <button type="button" onClick={testPush} disabled={pushBusy} className={`${btn} mt-2 bg-amber-50 text-amber-800 w-full sm:w-auto`}>
            {pushBusy ? <FontAwesomeIcon icon={faCircleNotch} spin /> : <FontAwesomeIcon icon={faPaperPlane} />} Kirim notifikasi uji
          </button>
        )}
        <div className="border-t border-slate-100 mt-4 pt-2">
          <Toggle checked={sound} onChange={v => { setSound(v); setSoundEnabled(v); if (v) playSound('default', { force: true }); }}
            label="Suara notifikasi" hint="Bunyi khas FinTrack saat ada notifikasi baru selagi aplikasi dibuka." />
          {sound && (
            <button type="button" onClick={() => {
              const kinds = [['default', 'Umum'], ['budget', 'Anggaran'], ['recurring', 'Tagihan'], ['goal', 'Target tercapai'], ['reminder', 'Pengingat'], ['recap', 'Rekap']];
              const [kind, label] = kinds[soundIdx % kinds.length];
              playSound(kind, { force: true });
              notify(`Suara: ${label}`, 'notification');
              setSoundIdx(i => i + 1);
            }} className={`${btn} mt-1 mb-2 bg-emerald-50 text-emerald-800 w-full sm:w-auto`}>
              <FontAwesomeIcon icon={faMusic} /> Coba suara
            </button>
          )}
        </div>
        <div className="border-t border-slate-100 pt-2 divide-y divide-slate-100">
          <Toggle checked={!!user?.reminder_enabled} onChange={v => update({ reminder_enabled: v }, v ? 'Pengingat harian aktif.' : 'Pengingat harian dimatikan.')}
            label="Pengingat harian" hint="Diingatkan kalau belum mencatat transaksi hari itu." />
          {user?.reminder_enabled && (
            <div className="flex items-center justify-between py-3">
              <span className="text-sm font-bold text-slate-800">Jam pengingat</span>
              <select className="px-3 py-2 rounded-xl border-2 border-slate-200 text-sm font-bold" value={user.reminder_hour} onChange={e => update({ reminder_hour: Number(e.target.value) }, 'Jam pengingat disimpan.')}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, '0')}.00</option>)}
              </select>
            </div>
          )}
          <Toggle checked={!!user?.weekly_recap} onChange={v => update({ weekly_recap: v }, v ? 'Rekap mingguan aktif.' : 'Rekap mingguan dimatikan.')}
            label="Rekap mingguan" hint="Ringkasan pemasukan dan pengeluaran setiap Senin pagi." />
        </div>
      </Card>

      <Card icon={faUser} title="Profil" tone="bg-indigo-100 text-indigo-600">
        <form className="flex gap-2 items-end" onSubmit={async e => { e.preventDefault(); setSavingName(true); await update({ name }, 'Nama diperbarui.'); setSavingName(false); }}>
          <div className="flex-1"><Field label="Nama"><input className={inputCls} value={name} maxLength={60} required onChange={e => setName(e.target.value)} /></Field></div>
          <button type="submit" disabled={savingName || name.trim() === user?.name} className={`${btn} bg-slate-900 text-white h-[46px]`}>{savingName && <FontAwesomeIcon icon={faCircleNotch} spin />}Simpan</button>
        </form>
        <p className="text-xs text-slate-500 mt-3">Email: <b className="text-slate-700">{user?.email}</b></p>
      </Card>

      <Card icon={faEyeSlash} title="Privasi" tone="bg-slate-100 text-slate-700">
        <Toggle checked={hide} onChange={setHide} label="Sembunyikan nominal" hint="Berguna saat membuka aplikasi di tempat umum." />
      </Card>

      <Card icon={faLock} title="Keamanan" tone="bg-emerald-100 text-emerald-600">
        <form className="space-y-3" onSubmit={changePassword}>
          <Field label="Kata sandi lama"><input type="password" autoComplete="current-password" className={inputCls} required value={pw.current_password} onChange={e => setPw(p => ({ ...p, current_password: e.target.value }))} /></Field>
          <Field label="Kata sandi baru" hint="Minimal 8 karakter. Perangkat lain akan otomatis keluar.">
            <input type="password" autoComplete="new-password" minLength={8} className={inputCls} required value={pw.new_password} onChange={e => setPw(p => ({ ...p, new_password: e.target.value }))} />
          </Field>
          <button type="submit" disabled={pwBusy} className={`${btn} bg-slate-900 text-white`}>{pwBusy && <FontAwesomeIcon icon={faCircleNotch} spin />}Ganti kata sandi</button>
        </form>
      </Card>

      <Card icon={faDatabase} title="Data" tone="bg-sky-100 text-sky-600">
        <p className="text-sm text-slate-600 mb-3">Unduh semua transaksi sebagai CSV untuk cadangan atau diolah di Excel.</p>
        <button type="button" onClick={onExportAll} className={`${btn} bg-sky-600 text-white`}>Unduh semua transaksi</button>
      </Card>

      <Card icon={faServer} title="Status server" tone="bg-slate-100 text-slate-600">
        <p className="text-sm text-slate-700 flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${server === 'online' ? 'bg-emerald-500' : server === 'offline' ? 'bg-rose-500' : 'bg-amber-400 animate-pulse'}`} aria-hidden />
          {server === 'online' ? 'Server aktif' : server === 'offline' ? 'Server sedang offline' : 'Memeriksa...'}
        </p>
        <p className="text-[11px] text-slate-500 mt-1 break-all">{API_URL}</p>
        <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5"><FontAwesomeIcon icon={faMobileScreen} /> Pasang FinTrack di layar utama HP untuk pengalaman seperti aplikasi.</p>
      </Card>

      <button type="button" onClick={onLogout} className="md:hidden w-full py-3 rounded-2xl bg-white border border-slate-200 text-sm font-bold text-slate-700 flex items-center justify-center gap-2">
        <FontAwesomeIcon icon={faRightFromBracket} /> Keluar
      </button>

      <section className="rounded-3xl border-2 border-rose-100 bg-rose-50/50 p-4 sm:p-5">
        <h2 className="text-sm font-extrabold text-rose-700 flex items-center gap-2"><FontAwesomeIcon icon={faTriangleExclamation} /> Hapus akun</h2>
        <p className="text-sm text-rose-800/80 mt-1 mb-3">Semua transaksi, dompet, anggaran, dan target akan dihapus permanen.</p>
        <button type="button" onClick={() => setDel({ open: true, password: '', busy: false })} className={`${btn} bg-rose-600 text-white`}>Hapus akun saya</button>
      </section>

      <ConfirmModal show={del.open} title="Hapus akun permanen?" message="Tindakan ini tidak bisa dibatalkan. Masukkan kata sandi untuk melanjutkan."
        confirmLabel="Hapus permanen" busy={del.busy} onCancel={() => setDel({ open: false, password: '', busy: false })} onConfirm={deleteAccount}>
        <input type="password" autoComplete="current-password" className={`${inputCls} mb-4`} placeholder="Kata sandi" value={del.password} onChange={e => setDel(d => ({ ...d, password: e.target.value }))} />
      </ConfirmModal>
    </div>
  );
}
