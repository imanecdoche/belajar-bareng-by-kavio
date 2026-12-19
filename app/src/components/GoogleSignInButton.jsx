import { useEffect, useRef, useState } from 'react';
import { loginWithGoogleCredential } from '../lib/authClient';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function GoogleSignInButton({ onSuccess, onError }) {
  const btnContainerRef = useRef(null);
  const [loading, setLoading] = useState(false);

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
          } catch {
            onError?.('Belum bisa masuk dengan Google. Coba lagi sebentar.');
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

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={btnContainerRef} className="min-h-[44px] flex items-center justify-center" />
      {loading && (
        <p className="text-[12px] font-medium text-[#64748B]">Memverifikasi akun Google...</p>
      )}
    </div>
  );
}
