import { useState, useEffect, useRef } from 'react';
import { XIcon, SendIcon, PlusIcon } from './icons';

function formatTime(ts) {
  try {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

export default function ChatPanel({
  messages = [],
  selfPeerId = null,
  isTeacher = false,
  chatDisabled = false,
  onSendMessage,
  onPinToBoard,
  onClose,
  className = '',
}) {
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    onSendMessage?.(clean);
    setDraft('');
    inputRef.current?.focus();
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`w-[300px] max-w-[calc(100vw-88px)] h-[360px] max-h-[calc(100vh-110px)] bg-white rounded-2xl shadow-[0_14px_40px_rgba(18,24,36,0.18)] flex flex-col overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between bg-[#F7F9FC]">
        <span className="text-[13px] font-bold text-[#121824]">Chat Kelas</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Chat"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer transition"
        >
          <XIcon size={15} />
        </button>
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center px-4">
            <p className="text-[12px] text-[#7B8798]">
              Belum ada pesan. Mulai obrolan kelas di sini.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isSelf = Boolean(selfPeerId && m.peerId === selfPeerId);
            const isHost = m.role === 'server';
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-0.5 px-1">
                  <span
                    className={`text-[10.5px] font-semibold ${
                      isHost ? 'text-[#0052FF]' : 'text-[#526075]'
                    }`}
                  >
                    {isSelf ? 'Anda' : m.name}
                  </span>
                  <span className="text-[10px] text-[#94A3B8] tabular-nums">
                    {formatTime(m.ts)}
                  </span>
                </div>
                <div className="group flex items-end gap-1 max-w-[88%]">
                  <div
                    className={`px-3 py-2 rounded-2xl text-[12.5px] leading-relaxed break-words whitespace-pre-wrap ${
                      isSelf
                        ? 'bg-[#0052FF] text-white rounded-br-md'
                        : isHost
                        ? 'bg-[#EEF4FF] text-[#121824] rounded-bl-md'
                        : 'bg-[#F3F5F8] text-[#121824] rounded-bl-md'
                    }`}
                  >
                    {m.text}
                  </div>
                  {isTeacher && onPinToBoard && (
                    <button
                      type="button"
                      onClick={() => onPinToBoard(m.text)}
                      title="Taruh ke Papan"
                      aria-label="Taruh ke Papan"
                      className="w-6 h-6 rounded-lg bg-[#F3F5F8] hover:bg-[#EEF4FF] text-[#526075] hover:text-[#0052FF] flex items-center justify-center shrink-0 opacity-70 group-hover:opacity-100 cursor-pointer transition"
                    >
                      <PlusIcon size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      {chatDisabled && !isTeacher ? (
        <div className="px-4 py-3 bg-[#F7F9FC] text-center">
          <p className="text-[12px] font-medium text-[#64748B]">
            Chat sedang ditutup oleh guru
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-2.5 bg-[#F7F9FC] flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder="Ketik pesan..."
            maxLength={1000}
            className="flex-1 h-9 px-3 rounded-xl bg-white text-[12.5px] text-[#121824] placeholder:text-[#94A3B8] outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Kirim Pesan"
            className="w-9 h-9 rounded-xl bg-[#0052FF] text-white flex items-center justify-center disabled:opacity-40 hover:bg-[#0044D6] cursor-pointer transition shrink-0"
          >
            <SendIcon size={15} />
          </button>
        </form>
      )}
    </div>
  );
}
