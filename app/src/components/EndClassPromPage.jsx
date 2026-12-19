import { useState, useEffect } from 'react';
import {
  StarIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  CopyIcon,
  CheckIcon,
  DownloadIcon,
  XIcon,
} from './icons';
import { releaseMobileLandscape } from '../lib/mobileOrientation';
import { submitScheduleFeedback } from '../lib/scheduleClient';

const BANK_ACCOUNTS = [
  {
    id: 'seabank',
    name: 'SeaBank',
    number: '901255424605',
    holder: 'Fatih Farhat Asshidiq',
    icon: '/banks/seabank.png',
  },
  {
    id: 'jago',
    name: 'Bank Jago',
    number: '109704102532',
    holder: 'Fatih Farhat Asshidiq',
    icon: '/banks/jago.png',
  },
  {
    id: 'blu',
    name: 'Blu by BCA Digital',
    number: '007187161271',
    holder: 'Fatih Farhat Asshidiq',
    icon: '/banks/blu.png',
  },
];

import { whatsappLinks } from '../lib/whatsappLinks';

const communities = [
  ...whatsappLinks.map((community) => ({ ...community, icon: '/whatsapp.svg' })),
  { title: 'Komunitas Discord', action: 'Gabung Server', url: 'https://discord.gg/eVa763mez', icon: '/discord.png' },
];

export default function EndClassPromPage({ roomCode = '', onNavigate, accountMenu }) {
  const [step, setStep] = useState(1);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [qrisOpen, setQrisOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [action, setAction] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');

  useEffect(() => {
    if (!action) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      if (step === 5) onNavigate?.('/');
      else setStep(action === 'skip' ? 4 : step + 1);
      setAction('');
    }, reduced ? 90 : 260);
    return () => clearTimeout(timer);
  }, [action, step, onNavigate]);

  useEffect(() => {
    releaseMobileLandscape();
  }, []);

  const handleCopyAccount = async (id, number) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1600);
    } catch {
      // ignore
    }
  };

  const handleDownloadQris = () => {
    const a = document.createElement('a');
    a.href = '/qris-kavio.jpg';
    a.download = 'QRIS-Kavio-Academy.jpg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleNext = async () => {
    if (action || feedbackSubmitting) return;
    if (step === 1 && roomCode && (rating > 0 || feedback.trim())) {
      setFeedbackSubmitting(true);
      setFeedbackError('');
      try {
        await submitScheduleFeedback(roomCode, { rating, feedback });
      } catch {
        setFeedbackError('Umpan balik belum tersimpan. Coba lagi.');
        setFeedbackSubmitting(false);
        return;
      }
      setFeedbackSubmitting(false);
    }
    setAction('next');
  };

  const titles = [
    'Yeay! Gimana kelasmu tadi?',
    'Bantu lebih banyak orang belajar gratis.',
    'Pilih cara mendukung',
    'Yuk, lanjut belajar bareng!',
    'Terima kasih sudah belajar bersama!',
  ];

  return (
    <div className="promo-flow h-dvh flex flex-col bg-white text-[#121824]" data-action={action}>
      <main key={step} inert={!!action} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-5 sm:px-8">
        <div className="max-w-[520px] mx-auto pt-6 sm:pt-9 pb-8">
          <header className="flex items-center gap-2.5 mb-[clamp(28px,7dvh,88px)]">
            <img
              src="/logomark.svg"
              alt="Belajar Bareng"
              className="w-8 h-8 object-contain shrink-0 select-none"
            />
            <span className="text-[14px] font-extrabold tracking-[0.04em] text-[#121824]">
              BELAJAR BARENG
            </span>
            <div className="ml-auto">{accountMenu}</div>
          </header>

          <section className="promo-step">
            <h1 aria-live="polite" aria-label={titles[step - 1]} className="text-[clamp(28px,5vw,38px)] font-extrabold leading-[1.15] tracking-[-0.035em] text-balance">
              {titles[step - 1].split(' ').map((word, i) => (
                <span key={i} aria-hidden="true"><span className="promo-word" style={{ '--delay': `${i * 48}ms` }}>{word}</span>{' '}</span>
              ))}
            </h1>
            <div className="mt-4 text-[15px] sm:text-base leading-relaxed text-[#526075]">
              {step === 1 && <p>Masukanmu membantu kami membuat kelas berikutnya lebih baik.</p>}
              {step === 2 && <p>Kalau kelas tadi bermanfaat, kamu bisa ikut mendukung pengembangan Belajar Bareng. Dukunganmu sepenuhnya sukarela.</p>}
              {step === 3 && <p>Semua rekening atas nama <strong className="text-[#121824]">Fatih Farhat Asshidiq</strong>.</p>}
              {step === 4 && <p>Ikuti saluran untuk info kelas terbaru atau gabung komunitas untuk berdiskusi dengan teman belajar.</p>}
              {step === 5 && <p>Kehadiran dan dukunganmu berarti bagi kami. Sampai jumpa di kelas berikutnya!</p>}
            </div>

            {step === 4 && (
              <div className="mt-7">
                <div className="flex items-center gap-3 pb-5">
                  <img src="/kavio-profile.png" alt="" className="size-14 rounded-full object-cover" />
                  <h2 className="text-lg font-extrabold">Kavio Academy</h2>
                </div>
                {communities.map(({ title, action, url, icon }) => (
                  <div key={title} className="flex items-center justify-between gap-2 border-t border-[var(--bb-border)] py-4">
                    <div className="flex items-center gap-2.5">
                      <img src={icon} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                      <span className="text-[13px] sm:text-[15px] font-bold">{title}</span>
                    </div>
                    {url ? (
                      <a href={url} target="_blank" rel="noopener noreferrer"
                        className="w-[134px] sm:w-40 shrink-0 text-center rounded-xl bg-[#0052FF] py-3 text-xs sm:text-[13px] font-bold text-white transition hover:bg-[#0043D1] motion-safe:active:scale-95">
                        {action}
                      </a>
                    ) : (
                      <button type="button" disabled className="w-[134px] sm:w-40 shrink-0 rounded-xl bg-[#F1F5F9] py-3 text-xs sm:text-[13px] font-bold text-[#64748B] cursor-not-allowed">
                        {action}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {step === 1 && (
              <div className="mt-8 space-y-7">
                <div className="space-y-2">
                  <label className="block text-[14px] font-semibold text-[#526075] text-left">
                    Rating Kelas
                  </label>
                  <div className="flex items-center gap-1 sm:gap-3">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= rating;
                      return (
                        <button
                          key={star}
                          aria-pressed={rating === star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`Beri ${star} bintang`}
                          className="p-0.5 cursor-pointer transition-transform active:scale-90 hover:scale-110"
                        >
                          <svg
                            width="40"
                            height="40"
                            viewBox="0 0 24 24"
                            className={
                              active
                                ? 'drop-shadow-[0_0_8px_rgba(250,204,21,0.70)]'
                                : ''
                            }
                          >
                            <defs>
                              <linearGradient id={`starGrad-${star}`} x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#FEF08A" />
                                <stop offset="50%" stopColor="#FACC15" />
                                <stop offset="100%" stopColor="#F59E0B" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M12 2.5l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.4l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.5z"
                              fill={active ? `url(#starGrad-${star})` : 'none'}
                              stroke={active ? '#F59E0B' : '#CBD5E1'}
                              strokeWidth="1.6"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[14px] font-semibold text-[#526075] text-left">
                    Umpan Balik (Opsional)
                  </label>
                  <textarea
                    rows={5}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Ceritakan kesan atau saran kamu tentang kelas tadi..."
                    className="bb-input bg-[#F8FAFC] p-4 text-[14px] text-left resize-none"
                  />
                  {feedbackError && <p role="alert" className="text-[12px] text-[#DC2626]">{feedbackError}</p>}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="mt-7">
                {/* QRIS Option */}
                <button
                  type="button"
                  onClick={() => setQrisOpen(true)}
                  className="w-full py-5 border-y border-[var(--bb-border)] hover:bg-[#F8FAFC] flex items-center justify-between gap-3 cursor-pointer transition text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src="/banks/qris.png"
                      alt="QRIS"
                      className="w-10 h-10 rounded-xl object-contain bg-[#F8FAFC] p-1 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-bold text-[#121824]">Via QRIS</p>
                      <p className="text-[12px] text-[#64748B]">
                        Scan semua e-wallet &amp; m-banking
                      </p>
                    </div>
                  </div>
                  <ArrowRightIcon size={16} className="text-[#64748B] shrink-0" />
                </button>

                {/* Bank Transfer Accordion */}
                <div className="border-b border-[var(--bb-border)]">
                  <button
                    type="button"
                    onClick={() => setBankOpen((v) => !v)}
                    className="w-full py-5 flex items-center justify-between gap-3 cursor-pointer text-left hover:bg-[#F8FAFC] transition"
                  >
                    <div>
                      <p className="text-[14.5px] font-bold text-[#121824]">
                        Via Transfer Bank
                      </p>
                      <p className="text-[12px] text-[#64748B]">
                        SeaBank, Bank Jago, Blu by BCA Digital
                      </p>
                    </div>
                    <ChevronDownIcon
                      size={18}
                      className={`text-[#64748B] transition-transform ${
                        bankOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {bankOpen && (
                    <div className="pb-4 pt-2.5 space-y-2.5 border-t border-[var(--bb-border)]">
                      <p className="text-[12px] text-[#526075]">
                        Rekening a.n. <strong className="text-[#121824]">Fatih Farhat Asshidiq</strong>
                      </p>
                      {BANK_ACCOUNTS.map((bank) => (
                        <div
                          key={bank.id}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={bank.icon}
                              alt={bank.name}
                              className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-bold text-[#121824]">
                                {bank.name}
                              </p>
                              <p className="tabular-nums text-[13.5px] font-semibold text-[#334155]">
                                {bank.number}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyAccount(bank.id, bank.number)}
                            title={`Salin nomor ${bank.name}`}
                            aria-label={`Salin nomor ${bank.name}`}
                            className="w-9 h-9 rounded-lg bg-white border border-[var(--bb-border)] text-[#526075] hover:text-[#0052FF] inline-flex items-center justify-center shrink-0 cursor-pointer transition"
                          >
                            {copiedId === bank.id ? (
                              <CheckIcon size={15} className="text-[#059669]" />
                            ) : (
                              <CopyIcon size={15} />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="shrink-0 px-5 sm:px-8 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div className="max-w-[520px] mx-auto flex flex-col gap-2">
          {step === 2 && (
            <button type="button" disabled={!!action} onClick={() => setAction('skip')}
              className="h-10 text-[14px] font-semibold text-[#526075] hover:text-[#0052FF] cursor-pointer">
              Nanti Saja
            </button>
          )}
          <button
            type="button"
            disabled={!!action}
            onClick={handleNext}
            className="bb-btn-primary w-full h-[52px] text-[15px] font-bold motion-safe:active:scale-[0.985]"
          >
            <span>{feedbackSubmitting ? 'Menyimpan…' : step === 1 || step === 4 ? 'Lanjut' : step === 2 ? 'Aku Mau Membantu' : 'Selesai'}</span>
            <ArrowRightIcon size={18} />
          </button>
        </div>
      </footer>

      {/* Fullscreen QRIS Dialog */}
      {qrisOpen && (
        <div
          onClick={() => setQrisOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-[420px] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-[var(--bb-border)] flex items-center justify-between">
              <span className="text-[14px] font-bold text-[#121824]">QRIS Kavio Academy</span>
              <button
                type="button"
                onClick={() => setQrisOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-lg text-[#526075] hover:bg-[#F3F5F8] inline-flex items-center justify-center cursor-pointer"
              >
                <XIcon size={16} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 flex items-center justify-center bg-[#F8FAFC]">
              <img
                src="/qris-kavio.jpg"
                alt="QRIS Kavio Academy"
                className="w-full h-auto max-h-[65vh] object-contain rounded-xl"
              />
            </div>
            <div className="p-4 border-t border-[var(--bb-border)] flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadQris}
                className="bb-btn-primary flex-1 h-10 text-[13px] font-bold inline-flex items-center justify-center gap-1.5"
              >
                <DownloadIcon size={15} />
                <span>Download QRIS</span>
              </button>
              <button
                type="button"
                onClick={() => setQrisOpen(false)}
                className="h-10 px-4 rounded-xl bg-[#F4F7FA] text-[#121824] text-[13px] font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
