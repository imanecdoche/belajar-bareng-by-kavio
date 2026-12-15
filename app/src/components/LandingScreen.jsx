import { useState, useEffect } from 'react';
import {
  MonitorIcon,
  SmartphoneIcon,
  ArrowRightIcon,
  MicIcon,
  DownloadIcon,
  XIcon,
} from './icons';
import RoomSettingsForm from './RoomSettingsForm';
import PinSixInput from './PinSixInput';
import TeacherLoginForm from './TeacherLoginForm';
import ProUpgradeModal from './ProUpgradeModal';

const DEFAULT_PRECLASS_SETTINGS = {
  pinEnabled: false,
  pin: '',
  requireApproval: false,
  maxParticipants: 0,
  chatDisabled: false,
  allowBoardDownload: true,
  locked: false,
};

export default function LandingScreen({
  mode = 'portal',
  initialRoomCode = '',
  onNavigate,
  onStartServer,
  onJoinClient,
  authUser = null,
  onAuthChange,
  onLogout,
  errorMessage = '',
  roomNotFoundModal = null,
  onDismissRoomNotFound,
  roomAccessModal = null,
  onDismissRoomAccessModal,
  pinPrompt = null,
  onSubmitPin,
  onCancelPin,
  waitingApproval = null,
  onCancelWaiting,
  micPermissionGranted = false,
  onRequestMicPermission,
  connecting = false,
}) {
  const [name, setName] = useState(mode === 'server' ? 'Kak Fatih' : '');
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showCreateSettings, setShowCreateSettings] = useState(false);
  const [createSettings, setCreateSettings] = useState(DEFAULT_PRECLASS_SETTINGS);
  const [createAllMuted, setCreateAllMuted] = useState(false);
  const [proModalFeature, setProModalFeature] = useState('');
  const [pinDraft, setPinDraft] = useState('');

  useEffect(() => {
    if (pinPrompt) {
      setPinDraft('');
    }
  }, [pinPrompt?.roomCode, pinPrompt?.attempt]);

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
    setName(mode === 'server' ? (authUser?.name || 'Kak Fatih') : '');
    setRoomCode(initialRoomCode || '');
  }, [mode, initialRoomCode, authUser?.name]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (connecting) return;
    if (mode === 'server') {
      setShowCreateSettings(true);
    } else if (mode === 'client') {
      if (!roomCode.trim()) return;
      onJoinClient({
        name: name.trim() || 'Siswa KAVIO',
        roomCode: roomCode.trim().toUpperCase(),
      });
    }
  };

  const handleConfirmCreateClass = () => {
    if (connecting) return;
    if (createSettings.pinEnabled && String(createSettings.pin || '').length !== 6) {
      return;
    }
    setShowCreateSettings(false);
    onStartServer({
      name: name.trim() || 'Kak Fatih',
      roomCode: roomCode.trim().toUpperCase(),
      settings: createSettings,
      allStudentsMuted: createAllMuted,
    });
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
              onClick={() => onNavigate?.('/kelas/server')}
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
              onClick={() => onNavigate?.('/kelas/client')}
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

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => onNavigate?.('/')}
                className="text-[12.5px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer"
              >
                ← Kembali ke Beranda
              </button>
            </div>
          </div>
        ) : mode === 'server' && !authUser ? (
          <div className="space-y-4">
            {errorMessage && (
              <div className="rounded-xl px-4 py-3 text-[12.5px] font-medium bg-red-500/10 border border-red-500/25 text-[var(--bb-danger)]">
                {errorMessage}
              </div>
            )}
            <div className="bg-white rounded-3xl p-5 shadow-[0_10px_30px_rgba(18,24,36,0.06)] space-y-4 text-center">
              <div className="space-y-1">
                <h2 className="text-[16px] font-bold text-[#121824]">Masuk Akun Pengajar</h2>
                <p className="text-[12.5px] text-[#64748B]">
                  Masuk dengan akun <span className="font-mono font-semibold text-[#121824]">@kavio.id</span> untuk memvalidasi paket &amp; membuka kelas
                </p>
              </div>
              <TeacherLoginForm
                onSuccess={onAuthChange}
                onError={(msg) => onAuthChange?.(null, msg)}
              />
            </div>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => onNavigate?.('/')}
                className="text-[12.5px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer"
              >
                ← Kembali ke Beranda
              </button>
            </div>
          </div>
        ) : (
          <>
            {mode === 'server' && authUser && (
              <div className="bg-white rounded-2xl p-3 shadow-[0_4px_16px_rgba(18,24,36,0.05)] flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {authUser.picture ? (
                    <img
                      src={authUser.picture}
                      alt={authUser.name}
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#EEF4FF] text-[#0052FF] flex items-center justify-center font-bold text-[13px] shrink-0">
                      {(authUser.name || authUser.email)[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[12.5px] font-bold text-[#121824] truncate">
                        {authUser.name}
                      </p>
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0 ${
                          authUser.plan === 'pro'
                            ? 'bg-[#EEF4FF] text-[#0052FF]'
                            : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {authUser.plan === 'pro' ? 'PRO' : 'FREE'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] truncate">{authUser.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {authUser.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => onNavigate?.('/admin')}
                      className="h-7 px-2 rounded-lg bg-[#EEF4FF] text-[#0052FF] text-[11px] font-bold cursor-pointer"
                    >
                      Admin
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="h-7 px-2 rounded-lg bg-[#F3F5F8] text-[#526075] hover:text-[#121824] text-[11px] font-semibold cursor-pointer"
                  >
                    Keluar
                  </button>
                </div>
              </div>
            )}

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

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas')}
                className="text-[12.5px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer"
              >
                ← Kembali ke Portal Kelas
              </button>
            </div>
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

      {/* Pre-Class Room Settings Dialog (Server) */}
      {showCreateSettings && (
        <div
          onClick={() => setShowCreateSettings(false)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-[420px] max-h-[90vh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(18,24,36,0.22)]"
          >
            <div className="px-5 pt-5 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-bold text-[#121824]">Pengaturan Kelas</h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Atur akses & kontrol kelas sebelum dimulai
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateSettings(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-[#526075] hover:bg-[#F3F5F8] cursor-pointer transition"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="px-5 py-2 overflow-y-auto flex-1">
              <RoomSettingsForm
                settings={createSettings}
                allStudentsMuted={createAllMuted}
                userPlan={authUser?.plan || 'free'}
                onRequirePro={(feat) => setProModalFeature(feat)}
                onChangeSettings={setCreateSettings}
                onChangeAllStudentsMuted={setCreateAllMuted}
              />
            </div>

            <div className="px-5 py-4 flex items-center justify-end gap-2 bg-[#F7F9FC]">
              <button
                type="button"
                onClick={() => setShowCreateSettings(false)}
                className="h-10 px-4 rounded-xl bg-white text-[13px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  connecting ||
                  (createSettings.pinEnabled && String(createSettings.pin || '').length !== 6)
                }
                onClick={handleConfirmCreateClass}
                className="bb-btn-primary h-10 px-5 text-[13px] whitespace-nowrap disabled:opacity-45"
              >
                <span>{connecting ? 'Membuka...' : 'Mulai Kelas'}</span>
                <ArrowRightIcon size={15} className="shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6-Digit PIN Prompt Dialog (Student) */}
      {pinPrompt && (
        <div className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-[380px] p-6 space-y-5 shadow-[0_20px_60px_rgba(18,24,36,0.22)]">
            <div className="space-y-1">
              <h2 className="text-[17px] font-bold text-[#121824]">Masukkan PIN Kelas</h2>
              <p className="text-[12.5px] text-[#64748B]">
                Kelas <span className="font-mono font-bold text-[#121824]">{pinPrompt.roomCode}</span> bersifat private. Masukkan 6 digit PIN dari guru.
              </p>
            </div>

            <div className="space-y-2.5">
              <PinSixInput
                value={pinDraft}
                onChange={setPinDraft}
                autoFocus
                onComplete={(code6) => onSubmitPin?.(code6)}
              />
              {pinPrompt.error && (
                <p className="text-[12px] font-medium text-[#EF4444] text-center">
                  {pinPrompt.error}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onCancelPin}
                className="h-10 px-4 rounded-xl bg-[#F3F5F8] text-[13px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={pinDraft.length !== 6}
                onClick={() => onSubmitPin?.(pinDraft)}
                className="bb-btn-primary h-10 px-5 text-[13px] disabled:opacity-45"
              >
                Masuk
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Waiting Room Dialog (Student) */}
      {waitingApproval && (
        <div className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-[360px] p-6 space-y-5 text-center shadow-[0_20px_60px_rgba(18,24,36,0.22)]">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] mx-auto flex items-center justify-center">
              <span className="w-3.5 h-3.5 rounded-full bg-[#0052FF] animate-ping" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-[17px] font-bold text-[#121824]">
                Menunggu Persetujuan Guru
              </h2>
              <p className="text-[13px] text-[#64748B] leading-relaxed">
                Permintaan masuk ke kelas{' '}
                <span className="font-mono font-bold text-[#121824]">
                  {waitingApproval.roomCode}
                </span>{' '}
                sudah dikirim. Tunggu sebentar ya...
              </p>
            </div>
            <button
              type="button"
              onClick={onCancelWaiting}
              className="w-full h-10 rounded-xl bg-[#F3F5F8] text-[13px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer transition"
            >
              Batalkan
            </button>
          </div>
        </div>
      )}

      {/* Room Access Modal (Full / Locked / Rejected) */}
      {roomAccessModal && (
        <div className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-[360px] p-6 space-y-4 shadow-[0_20px_60px_rgba(18,24,36,0.22)]">
            <div className="space-y-1.5">
              <h2 className="text-[17px] font-bold text-[#121824]">
                {roomAccessModal.title}
              </h2>
              <p className="text-[13px] text-[#64748B] leading-relaxed">
                {roomAccessModal.message}
              </p>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onDismissRoomAccessModal}
                className="bb-btn-primary h-10 px-4 text-[13px] whitespace-nowrap"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pro Feature Notice Modal */}
      <ProUpgradeModal
        featureName={proModalFeature}
        onClose={() => setProModalFeature('')}
      />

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
