import { useState } from 'react';
import { loginWithPassword } from '../lib/authClient';
import GoogleSignInButton from './GoogleSignInButton';
import { ArrowRightIcon } from './icons';

const HAS_GOOGLE = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export default function TeacherLoginForm({ onSuccess, onError }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password || loading) return;
    setLoading(true);
    try {
      const data = await loginWithPassword({
        email: email.trim(),
        password,
      });
      onSuccess?.(data.user);
    } catch (err) {
      onError?.(err?.status === 401 ? 'Email atau kata sandi salah.' : err?.status === 403
        ? 'Akun ini tidak memiliki akses pengajar.' : 'Belum bisa masuk. Coba lagi sebentar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 text-left">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-[12px] font-semibold text-[#526075] mb-1.5">
            Akun Kavio (@kavio.id)
          </label>
          <input
            type="text"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@kavio.id"
            autoComplete="username"
            className="bb-input h-11 px-3.5 text-[14px]"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#526075] mb-1.5">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
            autoComplete="current-password"
            className="bb-input h-11 px-3.5 text-[14px]"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !email.trim() || !password}
          className="bb-btn-primary w-full h-11 text-[13.5px]"
        >
          <span>{loading ? 'Memeriksa...' : 'Masuk'}</span>
          <ArrowRightIcon size={15} />
        </button>
      </form>

      {HAS_GOOGLE && (
        <>
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-black/10" />
            <span className="text-[11px] font-semibold text-[#94A3B8] uppercase">atau</span>
            <span className="h-px flex-1 bg-black/10" />
          </div>
          <GoogleSignInButton onSuccess={onSuccess} onError={onError} />
        </>
      )}
    </div>
  );
}
