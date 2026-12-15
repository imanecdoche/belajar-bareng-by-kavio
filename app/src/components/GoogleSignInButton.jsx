import { useEffect, useRef, useState } from 'react';
import { loginWithGoogleCredential, loginDevAccount } from '../lib/authClient';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function GoogleSignInButton({ onSuccess, onError }) {
  const btnContainerRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [devEmail, setDevEmail] = useState('');
  const [devName, setDevName] = useState('');
  const [showDevForm, setShowDevForm] = useState(!GOOGLE_CLIENT_ID);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || typeof window === 'undefined') return;
    let cancelled = false;

    const initGsi = () => {
      if (cancelled || !window.google?.accounts?.id || !btnContainerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          setLoading(true);
          try {
            const data = await loginWithGoogleCredential(response.credential);
            onSuccess?.(data.user);
          } catch (err) {
            onError?.(err?.message || 'Gagal masuk dengan Google.');
          } finally {
            setLoading(false);
          }
        },
      });
      btnContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(btnContainerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'signin_with',
        locale: 'id',
        width: 320,
      });
    };

    if (window.google?.accounts?.id) {
      initGsi();
    } else {
      const existingScript = document.querySelector('script[data-bb-gsi="1"]');
      if (existingScript) {
        existingScript.addEventListener('load', initGsi);
      } else {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.dataset.bbGsi = '1';
        script.onload = initGsi;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [onSuccess, onError]);

  const handleDevSubmit = async (e) => {
    e.preventDefault();
    if (!devEmail.trim() || loading) return;
    setLoading(true);
    try {
      const data = await loginDevAccount({
        email: devEmail.trim(),
        name: devName.trim(),
      });
      onSuccess?.(data.user);
    } catch (err) {
      onError?.(err?.message || 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {GOOGLE_CLIENT_ID ? (
        <div className="flex flex-col items-center gap-2">
          <div ref={btnContainerRef} className="min-h-[44px] flex items-center justify-center" />
          {loading && (
            <p className="text-[12px] font-medium text-[#64748B]">Memverifikasi akun Google...</p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-4 shadow-[0_6px_24px_rgba(18,24,36,0.06)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-[#121824]">
              Login Pengajar (Mode Lokal)
            </span>
            <button
              type="button"
              onClick={() => setShowDevForm((v) => !v)}
              className="text-[11px] font-semibold text-[#0052FF] cursor-pointer"
            >
              {showDevForm ? 'Sembunyikan' : 'Buka'}
            </button>
          </div>
          {showDevForm && (
            <form onSubmit={handleDevSubmit} className="space-y-2.5">
              <input
                type="email"
                required
                value={devEmail}
                onChange={(e) => setDevEmail(e.target.value)}
                placeholder="Email pengajar (contoh: guru@kavio.id)"
                className="bb-input h-10 px-3 text-[13px]"
              />
              <input
                type="text"
                value={devName}
                onChange={(e) => setDevName(e.target.value)}
                placeholder="Nama tampilan (opsional)"
                className="bb-input h-10 px-3 text-[13px]"
              />
              <button
                type="submit"
                disabled={loading || !devEmail.trim()}
                className="bb-btn-primary w-full h-10 text-[13px]"
              >
                {loading ? 'Memproses...' : 'Masuk Sebagai Pengajar'}
              </button>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                Untuk tombol <strong>Sign in with Google</strong> resmi, tambahkan{' '}
                <code className="font-mono text-[#121824]">VITE_GOOGLE_CLIENT_ID</code> di Vercel &amp;{' '}
                <code className="font-mono text-[#121824]">GOOGLE_CLIENT_ID</code> di server.
              </p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
