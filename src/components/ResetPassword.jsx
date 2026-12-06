import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { faLock, faEyeSlash, faEye } from '@fortawesome/free-solid-svg-icons';
import Input from './ui/Input';
import Button from './ui/Button';
import Alert from './ui/Alert';
import AuthLayout from './ui/AuthLayout';
import { api } from '../lib/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState({ error: '', success: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ error: '', success: '' });

    if (password.length < 8) {
      setStatus({ error: 'Kata sandi minimal 8 karakter', success: '' });
      return;
    }

    setLoading(true);
    try {
      await api('/reset-password', { method: 'POST', body: { token, new_password: password }, auth: false });

      setStatus({ error: '', success: 'Password berhasil diperbarui!' });
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setStatus({ error: err.message, success: '' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout 
      title="Atur Sandi Baru" 
      subtitle="Masukkan kata sandi baru untuk akun FinTrack Anda"
    >
      <Alert type="error" message={status.error} />
      <Alert type="success" message={status.success} />

      <form onSubmit={handleSubmit} className="mt-2">
        <Input 
          label="Kata Sandi Baru" 
          type={showPassword ? "text" : "password"} 
          placeholder="Minimal 8 karakter" 
          value={password} 
          onChange={e => setPassword(e.target.value)} 
          icon={faLock}
          rightIcon={showPassword ? faEyeSlash : faEye}
          rightIconLabel={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          onRightIconClick={() => setShowPassword(!showPassword)}
          required
        />

        <div className="pt-2">
          <Button variant="primary" size="lg" isLoading={loading}>
            {loading ? 'Menyimpan...' : 'Simpan Sandi Baru'}
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}