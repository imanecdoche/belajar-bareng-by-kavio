import { useState } from 'react';
import {
  MonitorIcon,
  SmartphoneIcon,
  ArrowRightIcon,
  MicIcon,
  TypeIcon,
  BlocksIcon,
  ZoomInIcon,
  LockIcon,
  RecordCircleIcon,
  CheckIcon,
  DownloadIcon,
  UsersIcon,
  PenToolIcon,
} from './icons';

const CAPABILITIES = [
  {
    icon: TypeIcon,
    title: 'Papan Tulis 16:9 Presisi',
    desc: 'Teks, alignment, coretan halus, highlight, sticky block, multi-halaman, dan seleksi grup tanpa patah-patah.',
  },
  {
    icon: MicIcon,
    title: 'Audio Jernih Tanpa Kamera',
    desc: 'Koneksi suara WebRTC dua arah antar guru dan siswa. Fokus penuh pada papan tanpa beban bandwidth video.',
  },
  {
    icon: BlocksIcon,
    title: 'Bedah Struktur Kalimat Offline',
    desc: 'Tekan Shift+U pada kalimat bahasa Inggris untuk menampilkan fungsi kata (Subject, Helper, Verb, Adverb of Time) tanpa API eksternal.',
  },
  {
    icon: ZoomInIcon,
    title: 'Laser Merah & Optical Magnifier',
    desc: 'Tahan Z dan scroll untuk memperbesar area papan layaknya kaca pembesar yang tersinkronisasi ke layar seluruh siswa.',
  },
  {
    icon: LockIcon,
    title: 'Kontrol Kelas Private',
    desc: 'Amankan kelas dengan PIN 6 digit, ruang tunggu (Waiting Room), batas peserta, mute massal, dan kunci komentar.',
  },
  {
    icon: RecordCircleIcon,
    title: 'Rekam Kelas & Export Materi',
    desc: 'Rekam papan 16:9 beserta audio kelas, simpan materi dalam format .kavio, atau export seluruh halaman ke PDF dan PNG.',
  },
];

const GRAMMAR_PHRASES = [
  { text: 'My uncle', role: 'Subject' },
  { text: 'is', role: 'Helper (Be)' },
  { text: 'a doctor', role: 'Noun' },
  { text: 'since 2027', role: 'Adverb of Time' },
];

export default function BrandLandingPage({ onNavigate }) {
  const [showGrammar, setShowGrammar] = useState(true);
  const [showAnswer, setShowAnswer] = useState(true);

  return (
    <div className="min-h-screen w-full bg-[#F4F7FA] text-[#121824] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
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

          <nav className="hidden md:flex items-center gap-8 text-[14px] font-semibold text-[#526075]">
            <a
              href="#fitur"
              className="hover:text-[#121824] transition whitespace-nowrap shrink-0"
            >
              Fitur
            </a>
            <a
              href="#mode"
              className="hover:text-[#121824] transition whitespace-nowrap shrink-0"
            >
              Guru &amp; Siswa
            </a>
            <a
              href="#paket"
              className="hover:text-[#121824] transition whitespace-nowrap shrink-0"
            >
              Paket
            </a>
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
        {/* Hero Section */}
        <section className="bg-[#F4F7FA] py-16 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="flex items-center gap-3">
                <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#526075] whitespace-nowrap shrink-0">
                  Produk Resmi
                </span>
                <img
                  src="/kavio-academy-navy.png"
                  alt="Kavio Academy"
                  className="h-6 w-auto object-contain shrink-0"
                />
              </div>

              <h1 className="text-[38px] sm:text-[48px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#121824]">
                Papan tulis real-time. Fokus penuh tanpa kamera.
              </h1>

              <p className="text-[16px] sm:text-[17px] leading-[1.6] text-[#526075]">
                Ruang belajar 16:9 presisi ala Figma dengan audio suara jernih dua arah. Dirancang
                agar pengajar dan siswa fokus pada materi, hemat kuota, dan siap jalan di desktop
                maupun ponsel.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate?.('/kelas/server')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Buka Kelas (Guru)</span>
                  <ArrowRightIcon size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/kelas/client')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#E2E8F0] text-[#121824] text-[14.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Masuk Kelas (Siswa)</span>
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/kelas')}
                  className="text-[13px] font-semibold text-[#526075] hover:text-[#0052FF] transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Atau pilih peran lewat Portal /kelas →
                </button>
              </div>
            </div>

            {/* Interactive 16:9 Whiteboard Preview */}
            <div className="lg:col-span-7">
              <div className="bg-white rounded-[24px] p-4 sm:p-5 shadow-[0_20px_50px_rgba(18,24,36,0.08)]">
                {/* Preview Top Control Bar */}
                <div className="bg-[#F4F7FA] rounded-xl px-3.5 py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono font-bold text-[12px] text-[#121824] whitespace-nowrap shrink-0">
                      KAV-204
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#526075] whitespace-nowrap shrink-0">
                      <UsersIcon size={14} />
                      <span>14 Siswa</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowGrammar((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-mono font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      showGrammar
                        ? 'bg-[#0052FF] text-white'
                        : 'bg-white text-[#121824] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    Shift+U: Bedah Kalimat
                  </button>
                </div>

                {/* 16:9 Board Canvas */}
                <div className="aspect-video w-full rounded-[16px] bg-[#121824] p-5 sm:p-8 flex flex-col justify-between relative overflow-hidden mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[#94A3B8] whitespace-nowrap shrink-0">
                      Hal 1/4 · English Grammar
                    </span>
                    <span className="font-mono text-[11px] font-medium text-[#94A3B8] whitespace-nowrap shrink-0">
                      16:9 Sync
                    </span>
                  </div>

                  <div className="space-y-6 my-auto py-3">
                    {/* Grammar Breakdown Showcase */}
                    <div className="flex flex-wrap items-start gap-x-4 sm:gap-x-6 gap-y-3">
                      {GRAMMAR_PHRASES.map((item) => (
                        <div key={item.text} className="inline-flex flex-col items-start">
                          <span className="text-[19px] sm:text-[26px] font-bold tracking-[-0.02em] text-white leading-snug whitespace-nowrap">
                            {item.text}
                          </span>
                          {showGrammar && (
                            <div className="w-full mt-1.5 space-y-1">
                              <div className="h-[2px] w-full bg-[#10B981]" />
                              <span className="block font-mono text-[10px] sm:text-[11px] font-semibold text-[#10B981] whitespace-nowrap">
                                {item.role}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Interactive Fill-in-the-blank Showcase */}
                    <div className="flex flex-wrap items-center gap-2.5 text-[14px] sm:text-[16px] font-medium text-[#E2E8F0]">
                      <span>She has lived here</span>
                      <button
                        type="button"
                        onClick={() => setShowAnswer((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1E293B] hover:bg-[#273549] text-white font-mono text-[13px] font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {showAnswer ? (
                          <>
                            <span>for 5 years</span>
                            <CheckIcon size={14} className="text-[#10B981]" />
                          </>
                        ) : (
                          <span className="text-[#94A3B8]">...</span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Bottom Tool Strip */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 bg-[#1E293B] rounded-xl p-1.5">
                      <span className="w-8 h-8 rounded-lg bg-[#0052FF] text-white flex items-center justify-center shrink-0">
                        <PenToolIcon size={15} />
                      </span>
                      <span className="w-8 h-8 rounded-lg text-[#94A3B8] flex items-center justify-center shrink-0">
                        <TypeIcon size={15} />
                      </span>
                      <span className="w-8 h-8 rounded-lg text-[#94A3B8] flex items-center justify-center shrink-0">
                        <ZoomInIcon size={15} />
                      </span>
                      <span className="w-8 h-8 rounded-lg text-[#94A3B8] flex items-center justify-center shrink-0">
                        <MicIcon size={15} />
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E293B] text-[#E2E8F0] text-[11px] font-semibold whitespace-nowrap shrink-0">
                      <DownloadIcon size={13} />
                      <span>Simpan PNG</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Section */}
        <section id="fitur" className="bg-white py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-[640px] space-y-3">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0052FF]">
                DIRANCANG UNTUK MENGAJAR
              </p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#121824]">
                Semua alat kelas yang benar-benar dipakai.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-12">
              {CAPABILITIES.map((item) => {
                const IconComponent = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-[#F4F7FA] rounded-[20px] p-7 space-y-4"
                  >
                    <div className="w-11 h-11 rounded-xl bg-white text-[#0052FF] flex items-center justify-center shrink-0">
                      <IconComponent size={20} />
                    </div>
                    <h3 className="text-[18px] font-bold tracking-[-0.02em] text-[#121824]">
                      {item.title}
                    </h3>
                    <p className="text-[14.5px] leading-[1.6] text-[#526075]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Dual-Mode Workflow Section */}
        <section id="mode" className="bg-[#F4F7FA] py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-[640px] space-y-3">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0052FF]">
                DUA PERAN, SATU RUANG
              </p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#121824]">
                Pengalaman berbeda untuk guru dan siswa.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-12">
              {/* Server Card */}
              <div className="bg-white rounded-[24px] p-8 sm:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#0052FF] flex items-center justify-center shrink-0">
                      <MonitorIcon size={22} />
                    </div>
                    <div>
                      <h3 className="text-[22px] font-extrabold tracking-[-0.02em] text-[#121824]">
                        Belajar Bareng Server
                      </h3>
                      <p className="text-[13.5px] font-semibold text-[#526075]">
                        Untuk Pengajar &amp; Tutor
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-3.5 text-[14.5px] text-[#526075]">
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Kontrol papan 16:9 penuh di desktop maupun mode lanskap HP</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Kelola persetujuan masuk, mute peserta, dan quick poll</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Handoff kelas ke pengajar lain tanpa menutup ruang</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Login aman dengan akun resmi @kavio.id</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate?.('/kelas/server')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Buka Halaman Guru</span>
                    <ArrowRightIcon size={16} />
                  </button>
                </div>
              </div>

              {/* Client Card */}
              <div className="bg-[#121824] text-white rounded-[24px] p-8 sm:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#1E293B] text-[#00D2FF] flex items-center justify-center shrink-0">
                      <SmartphoneIcon size={22} />
                    </div>
                    <div>
                      <h3 className="text-[22px] font-extrabold tracking-[-0.02em] text-white">
                        Belajar Bareng Client
                      </h3>
                      <p className="text-[13.5px] font-semibold text-[#94A3B8]">
                        Untuk Siswa &amp; Peserta
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-3.5 text-[14.5px] text-[#CBD5E1]">
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Masuk langsung dengan kode kelas tanpa buat akun</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Otomatis masuk mode lanskap penuh di ponsel dengan pinch-to-zoom</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Tunjuk area papan, angkat tangan, dan isi soal ... secara langsung</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckIcon size={18} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Unduh catatan papan ke PNG atau PDF kapan saja</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate?.('/kelas/client')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#E2E8F0] text-[#121824] text-[14.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Masuk Sebagai Siswa</span>
                    <ArrowRightIcon size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Paket & Langganan Section */}
        <section id="paket" className="bg-white py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="text-center max-w-[620px] mx-auto space-y-3">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0052FF]">
                PAKET PENGAJAR
              </p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#121824]">
                Mulai gratis, naik ke Pro saat kelas berkembang.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12 max-w-[920px] mx-auto">
              {/* Free Plan */}
              <div className="bg-[#F4F7FA] rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-[18px] font-bold text-[#121824]">Free</h3>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-[36px] font-extrabold tracking-[-0.03em] text-[#121824] whitespace-nowrap shrink-0">
                        Rp 0
                      </span>
                      <span className="text-[13.5px] font-medium text-[#526075] whitespace-nowrap shrink-0">
                        / selamanya
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] text-[#526075]">
                      Untuk kelas privat kecil dan uji coba mengajar.
                    </p>
                  </div>

                  <ul className="space-y-3 text-[14px] text-[#121824]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Hingga 5 siswa per kelas</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Papan tulis 16:9 real-time &amp; audio WebRTC</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Chat kelas, angkat tangan, &amp; isi soal ...</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Download papan PNG oleh siswa</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate?.('/kelas/server')}
                  className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-[#E2E8F0] text-[#121824] text-[14px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Mulai Gratis
                </button>
              </div>

              {/* Pro Plan */}
              <div className="bg-[#121824] text-white rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-[18px] font-bold text-white">Pro</h3>
                    <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                      <span className="text-[32px] font-extrabold tracking-[-0.03em] text-white whitespace-nowrap shrink-0">
                        Aktivasi Admin
                      </span>
                      <span className="text-[13.5px] font-medium text-[#94A3B8] whitespace-nowrap shrink-0">
                        via Kavio Academy
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] text-[#94A3B8]">
                      Untuk tutor aktif, kelas besar, dan lembaga bimbel.
                    </p>
                  </div>

                  <ul className="space-y-3 text-[14px] text-[#E2E8F0]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Hingga 500 siswa per kelas</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>PIN 6 digit, Waiting Room, &amp; kontrol komentar</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Rekam sesi kelas 16:9 + audio</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Export multi-halaman PDF, Quick Poll, &amp; template .kavio</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate?.('/kelas/server')}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Masuk Akun Pro
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Band */}
        <section className="bg-[#0052FF] py-16 sm:py-20">
          <div className="max-w-[760px] mx-auto px-5 sm:px-8 text-center space-y-6">
            <h2 className="text-[30px] sm:text-[40px] font-extrabold leading-[1.12] tracking-[-0.03em] text-white">
              Siap mulai sesi belajar berikutnya?
            </h2>
            <p className="text-[16px] text-[#DBEAFE]">
              Buka ruang kelas sekarang atau masuk menggunakan kode kelas dari pengajar.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas/server')}
                className="px-6 py-3.5 rounded-xl bg-white hover:bg-[#E2E8F0] text-[#121824] text-[14.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Buka Kelas
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas/client')}
                className="px-6 py-3.5 rounded-xl bg-[#121824] hover:bg-[#1E293B] text-white text-[14.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Masuk Kelas
              </button>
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
              Platform papan tulis interaktif dan audio kelas real-time yang dikembangkan oleh Kavio
              Academy.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
              Aplikasi
            </p>
            <div className="flex flex-col items-start gap-2.5 text-[14px] font-medium text-[#E2E8F0]">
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
              <button
                type="button"
                onClick={() => onNavigate?.('/admin')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Dasbor Admin
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
              Navigasi
            </p>
            <div className="flex flex-col items-start gap-2.5 text-[14px] font-medium text-[#E2E8F0]">
              <a
                href="#fitur"
                className="hover:text-white transition whitespace-nowrap shrink-0"
              >
                Fitur Utama
              </a>
              <a
                href="#mode"
                className="hover:text-white transition whitespace-nowrap shrink-0"
              >
                Guru &amp; Siswa
              </a>
              <a
                href="#paket"
                className="hover:text-white transition whitespace-nowrap shrink-0"
              >
                Paket &amp; Harga
              </a>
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
