import { useEffect, useState } from 'react';
import {
  MonitorIcon,
  SmartphoneIcon,
  DownloadIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  MicIcon,
  TypeIcon,
  PenToolIcon,
  HighlighterIcon,
  ZoomInIcon,
  MousePointerIcon,
  HandIcon,
  PointerFingerIcon,
  CheckIcon,
  UsersIcon,
  RecordCircleIcon,
  PlusIcon,
} from './icons';

const PREVIEW_TABS = [
  { id: 'grammar', label: 'Bedah Kalimat' },
  { id: 'focus', label: 'Laser & Kaca Pembesar' },
  { id: 'blank', label: 'Latihan Soal' },
];

const GRAMMAR_PHRASES = [
  { text: 'My uncle', role: 'Subject' },
  { text: 'is', role: 'Helper (Be)' },
  { text: 'a doctor', role: 'Noun' },
  { text: 'since 2027', role: 'Adverb of Time' },
];

function BoardScene({ activeTab, compact = false }) {
  if (activeTab === 'grammar') {
    return (
      <div className="my-auto space-y-3 sm:space-y-4">
        <div
          className={`flex flex-wrap items-start ${
            compact ? 'gap-x-3 gap-y-2' : 'gap-x-5 gap-y-3'
          }`}
        >
          {GRAMMAR_PHRASES.map((item) => (
            <div key={item.text} className="inline-flex flex-col items-start">
              <span
                className={`font-bold tracking-[-0.02em] text-[#121824] leading-snug whitespace-nowrap ${
                  compact ? 'text-[13px]' : 'text-[18px] sm:text-[23px]'
                }`}
              >
                {item.text}
              </span>
              <div className="w-full mt-1 space-y-0.5">
                <div className="h-[2px] w-full bg-[#10B981]" />
                <span
                  className={`block font-semibold text-[#059669] whitespace-nowrap ${
                    compact ? 'text-[8.5px]' : 'text-[10px] sm:text-[11px]'
                  }`}
                >
                  {item.role}
                </span>
              </div>
            </div>
          ))}
        </div>
        <p
          className={`text-[#526075] font-medium ${
            compact ? 'text-[10px]' : 'text-[12.5px] sm:text-[13.5px]'
          }`}
        >
          Fungsi kata tampil otomatis tanpa menulis ulang materi.
        </p>
      </div>
    );
  }

  if (activeTab === 'focus') {
    return (
      <div className="my-auto relative flex items-center justify-between gap-3">
        <div className="space-y-2 relative">
          <p
            className={`font-bold text-[#121824] tracking-[-0.02em] ${
              compact ? 'text-[11.5px]' : 'text-[16px] sm:text-[20px]'
            }`}
          >
            Simple Present Tense
          </p>
          <div className="relative inline-block">
            <p
              className={`font-semibold text-[#526075] ${
                compact ? 'text-[10.5px]' : 'text-[14px] sm:text-[16px]'
              }`}
            >
              Subject +{' '}
              <span className="text-[#0052FF] font-bold">Verb 1 (s/es)</span> + Object
            </p>
            {/* Red laser trail */}
            <svg
              viewBox="0 0 120 28"
              className={`absolute -bottom-3 left-10 pointer-events-none ${
                compact ? 'w-16 h-4' : 'w-28 h-6'
              }`}
              fill="none"
            >
              <path
                d="M4 20 Q 42 4, 96 14"
                stroke="#DC2626"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.65"
              />
              <circle cx="96" cy="14" r="4" fill="#DC2626" />
            </svg>
          </div>
        </div>

        {/* Optical Magnifier Lens */}
        <div
          className={`rounded-full bg-[#EEF4FF] flex flex-col items-center justify-center text-center shrink-0 shadow-[0_12px_30px_rgba(18,24,36,0.14)] ${
            compact ? 'w-16 h-16 p-1.5' : 'w-24 h-24 sm:w-28 sm:h-28 p-3'
          }`}
        >
          <span
            className={`font-extrabold text-[#0052FF] leading-tight ${
              compact ? 'text-[9.5px]' : 'text-[13px] sm:text-[15px]'
            }`}
          >
            Verb 1 (s/es)
          </span>
          <span
            className={`text-[#526075] font-semibold mt-0.5 ${
              compact ? 'text-[7px]' : 'text-[9.5px]'
            }`}
          >
            Perbesar 2.2x
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="my-auto space-y-3 sm:space-y-4">
      <div
        className={`flex flex-wrap items-center gap-2 font-semibold text-[#121824] ${
          compact ? 'text-[12px]' : 'text-[16px] sm:text-[21px]'
        }`}
      >
        <span>She has lived in Jakarta</span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg bg-[#EEF4FF] text-[#0052FF] font-bold whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-[14px] sm:text-[17px]'
          }`}
        >
          <span>for 5 years</span>
          <CheckIcon size={compact ? 11 : 15} className="text-[#059669]" />
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg bg-[#121824] text-white font-semibold whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[11px]'
          }`}
        >
          <PointerFingerIcon size={compact ? 10 : 12} className="text-[#00D2FF]" />
          <span>Alesha menunjuk jawaban</span>
        </span>
      </div>
    </div>
  );
}

export default function DownloadPage({ onNavigate }) {
  const [activeTab, setActiveTab] = useState('grammar');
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

  const handleInstallDesktop = async () => {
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

  return (
    <div className="min-h-screen w-full bg-[#F4F7FA] text-[#121824] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate?.('/')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
          >
            <img
              src="/logomark.svg"
              alt="Belajar Bareng"
              className="w-9 h-9 object-contain shrink-0"
            />
            <span className="font-extrabold text-[18px] tracking-[-0.03em] whitespace-nowrap shrink-0 text-[#121824]">
              Belajar <span className="text-[#0052FF]">Bareng</span>
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-[13.5px] font-semibold text-[#526075]">
            <button
              type="button"
              onClick={() => onNavigate?.('/')}
              className="hover:text-[#121824] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/unduh')}
              className="text-[#0052FF] font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Unduh
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas')}
              className="hover:text-[#121824] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Portal Kelas
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas/client')}
              className="px-4 py-2.5 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Masuk Kelas
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas/server')}
              className="px-4 py-2.5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Buka Kelas
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero & Device Mockups Section */}
        <section className="bg-[#F4F7FA] py-14 sm:py-20">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-[740px] mx-auto text-center space-y-4">
              <div className="flex items-center justify-center gap-3">
                <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#526075] whitespace-nowrap shrink-0">
                  Produk Resmi
                </span>
                <img
                  src="/kavio-academy-navy.png"
                  alt="Kavio Academy"
                  className="h-6 w-auto object-contain shrink-0"
                />
              </div>

              <h1 className="text-[34px] sm:text-[46px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#121824]">
                Unduh Belajar Bareng di perangkat pilihanmu.
              </h1>

              <p className="text-[15.5px] sm:text-[17px] leading-[1.6] text-[#526075]">
                Tersedia untuk Windows, Android, atau langsung dibuka lewat browser tanpa
                instalasi. Papan tulis selalu sinkron antara layar guru dan HP siswa.
              </p>

              {/* Interactive Feature Preview Switcher */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
                {PREVIEW_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2.5 rounded-xl text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#0052FF] text-white'
                          : 'bg-white text-[#121824] hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dual-Device Mockup Stage */}
            <div className="max-w-[1060px] mx-auto mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              {/* Laptop / Monitor Mockup — Tampilan Guru */}
              <div className="lg:col-span-8">
                <div className="bg-[#121824] rounded-[22px] p-2.5 sm:p-3.5 shadow-[0_24px_60px_rgba(18,24,36,0.12)]">
                  <div className="aspect-video w-full rounded-[14px] bg-white overflow-hidden relative flex flex-col justify-between p-3.5 sm:p-5">
                    {/* Top Teacher Workspace Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="bg-[#F4F7FA] rounded-xl px-2.5 py-1.5 inline-flex items-center gap-2.5">
                          <img
                            src="/logomark.svg"
                            alt="Belajar Bareng"
                            className="w-4 h-4 object-contain shrink-0"
                          />
                          <span className="font-mono text-[11px] font-bold text-[#121824] whitespace-nowrap">
                            KAV-204
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#526075] whitespace-nowrap">
                            <UsersIcon size={12} />
                            <span>14</span>
                          </span>
                          <span className="font-mono text-[11px] font-medium text-[#526075] whitespace-nowrap">
                            24:10
                          </span>
                        </div>

                        <div className="bg-[#F4F7FA] rounded-xl px-2 py-1.5 inline-flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-[#121824] whitespace-nowrap">
                            1/4
                          </span>
                          <span className="w-5 h-5 rounded-md bg-white text-[#121824] flex items-center justify-center shrink-0">
                            <PlusIcon size={11} />
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="w-8 h-8 rounded-xl bg-[#0052FF] text-white flex items-center justify-center shrink-0">
                          <MicIcon size={14} />
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-[#F4F7FA] text-[#121824] flex items-center justify-center shrink-0">
                          <UsersIcon size={14} />
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-[#F4F7FA] text-[#DC2626] flex items-center justify-center shrink-0">
                          <RecordCircleIcon size={14} />
                        </span>
                      </div>
                    </div>

                    {/* Center Whiteboard Canvas */}
                    <div className="px-2 sm:px-6 py-2">
                      <BoardScene activeTab={activeTab} />
                    </div>

                    {/* Bottom Teacher Floating Toolbar */}
                    <div className="flex justify-center">
                      <div className="bg-[#F4F7FA] rounded-2xl px-2.5 py-1.5 inline-flex items-center gap-1.5">
                        <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl text-[#526075] flex items-center justify-center shrink-0">
                          <MousePointerIcon size={14} />
                        </span>
                        <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#0052FF] text-white flex items-center justify-center shrink-0">
                          <TypeIcon size={14} />
                        </span>
                        <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl text-[#526075] flex items-center justify-center shrink-0">
                          <PenToolIcon size={14} />
                        </span>
                        <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl text-[#526075] flex items-center justify-center shrink-0">
                          <HighlighterIcon size={14} />
                        </span>
                        <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl text-[#526075] flex items-center justify-center shrink-0">
                          <ZoomInIcon size={14} />
                        </span>
                        <div className="pl-1.5 flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 rounded-full bg-[#121824] shrink-0" />
                          <span className="w-3.5 h-3.5 rounded-full bg-[#0052FF] shrink-0" />
                          <span className="w-3.5 h-3.5 rounded-full bg-[#DC2626] shrink-0" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Monitor Stand */}
                <div className="hidden sm:block">
                  <div className="w-24 h-5 bg-[#CBD5E1] mx-auto" />
                  <div className="w-44 h-2 bg-[#94A3B8] rounded-full mx-auto" />
                </div>
                <p className="text-[12.5px] font-semibold text-[#526075] text-center mt-3">
                  Tampilan Papan Pengajar (Windows &amp; Browser)
                </p>
              </div>

              {/* Android Landscape Phone Mockup — Tampilan Siswa */}
              <div className="lg:col-span-4">
                <div className="bg-[#121824] rounded-[24px] p-2.5 shadow-[0_20px_50px_rgba(18,24,36,0.14)] flex items-center gap-2">
                  <div className="w-1 h-10 rounded-full bg-[#1E293B] shrink-0" />
                  <div className="aspect-[16/10] w-full rounded-[14px] bg-white overflow-hidden flex flex-col justify-between p-3">
                    {/* Top Student Info Bar */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="bg-[#F4F7FA] rounded-lg px-2 py-1 inline-flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#121824] whitespace-nowrap">
                          KAV-204
                        </span>
                        <span className="font-mono text-[10px] text-[#526075] whitespace-nowrap">
                          Hal 1/4
                        </span>
                      </div>
                      <span className="w-6 h-6 rounded-lg bg-[#F4F7FA] text-[#121824] flex items-center justify-center shrink-0">
                        <DownloadIcon size={12} />
                      </span>
                    </div>

                    {/* Synchronized Student Canvas */}
                    <div className="px-1 py-1">
                      <BoardScene activeTab={activeTab} compact />
                    </div>

                    {/* Bottom Student Controls */}
                    <div className="flex justify-center">
                      <div className="bg-[#F4F7FA] rounded-xl px-2 py-1 inline-flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                          <MicIcon size={12} />
                        </span>
                        <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                          <HandIcon size={12} />
                        </span>
                        <span className="w-6 h-6 rounded-lg bg-[#0052FF] text-white flex items-center justify-center shrink-0">
                          <PointerFingerIcon size={12} />
                        </span>
                        <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                          <DownloadIcon size={12} />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-[12.5px] font-semibold text-[#526075] text-center mt-3">
                  Tampilan Layar Penuh Siswa di HP (Android)
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Download Cards Section */}
        <section className="bg-white py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-[640px] space-y-3">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0052FF]">
                PILIH PLATFORM
              </p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#121824]">
                Mulai mengajar dan belajar dari perangkat mana saja.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-12">
              {/* Windows Desktop Card */}
              <div className="bg-[#F4F7FA] rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-white text-[#0052FF] flex items-center justify-center shrink-0">
                    <MonitorIcon size={22} />
                  </div>
                  <div>
                    <h3 className="text-[21px] font-extrabold tracking-[-0.02em] text-[#121824]">
                      Aplikasi Windows
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#526075] mt-1">
                      Windows 10 &amp; Windows 11 (64-bit)
                    </p>
                  </div>
                  <p className="text-[14.5px] leading-[1.6] text-[#526075]">
                    Pengalaman mengajar layar penuh yang stabil dan responsif di laptop atau PC,
                    cocok untuk sesi kelas panjang.
                  </p>
                  <ul className="space-y-3 text-[14px] text-[#121824]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Tampilan layar penuh bebas gangguan tab browser</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Nyaman untuk menulis materi dan merekam sesi kelas</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Tersedia melalui rilis resmi &amp; instalasi cepat desktop</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  {installPrompt ? (
                    <button
                      type="button"
                      onClick={handleInstallDesktop}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <DownloadIcon size={16} />
                      <span>Instal Aplikasi Desktop</span>
                    </button>
                  ) : (
                    <a
                      href="https://github.com/imanecdoche/belajar-bareng-by-kavio/releases"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14px] font-bold transition whitespace-nowrap shrink-0"
                    >
                      <DownloadIcon size={16} />
                      <span>Unduh untuk Windows</span>
                    </a>
                  )}
                  <p className="text-[12px] text-[#526075] text-center">
                    Atau buka lewat Edge/Chrome lalu pilih Instal Aplikasi
                  </p>
                </div>
              </div>

              {/* Android APK Card */}
              <div className="bg-[#F4F7FA] rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-white text-[#0052FF] flex items-center justify-center shrink-0">
                    <SmartphoneIcon size={22} />
                  </div>
                  <div>
                    <h3 className="text-[21px] font-extrabold tracking-[-0.02em] text-[#121824]">
                      Aplikasi Android
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#526075] mt-1">
                      Android 8.0 ke atas (APK)
                    </p>
                  </div>
                  <p className="text-[14.5px] leading-[1.6] text-[#526075]">
                    Ringan dan hemat kuota untuk siswa maupun guru yang mengajar langsung dari
                    ponsel dalam mode lanskap.
                  </p>
                  <ul className="space-y-3 text-[14px] text-[#121824]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Otomatis masuk layar penuh saat kelas dimulai</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Perbesar dan geser papan tulis dengan sentuhan jari</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Mendukung mode Siswa maupun mode Guru di ponsel</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <a
                    href="https://github.com/imanecdoche/belajar-bareng-by-kavio/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14px] font-bold transition whitespace-nowrap shrink-0"
                  >
                    <DownloadIcon size={16} />
                    <span>Unduh APK Android</span>
                  </a>
                  <p className="text-[12px] text-[#526075] text-center">
                    Pilih rilis APK terbaru dari halaman rilis resmi
                  </p>
                </div>
              </div>

              {/* Open in Browser Card */}
              <div className="bg-[#121824] text-white rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#1E293B] text-[#00D2FF] flex items-center justify-center shrink-0">
                    <ArrowUpRightIcon size={22} />
                  </div>
                  <div>
                    <h3 className="text-[21px] font-extrabold tracking-[-0.02em] text-white">
                      Buka di Browser
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#94A3B8] mt-1">
                      Windows, macOS, Android, &amp; iPhone
                    </p>
                  </div>
                  <p className="text-[14.5px] leading-[1.6] text-[#CBD5E1]">
                    Langsung pakai tanpa perlu mengunduh atau memasang file apa pun. Cukup buka
                    tautan dan mulai kelas.
                  </p>
                  <ul className="space-y-3 text-[14px] text-[#E2E8F0]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Siswa cukup masukkan kode kelas dari guru</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Selalu mendapatkan pembaruan fitur terbaru secara otomatis</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Berjalan mulus di Chrome, Edge, dan Safari</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate?.('/kelas/server')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Buka Kelas (Guru)</span>
                    <ArrowRightIcon size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate?.('/kelas/client')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white hover:bg-[#E2E8F0] text-[#121824] text-[14px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Masuk Kelas (Siswa)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Authoritative Holding Footer */}
      <footer className="bg-[#121824] text-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-6 space-y-5">
            <div className="flex items-center gap-5 flex-wrap">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logomark.svg"
                  alt="Belajar Bareng"
                  className="w-8 h-8 object-contain shrink-0"
                />
                <span className="font-extrabold text-[17px] tracking-[-0.03em] whitespace-nowrap">
                  Belajar Bareng
                </span>
              </div>
              <img
                src="/kavio-academy-white.png"
                alt="Kavio Academy"
                className="h-8 w-auto object-contain shrink-0"
              />
            </div>

            <p className="text-[14px] leading-[1.6] text-[#94A3B8] max-w-[400px]">
              Platform papan tulis interaktif dan suara kelas real-time yang dikembangkan oleh
              Kavio Academy.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
              Aplikasi
            </p>
            <div className="flex flex-col items-start gap-2.5 text-[14px] font-medium text-[#E2E8F0]">
              <button
                type="button"
                onClick={() => onNavigate?.('/')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/unduh')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Unduh Aplikasi
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Portal Kelas
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas/server')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Server — Pengajar
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas/client')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Client — Siswa
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
              Bantuan
            </p>
            <div className="flex flex-col items-start gap-2.5 text-[14px] font-medium text-[#E2E8F0]">
              <a
                href="https://wa.me/6289506100075"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition whitespace-nowrap shrink-0"
              >
                WhatsApp Admin
              </a>
              <a
                href="mailto:kaviocreativestudio@gmail.com"
                className="hover:text-white transition whitespace-nowrap shrink-0"
              >
                Email Resmi
              </a>
              <button
                type="button"
                onClick={() => onNavigate?.('/admin')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Dasbor Admin
              </button>
            </div>
          </div>
        </div>

        <div className="bg-[#0C1018]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-[#94A3B8]">
            <span>© 2026 Kavio Academy. Seluruh hak cipta dilindungi.</span>
            <span>Belajar Bareng by Kavio Academy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
