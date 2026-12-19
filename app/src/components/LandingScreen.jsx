import { useState, useEffect, useRef } from 'react';
import {
  MonitorIcon,
  SmartphoneIcon,
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  CheckIcon,
  HomeIcon,
  CalendarIcon,
  RefreshIcon,
  UploadIcon,
  MicIcon,
  DownloadIcon,
  XIcon,
} from './icons';
import RoomSettingsForm from './RoomSettingsForm';
import PinSixInput from './PinSixInput';
import TeacherLoginForm from './TeacherLoginForm';
import ProUpgradeModal from './ProUpgradeModal';
import { parseBoardTemplateFile } from '../lib/boardExport';
import { createScheduledClass } from '../lib/scheduleClient';

function getTodayDateString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function generateThreeCharCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 3; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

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
  const [roomCode, setRoomCode] = useState(() =>
    initialRoomCode || (mode === 'server' ? generateThreeCharCode() : '')
  );
  const [className, setClassName] = useState('');
  const [classMaterial, setClassMaterial] = useState('');
  const [scheduleMode, setScheduleMode] = useState('now'); // 'now' | 'later'
  const [scheduleDate, setScheduleDate] = useState(() => getTodayDateString());
  const [scheduleHour, setScheduleHour] = useState('07');
  const [scheduleMinute, setScheduleMinute] = useState('00');
  const [scheduleAmPm, setScheduleAmPm] = useState('PM');
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState('');
  const [templateSnapshot, setTemplateSnapshot] = useState(null);
  const [templateFileName, setTemplateFileName] = useState('');
  const [templateError, setTemplateError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [serverStep, setServerStep] = useState(1);
  const [stepAnimClass, setStepAnimClass] = useState('opacity-100 translate-x-0');
  const templateInputRef = useRef(null);
  const stepTimerRef = useRef(null);
  const [installPrompt, setInstallPrompt] = useState(null);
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
    setRoomCode(initialRoomCode || (mode === 'server' ? generateThreeCharCode() : ''));
    setServerStep(1);
    setStepAnimClass('opacity-100 translate-x-0');
  }, [mode, initialRoomCode, authUser?.name]);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    };
  }, []);

  const goToServerStep = (nextStep) => {
    if (nextStep === serverStep || nextStep < 1 || nextStep > 3) return;
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    const forward = nextStep > serverStep;
    setStepAnimClass(forward ? 'opacity-0 -translate-x-5' : 'opacity-0 translate-x-5');
    stepTimerRef.current = setTimeout(() => {
      setServerStep(nextStep);
      setStepAnimClass(forward ? 'opacity-0 translate-x-5' : 'opacity-0 -translate-x-5');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setStepAnimClass('opacity-100 translate-x-0');
        });
      });
    }, 160);
  };

  const handleCopyRoomCode = async () => {
    const code = roomCode.trim().toUpperCase();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleImportTemplateFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setTemplateError('');
    try {
      const parsed = await parseBoardTemplateFile(file);
      setTemplateSnapshot(parsed);
      setTemplateFileName(file.name);
    } catch {
      setTemplateError('Template belum bisa dibuka. Pilih file .kavio yang valid.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (connecting || scheduling) return;
    if (mode === 'server') {
      if (serverStep < 3) {
        goToServerStep(serverStep + 1);
        return;
      }
      if (createSettings.pinEnabled && String(createSettings.pin || '').length !== 6) {
        goToServerStep(2);
        return;
      }
      const finalCode = roomCode.trim().toUpperCase() || generateThreeCharCode();
      if (scheduleMode === 'later') {
        setScheduleError('');
        let h24 = Number(scheduleHour) % 12;
        if (scheduleAmPm === 'PM') h24 += 12;
        const [yr, mo, dy] = String(scheduleDate || '').split('-').map(Number);
        const targetDate = new Date(yr, (mo || 1) - 1, dy || 1, h24, Number(scheduleMinute) || 0, 0, 0);
        if (Number.isNaN(targetDate.getTime()) || targetDate.getTime() < Date.now()) {
          setScheduleError('Pilih tanggal dan jam yang belum lewat.');
          return;
        }
        setScheduling(true);
        try {
          await createScheduledClass({
            teacherName: name.trim() || 'Kak Fatih',
            roomCode: finalCode,
            className: className.trim() || 'Kelas Belajar Bareng',
            material: classMaterial.trim(),
            scheduledAt: targetDate.getTime(),
            settings: createSettings,
            allStudentsMuted: createAllMuted,
            templateSnapshot,
          });
          onNavigate?.('/jadwal');
        } catch {
          setScheduleError('Jadwal belum tersimpan. Periksa isian dan coba lagi.');
        } finally {
          setScheduling(false);
        }
        return;
      }
      onStartServer({
        name: name.trim() || 'Kak Fatih',
        roomCode: finalCode,
        className: className.trim(),
        templateSnapshot,
        settings: createSettings,
        allStudentsMuted: createAllMuted,
      });
    } else if (mode === 'client') {
      if (!roomCode.trim()) return;
      onJoinClient({
        name: name.trim() || 'Siswa KAVIO',
        roomCode: roomCode.trim().toUpperCase(),
      });
    }
  };

  const isServerWizard = mode === 'server' && Boolean(authUser);

  return (
    <div
      className={`min-h-screen w-full flex flex-col bg-[var(--bb-bg-app)] ${
        isServerWizard ? 'px-5 py-5 sm:px-8 sm:py-7' : 'items-center justify-center p-6 sm:p-8'
      }`}
    >
      {isServerWizard && (
        <header className="w-full max-w-[960px] mx-auto flex items-center justify-between gap-3 pb-6 sm:pb-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logomark.svg"
              alt="Belajar Bareng"
              className="w-8 h-8 object-contain shrink-0 select-none"
            />
            <span className="text-[14px] sm:text-[15px] font-extrabold tracking-[0.04em] text-[#121824] whitespace-nowrap">
              BELAJAR BARENG
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {authUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate?.('/admin')}
                className="h-8 px-2.5 rounded-lg bg-[#EEF4FF] text-[#0052FF] text-[11.5px] font-bold cursor-pointer"
              >
                Admin
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="h-8 px-2.5 rounded-lg bg-white text-[#526075] hover:text-[#121824] text-[11.5px] font-semibold cursor-pointer"
            >
              Keluar
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/jadwal')}
              title="Kelas Terjadwal"
              aria-label="Kelas Terjadwal"
              className="w-8 h-8 rounded-lg bg-white text-[#121824] hover:bg-[#E2E8F0] inline-flex items-center justify-center cursor-pointer transition"
            >
              <CalendarIcon size={16} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas')}
              title="Kembali ke Portal Kelas"
              aria-label="Kembali ke Portal Kelas"
              className="w-8 h-8 rounded-lg bg-white text-[#121824] hover:bg-[#E2E8F0] inline-flex items-center justify-center cursor-pointer transition"
            >
              <HomeIcon size={16} />
            </button>
          </div>
        </header>
      )}

      <div
        className={`w-full ${
          isServerWizard ? 'max-w-[440px] mx-auto' : 'max-w-[400px] space-y-6'
        }`}
      >
        {/* Official Brand Lockup (hidden in server wizard because logo moves to top-left) */}
        {!isServerWizard && (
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
        )}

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
        ) : isServerWizard ? (
          <div className="flex flex-col text-left h-[calc(100dvh-120px)] min-h-[420px] max-h-[600px]">
            <div className="flex items-baseline justify-between gap-2 shrink-0 mb-5">
              <h1 className="text-[22px] sm:text-[24px] font-extrabold tracking-[-0.02em] text-[#121824]">
                Buat Kelas
              </h1>
              <span className="text-[12px] font-mono font-semibold text-[#64748B]">
                {serverStep}/3
              </span>
            </div>

            {errorMessage && (
              <div className="rounded-xl px-4 py-3 text-[12.5px] font-medium bg-red-500/10 border border-red-500/25 text-[var(--bb-danger)] mb-3 shrink-0">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden transition-all duration-150 ease-out ${stepAnimClass}`}>
                {serverStep === 1 && (
                  <div className="space-y-4 text-left">
                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5 text-left">
                        Nama Pengajar
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Kak Fatih"
                        className="bb-input h-11 px-3.5 text-[14px] text-left"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5 text-left">
                        Kode Kelas
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={roomCode}
                          maxLength={12}
                          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                          placeholder="X7K"
                          className="bb-input h-11 px-3.5 font-mono text-[15px] font-bold tracking-wider uppercase text-left flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() => setRoomCode(generateThreeCharCode())}
                          title="Generate Kode Acak"
                          aria-label="Generate Kode Acak"
                          className="w-11 h-11 rounded-xl bg-white border border-[var(--bb-border)] text-[#526075] hover:text-[#121824] inline-flex items-center justify-center shrink-0 cursor-pointer transition"
                        >
                          <RefreshIcon size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyRoomCode}
                          title="Salin Kode Kelas"
                          aria-label="Salin Kode Kelas"
                          className="w-11 h-11 rounded-xl bg-white border border-[var(--bb-border)] text-[#526075] hover:text-[#0052FF] inline-flex items-center justify-center shrink-0 cursor-pointer transition"
                        >
                          {copiedCode ? (
                            <CheckIcon size={16} className="text-[#059669]" />
                          ) : (
                            <CopyIcon size={16} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {serverStep === 2 && (
                  <div className="bg-white rounded-2xl p-4 border border-[var(--bb-border)] text-left">
                    <RoomSettingsForm
                      settings={createSettings}
                      allStudentsMuted={createAllMuted}
                      userPlan={authUser?.plan || 'free'}
                      onRequirePro={(feat) => setProModalFeature(feat)}
                      onChangeSettings={setCreateSettings}
                      onChangeAllStudentsMuted={setCreateAllMuted}
                    />
                  </div>
                )}

                {serverStep === 3 && (
                  <div className="space-y-4 text-left">
                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5 text-left">
                        Nama Kelas (Opsional)
                      </label>
                      <input
                        type="text"
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        placeholder="Contoh: Grammar A1 — Nominal Sentence"
                        className="bb-input h-11 px-3.5 text-[14px] text-left"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5 text-left">
                        Template Kelas (.kavio)
                      </label>
                      <input
                        ref={templateInputRef}
                        type="file"
                        accept=".json,.kavio.json"
                        onChange={handleImportTemplateFile}
                        className="hidden"
                      />
                      {templateFileName ? (
                        <div className="h-11 px-3.5 rounded-xl bg-white border border-[var(--bb-border)] flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-[#121824] truncate">
                            {templateFileName}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTemplateSnapshot(null);
                              setTemplateFileName('');
                            }}
                            aria-label="Hapus template"
                            className="w-7 h-7 rounded-lg text-[#64748B] hover:text-[#EF4444] inline-flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <XIcon size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => templateInputRef.current?.click()}
                          className="w-full h-11 px-3.5 rounded-xl bg-white border border-[var(--bb-border)] hover:border-[var(--bb-primary)] text-[13px] font-semibold text-[#121824] flex items-center gap-2.5 cursor-pointer transition text-left"
                        >
                          <UploadIcon size={15} className="text-[#0052FF] shrink-0" />
                          <span>Import Template (.kavio)</span>
                        </button>
                      )}
                      {templateError && (
                        <p className="text-[12px] text-[#EF4444] mt-1.5">{templateError}</p>
                      )}
                    </div>

                    <div className="pt-1 space-y-3">
                      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white border border-[var(--bb-border)]">
                        <button
                          type="button"
                          onClick={() => setScheduleMode('now')}
                          className={`h-9 rounded-lg text-[12px] font-bold cursor-pointer transition ${
                            scheduleMode === 'now'
                              ? 'bg-[#0052FF] text-white'
                              : 'text-[#526075]'
                          }`}
                        >
                          Mulai Sekarang
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduleMode('later')}
                          className={`h-9 rounded-lg text-[12px] font-bold cursor-pointer transition ${
                            scheduleMode === 'later'
                              ? 'bg-[#0052FF] text-white'
                              : 'text-[#526075]'
                          }`}
                        >
                          Jadwalkan Kelas
                        </button>
                      </div>

                      {scheduleMode === 'later' && (
                        <div className="space-y-3 text-left">
                          <div>
                            <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1 text-left">
                              Materi (Opsional)
                            </label>
                            <input
                              type="text"
                              value={classMaterial}
                              onChange={(e) => setClassMaterial(e.target.value)}
                              placeholder="Contoh: Helper BE & Nominal Sentence"
                              className="bb-input h-10 px-3.5 text-[13px] text-left"
                            />
                          </div>

                          <div>
                            <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1 text-left">
                              Tanggal
                            </label>
                            <input
                              type="date"
                              min={getTodayDateString()}
                              value={scheduleDate}
                              onChange={(e) => setScheduleDate(e.target.value)}
                              className="bb-input h-10 px-3.5 text-[13px] text-left"
                            />
                          </div>

                          <div>
                            <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1 text-left">
                              Jam (AM / PM)
                            </label>
                            <div className="flex items-center gap-2">
                              <select
                                value={scheduleHour}
                                onChange={(e) => setScheduleHour(e.target.value)}
                                className="bb-input h-10 px-2.5 text-[13px] font-mono font-semibold flex-1 min-w-0"
                              >
                                {['01','02','03','04','05','06','07','08','09','10','11','12'].map((h) => (
                                  <option key={h} value={h}>{h}</option>
                                ))}
                              </select>
                              <span className="font-mono font-bold text-[#526075]">:</span>
                              <select
                                value={scheduleMinute}
                                onChange={(e) => setScheduleMinute(e.target.value)}
                                className="bb-input h-10 px-2.5 text-[13px] font-mono font-semibold flex-1 min-w-0"
                              >
                                {['00','15','30','45'].map((m) => (
                                  <option key={m} value={m}>{m}</option>
                                ))}
                              </select>
                              <div className="flex rounded-xl bg-white border border-[var(--bb-border)] p-0.5 shrink-0">
                                {['AM', 'PM'].map((ap) => (
                                  <button
                                    key={ap}
                                    type="button"
                                    onClick={() => setScheduleAmPm(ap)}
                                    className={`h-8 px-2.5 rounded-lg text-[12px] font-bold cursor-pointer transition ${
                                      scheduleAmPm === ap
                                        ? 'bg-[#121824] text-white'
                                        : 'text-[#526075]'
                                    }`}
                                  >
                                    {ap}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {scheduleError && (
                            <p className="text-[12px] text-[#EF4444]">{scheduleError}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 shrink-0">
                <button
                  type="button"
                  disabled={serverStep === 1}
                  onClick={() => goToServerStep(serverStep - 1)}
                  title="Kembali"
                  aria-label="Kembali"
                  className="w-11 h-11 rounded-xl bg-white border border-[var(--bb-border)] text-[#121824] hover:bg-[#F1F5F9] inline-flex items-center justify-center cursor-pointer transition disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                >
                  <ChevronLeftIcon size={18} />
                </button>

                {serverStep < 3 ? (
                  <button
                    type="submit"
                    title="Lanjut"
                    aria-label="Lanjut"
                    className="w-11 h-11 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white inline-flex items-center justify-center cursor-pointer transition shrink-0"
                  >
                    <ChevronRightIcon size={18} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={connecting || scheduling}
                    className="bb-btn-primary h-11 px-6 text-[13.5px] font-bold whitespace-nowrap"
                  >
                    <span>
                      {scheduling
                        ? 'Menyimpan...'
                        : connecting
                        ? 'Menghubungkan...'
                        : scheduleMode === 'later'
                        ? 'JADWALKAN KELAS'
                        : 'BUKA KELAS'}
                    </span>
                    <ArrowRightIcon size={15} className="shrink-0" />
                  </button>
                )}
              </div>
            </form>
          </div>
        ) : (
          <>
            {errorMessage && (
              <div className="rounded-xl px-4 py-3 text-[12.5px] font-medium bg-red-500/10 border border-red-500/25 text-[var(--bb-danger)]">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5 text-left">
                  Nama Siswa
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Alesha"
                  className="bb-input h-11 px-3.5 text-[14px] text-left"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--bb-text-secondary)] mb-1.5 text-left">
                  Kode Kelas dari Guru
                </label>
                <input
                  type="text"
                  required
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: KAV-7X2"
                  className="bb-input h-11 px-3.5 font-mono text-[15px] font-semibold tracking-wider uppercase text-left"
                />
              </div>

              <button
                type="submit"
                disabled={connecting || !roomCode.trim()}
                className="bb-btn-primary w-full h-12 text-[14px] whitespace-nowrap"
              >
                <span>{connecting ? 'Menghubungkan...' : 'Masuk Kelas'}</span>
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
