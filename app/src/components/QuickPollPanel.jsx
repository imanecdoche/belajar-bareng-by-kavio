import { useState } from 'react';
import { XIcon, CheckIcon } from './icons';

const PRESET_ABCD = [
  { id: 'A', label: 'A' },
  { id: 'B', label: 'B' },
  { id: 'C', label: 'C' },
  { id: 'D', label: 'D' },
];

const PRESET_TF = [
  { id: 'Benar', label: 'Benar' },
  { id: 'Salah', label: 'Salah' },
];

export function TeacherPollPanel({
  activePoll,
  totalStudents = 0,
  onStartPoll,
  onClosePoll,
  onClearPoll,
  onDismiss,
  className = '',
}) {
  const [preset, setPreset] = useState('abcd');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(PRESET_ABCD);

  const selectPreset = (next) => {
    setPreset(next);
    setOptions(next === 'tf' ? PRESET_TF : PRESET_ABCD);
  };

  const handleLaunch = (e) => {
    e.preventDefault();
    const cleaned = options
      .map((o, idx) => ({ id: o.id || `opt-${idx}`, label: o.label.trim() }))
      .filter((o) => o.label);
    if (cleaned.length < 2) return;
    onStartPoll?.({ question: question.trim(), options: cleaned });
  };

  const votesObj = activePoll?.votes || {};
  const voteEntries = Object.values(votesObj);
  const totalVotes = voteEntries.length;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`w-[320px] max-w-[calc(100vw-32px)] bg-white rounded-3xl shadow-[0_16px_48px_rgba(18,24,36,0.18)] overflow-hidden ${className}`}
    >
      <div className="px-4 py-3 flex items-center justify-between bg-[#F7F9FC]">
        <span className="text-[13.5px] font-bold text-[#121824]">Quick Poll</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup Quick Poll"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer transition"
        >
          <XIcon size={15} />
        </button>
      </div>

      {!activePoll ? (
        <form onSubmit={handleLaunch} className="p-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-1.5 bg-[#F3F5F8] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => selectPreset('abcd')}
              className={`h-8 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
                preset === 'abcd' ? 'bg-white text-[#121824] shadow-sm' : 'text-[#526075]'
              }`}
            >
              A / B / C / D
            </button>
            <button
              type="button"
              onClick={() => selectPreset('tf')}
              className={`h-8 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
                preset === 'tf' ? 'bg-white text-[#121824] shadow-sm' : 'text-[#526075]'
              }`}
            >
              Benar / Salah
            </button>
          </div>

          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder="Pertanyaan singkat (opsional)..."
            maxLength={200}
            className="w-full h-10 px-3 rounded-xl bg-[#F3F5F8] text-[12.5px] text-[#121824] placeholder:text-[#94A3B8] outline-none focus:bg-white focus:ring-2 focus:ring-[#0052FF]"
          />

          <div className="grid grid-cols-2 gap-2">
            {options.map((opt, idx) => (
              <input
                key={opt.id}
                type="text"
                value={opt.label}
                onKeyDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const val = e.target.value;
                  setOptions((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                  );
                }}
                maxLength={60}
                className="h-9 px-3 rounded-xl bg-[#F3F5F8] text-[12.5px] font-semibold text-[#121824] outline-none focus:bg-white focus:ring-2 focus:ring-[#0052FF]"
              />
            ))}
          </div>

          <button
            type="submit"
            className="bb-btn-primary w-full h-10 text-[13px]"
          >
            Mulai Kuis
          </button>
        </form>
      ) : (
        <div className="p-4 space-y-3.5">
          {activePoll.question && (
            <p className="text-[13.5px] font-bold text-[#121824] leading-snug">
              {activePoll.question}
            </p>
          )}

          <div className="space-y-2">
            {activePoll.options.map((opt) => {
              const count = voteEntries.filter((v) => v.optionId === opt.id).length;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              return (
                <div key={opt.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-bold text-[#121824] truncate">{opt.label}</span>
                    <span className="font-mono text-[#526075] tabular-nums shrink-0 ml-2">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F3F5F8] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-[#0052FF] transition-all duration-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11.5px] font-medium text-[#64748B] tabular-nums">
            {totalVotes}
            {totalStudents > 0 ? ` / ${totalStudents}` : ''} siswa sudah menjawab
            {activePoll.status === 'closed' ? ' • Kuis selesai' : ''}
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {activePoll.status === 'open' ? (
              <button
                type="button"
                onClick={onClosePoll}
                className="h-9 rounded-xl bg-[#F3F5F8] text-[12.5px] font-semibold text-[#121824] hover:bg-[#E2E8F0] cursor-pointer transition"
              >
                Tutup Kuis
              </button>
            ) : (
              <button
                type="button"
                onClick={onClearPoll}
                className="h-9 rounded-xl bg-[#0052FF] text-[12.5px] font-semibold text-white hover:bg-[#0044D6] cursor-pointer transition"
              >
                Kuis Baru
              </button>
            )}
            <button
              type="button"
              onClick={onClearPoll}
              className="h-9 rounded-xl bg-[#FEF2F2] text-[12.5px] font-semibold text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer transition"
            >
              Hapus
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentPollCard({
  activePoll,
  selfPeerId,
  onVote,
  onDismiss,
}) {
  if (!activePoll) return null;

  const votesObj = activePoll.votes || {};
  const myVote = selfPeerId ? votesObj[selfPeerId]?.optionId : null;
  const voteEntries = Object.values(votesObj);
  const totalVotes = voteEntries.length;
  const isClosed = activePoll.status === 'closed';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute bottom-4 left-4 z-30 w-[280px] max-w-[calc(100vw-88px)] bg-white rounded-2xl p-3.5 shadow-[0_14px_40px_rgba(18,24,36,0.20)] space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold text-[#0052FF] uppercase tracking-wide">
            {isClosed ? 'Hasil Kuis' : 'Kuis Cepat'}
          </p>
          {activePoll.question && (
            <p className="text-[13px] font-bold text-[#121824] leading-snug mt-0.5">
              {activePoll.question}
            </p>
          )}
        </div>
        {isClosed && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup Hasil Kuis"
            className="w-6 h-6 rounded-lg flex items-center justify-center text-[#526075] hover:bg-[#F3F5F8] cursor-pointer shrink-0"
          >
            <XIcon size={14} />
          </button>
        )}
      </div>

      {!isClosed ? (
        <div className="grid grid-cols-2 gap-2">
          {activePoll.options.map((opt) => {
            const selected = myVote === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onVote?.(opt.id)}
                className={`h-10 px-3 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  selected
                    ? 'bg-[#0052FF] text-white'
                    : 'bg-[#F3F5F8] text-[#121824] hover:bg-[#E2E8F0]'
                }`}
              >
                {selected && <CheckIcon size={14} />}
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {activePoll.options.map((opt) => {
            const count = voteEntries.filter((v) => v.optionId === opt.id).length;
            const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            const selected = myVote === opt.id;
            return (
              <div key={opt.id} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className={`font-bold truncate ${selected ? 'text-[#0052FF]' : 'text-[#121824]'}`}>
                    {opt.label}
                  </span>
                  <span className="font-mono text-[#526075] tabular-nums shrink-0 ml-2">
                    {pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F3F5F8] overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      selected ? 'bg-[#0052FF]' : 'bg-[#94A3B8]'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
