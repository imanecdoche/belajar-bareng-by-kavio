import { useState, useEffect } from 'react';
import {
  MonitorIcon,
  SmartphoneIcon,
  ArrowRightIcon,
  MicIcon,
  DownloadIcon,
} from './icons';

export default function LandingScreen({
  mode = 'portal',
  initialRoomCode = '',
  onNavigate,
  onStartServer,
  onJoinClient,
  errorMessage = '',
  roomNotFoundModal = null,
  onDismissRoomNotFound,
  micPermissionGranted = false,
  onRequestMicPermission,
  connecting = false,
}) {
  const [name, setName] = useState(mode === 'server' ? 'Kak Fatih' : '');
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const isStandalone =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(display-mode: standalone)').matches ||
        window.navigator.standalone === true);
    if (isStandalone) return;

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleInstalled = () => setInstallPrompt(null);

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    setName(mode === 'server' ? 'Kak Fatih' : '');
    setRoomCode(initialRoomCode || '');
  }, [mode, initialRoomCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (connecting) return;
    if (mode === 'server') {
      onStartServer({
        name: name.trim() || 'Kak Fatih',
        roomCode: roomCode.trim().toUpperCase(),
      });
    } else if (mode === 'client') {
      if (!roomCode.trim()) return;
      onJoinClient({
        name: name.trim() || 'Siswa KAVIO',
        roomCode: roomCode.trim().toUpperCase(),
      });
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 sm:p-8 bg-[var(--bb-bg-app)]">
      <div className="w-full max-w-[400px] space-y-6">
        {/* Official Brand Lockup */}
        <div className="flex flex-col items-center text-center space-y-3">
          <img
            src="/logo-full.svg"
            alt="Belajar Bareng by Kavio Academy"
            className="h-28 sm:h-32 w-auto object-contain select-none"
          />
          {mode !== 'portal' && (
            <p className="text-[11.5px] font-semibold tracking-[0.08em] uppercase text-[var(--bb-text-secondary)]">
              {mode === 'server' ? 'Server — Pengajar' : 'Client — Siswa'}
            </p>
          )}
        </div>

        {mode === 'portal' ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onNavigate?.('/bbserver')}
              className="w-full p-4 rounded-2xl bg-white hover:border-[var(--bb-primary)] border border-[var(--bb-border)] transition flex items-center justify-between gap-3 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--bb-bg-app)] border border-[var(--bb-border)] text-[var(--bb-text-primary)] flex items-center justify-center shrink-0">
                  <MonitorIcon size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-[14.5px] font-bold leading-tight text-[var(--bb-text-primary)]">
                    Belajar Bareng Server
                  </p>
                  <p className="text-[12px] text-[var(--bb-text-secondary)] mt-0.5 truncate">
                    Papan kontrol untuk Guru / Pengajar
                  </p>
                </div>
              </div>
              <ArrowRightIcon
                size={16}
                className="text-[var(--bb-text-muted)] group-hover:text-[var(--bb-primary)] transition shrink-0"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.('/bbclient')}
              className="w-full p-4 rounded-2xl bg-white hover:border-[var(--bb-primary)] border border-[var(--bb-border)] transition flex items-center justify-between gap-3 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--bb-bg-app)] border border-[var(--bb-border)] text-[var(--bb-text-primary)] flex items-center justify-center shrink-0">
                  <SmartphoneIcon size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-[14.5px] font-bold leading-tight text-[var(--bb-text-primary)]">
                    Belajar Bareng Client
                  </p>
                  <p className="text-[12px] text-[var(--bb-text-secondary)] mt-0.5 truncate">
                    Layar mirror & audio untuk Siswa
                  </p>
                </div>
              </div>
              <ArrowRightIcon
                size={16}
                className="text-[var(--bb-text-muted)] group-hover:text-[var(--bb-primary)] transition shrink-0"
              />
            </button>
          </div>
        ) : (
          <>
            {errorMessage && (
              <div className="rounded-xl px-4 py-3 text-[12.5px] font-medium bg-red-500/10 border border-red-500/25 text-[var(--bb-danger)]">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5">
                  {mode === 'server' ? 'Nama Pengajar' : 'Nama Siswa'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={mode === 'server' ? 'Kak Fatih' : 'Contoh: Alesha'}
                  className="bb-input h-11 px-3.5 text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5">
                  {mode === 'server' ? 'Kode Kelas (Kosongkan untuk Otomatis)' : 'Kode Kelas dari Guru'}
                </label>
                <input
                  type="text"
                  required={mode === 'client'}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: KAV-7X2"
                  className="bb-input h-11 px-3.5 font-mono text-[15px] font-semibold tracking-wider uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={connecting || (mode === 'client' && !roomCode.trim())}
                className="bb-btn-primary w-full h-12 text-[14px] whitespace-nowrap"
              >
                <span>
                  {connecting
                    ? 'Menghubungkan...'
                    : mode === 'server'
                    ? 'Buka Kelas'
                    : 'Masuk Kelas'}
                </span>
                <ArrowRightIcon size={16} className="shrink-0" />
              </button>

              {mode === 'client' && (
                <div className="flex justify-center pt-1">
                  {micPermissionGranted ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--bb-live)] whitespace-nowrap">
                      <MicIcon size={15} active />
                      <span>Microphone Aktif</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestMicPermission?.()}
                      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--bb-primary)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <MicIcon size={15} />
                      <span>Izinkan Akses Microphone</span>
                    </button>
                  )}
                </div>
              )}
            </form>
          </>
        )}

        {installPrompt && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={handleInstallApp}
              className="bb-btn-secondary h-9 px-3.5 text-[12.5px] font-semibold inline-flex items-center gap-1.5"
            >
              <DownloadIcon size={15} />
              <span>Install Aplikasi</span>
            </button>
          </div>
        )}
      </div>

      {/* Room Not Found Dialog */}
      {roomNotFoundModal && (
        <div className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white border border-[var(--bb-border)] rounded-2xl w-full max-w-[360px] p-6 space-y-4 shadow-xl">
            <div className="space-y-1.5">
              <h2 className="text-[17px] font-bold text-[var(--bb-text-primary)]">
                Yah, Ruang Kelas nya ga ketemu, nih...
              </h2>
              <p className="text-[13px] text-[var(--bb-text-secondary)] leading-relaxed">
                Pastikan kode kelas{' '}
                <span className="font-mono font-semibold text-[var(--bb-text-primary)]">
                  {roomNotFoundModal.roomCode || '-'}
                </span>{' '}
                sudah benar dan kelas sudah dibuka oleh pengajar.
              </p>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onDismissRoomNotFound}
                className="bb-btn-primary h-10 px-4 text-[13px] whitespace-nowrap"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
