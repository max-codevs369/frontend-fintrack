import React, { useState } from 'react';
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom';
import { faEnvelope, faLock, faEyeSlash, faEye } from '@fortawesome/free-solid-svg-icons';

import Input from './ui/Input';
import Button from './ui/Button';
import Alert from './ui/Alert';
import AuthLayout from './ui/AuthLayout';
import { api, setSession } from '../lib/api';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/login', { method: 'POST', body: form, auth: false });
      setSession(data.token, data.user);
      navigate(location.state?.from?.pathname ? `${location.state.from.pathname}${location.state.from.search || ''}` : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (localStorage.getItem('token')) return <Navigate to="/dashboard" replace />;

  return (
    <AuthLayout 
      title="Selamat Datang Kembali" 
      subtitle="Masuk ke akun FinTrack Anda untuk melanjutkan"
    >
      <Alert type="error" message={error} />
      
      <form onSubmit={handleSubmit} className="mt-2">
        <Input 
          label="Alamat Email" 
          type="email" 
          placeholder="nama@email.com" 
          value={form.email} 
          onChange={e => setForm({...form, email: e.target.value})} 
          icon={faEnvelope}
          required
        />
        
        <Input 
          label="Kata Sandi" 
          type={showPassword ? "text" : "password"} 
          placeholder="••••••••" 
          value={form.password} 
          onChange={e => setForm({...form, password: e.target.value})} 
          icon={faLock}
          rightIcon={showPassword ? faEyeSlash : faEye}
          rightIconLabel={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          onRightIconClick={() => setShowPassword(!showPassword)}
          required
        />
        
        <div className="flex items-center justify-end mb-6 -mt-2">
          <Link to="/forgot-password" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 transition-colors">
            Lupa kata sandi?
          </Link>
        </div>

        <div className="pt-2">
          <Button variant="primary" size="lg" isLoading={loading}>
            {loading ? 'Memverifikasi...' : 'Masuk ke Akun'}
          </Button>
        </div>
      </form>
      
      <p className="mt-8 text-center text-sm font-medium text-slate-500">
        Belum punya akun?{' '}
        <Link to="/register" className="text-emerald-700 hover:text-emerald-800 font-bold transition-all relative after:absolute after:-bottom-1 after:left-0 after:w-0 after:h-0.5 after:bg-emerald-500 hover:after:w-full after:transition-all after:duration-300">
          Daftar sekarang
        </Link>
      </p>
    </AuthLayout>
  );
}