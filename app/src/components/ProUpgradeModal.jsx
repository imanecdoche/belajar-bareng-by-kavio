import { LockIcon, XIcon } from './icons';

export default function ProUpgradeModal({ featureName, onClose }) {
  if (!featureName) return null;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl w-full max-w-[380px] p-6 space-y-4 shadow-[0_20px_60px_rgba(18,24,36,0.22)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#0052FF] flex items-center justify-center shrink-0">
            <LockIcon size={18} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-[#526075] hover:bg-[#F3F5F8] cursor-pointer"
          >
            <XIcon size={15} />
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0052FF]">
            Fitur Paket Pro
          </p>
          <h2 className="text-[17px] font-bold text-[#121824]">{featureName}</h2>
          <p className="text-[13px] text-[#64748B] leading-relaxed">
            Akun Anda saat ini berada di paket <strong className="text-[#121824]">Free</strong> (maks. 5 siswa).
            Upgrade ke paket <strong className="text-[#0052FF]">Pro</strong> untuk membuka Rekam Kelas, Export PDF, Simpan/Muat Materi, Quick Poll, PIN 6 Digit, Waiting Room, dan hingga 500 peserta.
          </p>
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bb-btn-primary h-10 px-5 text-[13px]"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
