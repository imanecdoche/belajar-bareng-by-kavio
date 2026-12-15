import PinSixInput, { generateRandomPin6 } from './PinSixInput';

function CustomToggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
        checked ? 'bg-[#0052FF]' : 'bg-[#D5DCE6]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function SettingRow({ title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-[#121824] leading-snug">{title}</p>
        {description && (
          <p className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">{description}</p>
        )}
      </div>
      <CustomToggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

const MAX_PRESETS = [
  { value: 0, label: 'Bebas' },
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 20, label: '20' },
  { value: 30, label: '30' },
];

export default function RoomSettingsForm({
  settings,
  allStudentsMuted = false,
  onChangeSettings,
  onChangeAllStudentsMuted,
  showLockOption = false,
}) {
  const s = settings || {};
  const maxVal = Number(s.maxParticipants || 0);

  const patch = (partial) => {
    onChangeSettings?.({ ...s, ...partial });
  };

  const handleTogglePin = (enabled) => {
    if (enabled) {
      const nextPin = String(s.pin || '').replace(/\D/g, '').length === 6 ? s.pin : generateRandomPin6();
      patch({ pinEnabled: true, pin: nextPin });
    } else {
      patch({ pinEnabled: false });
    }
  };

  return (
    <div className="space-y-3">
      {/* PIN 6 Digit */}
      <div className="bg-[#F7F9FC] rounded-2xl px-3.5 py-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-[#121824]">PIN Kelas Private</p>
            <p className="text-[11.5px] text-[#64748B]">Wajibkan 6 digit PIN untuk masuk kelas</p>
          </div>
          <CustomToggle
            checked={Boolean(s.pinEnabled)}
            onChange={handleTogglePin}
            label="PIN Kelas Private"
          />
        </div>

        {s.pinEnabled && (
          <div className="pt-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-semibold text-[#526075]">Masukkan 6 Digit PIN</span>
              <button
                type="button"
                onClick={() => patch({ pin: generateRandomPin6() })}
                className="text-[11.5px] font-semibold text-[#0052FF] hover:underline cursor-pointer"
              >
                Acak PIN
              </button>
            </div>
            <PinSixInput
              value={s.pin || ''}
              onChange={(nextPin) => patch({ pin: nextPin })}
            />
          </div>
        )}
      </div>

      {/* Max Participants */}
      <div className="bg-[#F7F9FC] rounded-2xl px-3.5 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[13px] font-semibold text-[#121824]">Maksimal Peserta</p>
            <p className="text-[11.5px] text-[#64748B]">
              {maxVal > 0 ? `Batas ${maxVal} siswa di kelas` : 'Jumlah peserta tidak dibatasi'}
            </p>
          </div>
          <div className="flex items-center gap-1 bg-white rounded-xl p-1 shadow-[0_1px_3px_rgba(18,24,36,0.06)]">
            <button
              type="button"
              onClick={() => patch({ maxParticipants: Math.max(0, maxVal - 1) })}
              aria-label="Kurangi Maksimal Peserta"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[15px] font-bold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer transition"
            >
              -
            </button>
            <span className="w-9 text-center font-mono text-[12.5px] font-bold text-[#121824] tabular-nums">
              {maxVal > 0 ? maxVal : '∞'}
            </span>
            <button
              type="button"
              onClick={() => patch({ maxParticipants: Math.min(500, maxVal + 1) })}
              aria-label="Tambah Maksimal Peserta"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[15px] font-bold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer transition"
            >
              +
            </button>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {MAX_PRESETS.map((p) => {
            const active = maxVal === p.value;
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => patch({ maxParticipants: p.value })}
                className={`h-8 rounded-xl text-[12px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#0052FF] text-white'
                    : 'bg-white text-[#526075] hover:text-[#121824]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Classroom Permissions */}
      <div className="bg-[#F7F9FC] rounded-2xl px-3.5 py-1 divide-y divide-black/5">
        <SettingRow
          title="Persetujuan Guru"
          description="Siswa menunggu izin guru sebelum masuk"
          checked={Boolean(s.requireApproval)}
          onChange={(v) => patch({ requireApproval: v })}
        />
        <SettingRow
          title="Tutup Komentar"
          description="Nonaktifkan chat dari sisi siswa"
          checked={Boolean(s.chatDisabled)}
          onChange={(v) => patch({ chatDisabled: v })}
        />
        <SettingRow
          title="Tutup Mic Semua Peserta"
          description="Bisukan mikrofon seluruh siswa"
          checked={Boolean(allStudentsMuted)}
          onChange={(v) => onChangeAllStudentsMuted?.(v)}
        />
        <SettingRow
          title="Izinkan Simpan Papan"
          description="Siswa dapat mengunduh papan ke PNG"
          checked={s.allowBoardDownload !== false}
          onChange={(v) => patch({ allowBoardDownload: v })}
        />
        {showLockOption && (
          <SettingRow
            title="Kunci Kelas"
            description="Tutup akses masuk bagi peserta baru"
            checked={Boolean(s.locked)}
            onChange={(v) => patch({ locked: v })}
          />
        )}
      </div>
    </div>
  );
}
