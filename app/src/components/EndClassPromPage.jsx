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

export default function EndClassPromPage({ onNavigate }) {
  const [step, setStep] = useState(1); // 1: feedback, 2: support pitch, 3: payment options, 4: thank you
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [qrisOpen, setQrisOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [copiedId, setCopiedId] = useState('');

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

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bb-bg-app)] px-5 py-6 sm:px-8 sm:py-8">
      <header className="w-full max-w-[520px] mx-auto flex items-center gap-2.5 pb-6 shrink-0">
        <img
          src="/logomark.svg"
          alt="Belajar Bareng"
          className="w-8 h-8 object-contain shrink-0 select-none"
        />
        <span className="text-[14px] font-extrabold tracking-[0.04em] text-[#121824]">
          BELAJAR BARENG
        </span>
      </header>

      <main className="w-full max-w-[520px] mx-auto flex-1 flex flex-col text-left">
        {step === 1 && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.02em] text-[#121824]">
                  Yeay! Gimana kelasmu tadi?
                </h1>
                <p className="text-[13.5px] text-[#64748B]">
                  Masukanmu membantu kami membuat pengalaman belajar berikutnya jadi lebih baik.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-[12px] font-semibold text-[#526075] text-left">
                  Rating Kelas
                </label>
                <div className="flex items-center gap-2.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= rating;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Beri ${star} bintang`}
                        className="p-0.5 cursor-pointer transition-transform active:scale-90 hover:scale-110"
                      >
                        <svg
                          width="32"
                          height="32"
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
                <label className="block text-[12px] font-semibold text-[#526075] text-left">
                  Umpan Balik (Opsional)
                </label>
                <textarea
                  rows={4}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Ceritakan kesan atau saran kamu tentang kelas tadi..."
                  className="bb-input p-3.5 text-[14px] text-left resize-none"
                />
              </div>
            </div>

            <div className="sticky bottom-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="bb-btn-primary w-full h-12 text-[14px] font-bold shadow-[0_10px_28px_rgba(0,82,255,0.22)]"
              >
                <span>Lanjut</span>
                <ArrowRightIcon size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex-1 flex flex-col justify-center space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-[var(--bb-border)] space-y-4 text-left shadow-[0_10px_30px_rgba(18,24,36,0.05)]">
              <h1 className="text-[21px] sm:text-[23px] font-extrabold leading-snug tracking-[-0.02em] text-[#121824]">
                Bantu kami mengembangkan aplikasi ini untuk terus berbagi ilmu gratis untuk semua orang.
              </h1>
              <p className="text-[14px] leading-relaxed text-[#475569]">
                Belajar Bareng hadir agar siapa pun dapat belajar bersama dengan nyaman tanpa biaya. Jika sesi tadi bermanfaat dan kamu ingin memberikan apresiasi, kamu bisa ikut menjadi bagian dari perjalanan ini melalui dukungan sukarela.
              </p>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="w-full h-12 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition shadow-[0_10px_24px_rgba(0,82,255,0.28)]"
                >
                  <span>Aku Mau Membantu</span>
                  <ArrowRightIcon size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="w-full h-10 rounded-xl bg-transparent hover:bg-[#F4F7FA] text-[#64748B] text-[13px] font-semibold cursor-pointer transition"
                >
                  Nanti Saja
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-[#121824]">
                  Pilih Opsi Membantu
                </h1>
                <p className="text-[13px] text-[#64748B]">
                  Semua rekening atas nama <strong className="text-[#121824]">Fatih Farhat Asshidiq</strong>.
                </p>
              </div>

              {/* QRIS Option */}
              <button
                type="button"
                onClick={() => setQrisOpen(true)}
                className="w-full bg-white rounded-2xl p-4 border border-[var(--bb-border)] hover:border-[#0052FF] flex items-center justify-between gap-3 cursor-pointer transition text-left"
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
              <div className="bg-white rounded-2xl border border-[var(--bb-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setBankOpen((v) => !v)}
                  className="w-full p-4 flex items-center justify-between gap-3 cursor-pointer text-left hover:bg-[#F8FAFC] transition"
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
                  <div className="px-4 pb-4 pt-2.5 space-y-2.5 border-t border-[var(--bb-border)]">
                    <p className="text-[12px] text-[#526075]">
                      Rekening a.n. <strong className="text-[#121824]">Fatih Farhat Asshidiq</strong>
                    </p>
                    {BANK_ACCOUNTS.map((bank) => (
                      <div
                        key={bank.id}
                        className="rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 flex items-center justify-between gap-3"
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
                            <p className="font-mono text-[13.5px] font-semibold text-[#334155]">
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

            <div className="sticky bottom-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="bb-btn-primary w-full h-12 text-[14px] font-bold"
              >
                <span>Selesai</span>
                <ArrowRightIcon size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="flex-1 flex flex-col justify-center">
            <div className="bg-white rounded-3xl p-6 border border-[var(--bb-border)] space-y-4 text-left shadow-[0_10px_30px_rgba(18,24,36,0.05)]">
              <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-[#121824]">
                Terima Kasih Banyak!
              </h1>
              <p className="text-[14px] leading-relaxed text-[#475569]">
                Terima kasih sudah belajar bersama kami hari ini. Dukungan dan kehadiranmu sangat berarti untuk terus menghadirkan ruang belajar gratis bagi semua orang. Sampai jumpa di kelas berikutnya!
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate?.('/')}
                  className="bb-btn-primary w-full h-11 text-[14px] font-bold"
                >
                  <span>Selesai</span>
                  <ArrowRightIcon size={15} />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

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
