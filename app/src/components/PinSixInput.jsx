import { useRef } from 'react';

export function generateRandomPin6() {
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += String(Math.floor(Math.random() * 10));
  }
  return out;
}

export default function PinSixInput({
  value = '',
  onChange,
  autoFocus = false,
  disabled = false,
  onComplete,
}) {
  const inputsRef = useRef([]);
  const digits = String(value || '')
    .replace(/\D/g, '')
    .slice(0, 6)
    .padEnd(6, ' ')
    .split('')
    .map((ch) => (ch === ' ' ? '' : ch));

  const updateAt = (nextArr) => {
    const joined = nextArr.join('').replace(/\D/g, '').slice(0, 6);
    onChange?.(joined);
    if (joined.length === 6) {
      onComplete?.(joined);
    }
  };

  const handleChange = (idx, raw) => {
    const clean = String(raw || '').replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      updateAt(next);
      return;
    }
    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < clean.length && idx + i < 6; i += 1) {
        next[idx + i] = clean[i];
      }
      updateAt(next);
      const focusIdx = Math.min(5, idx + clean.length);
      inputsRef.current[focusIdx]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    updateAt(next);
    if (idx < 5) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    e.stopPropagation();
    if (e.key === 'Backspace') {
      if (digits[idx]) {
        const next = [...digits];
        next[idx] = '';
        updateAt(next);
      } else if (idx > 0) {
        const next = [...digits];
        next[idx - 1] = '';
        updateAt(next);
        inputsRef.current[idx - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      e.preventDefault();
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = pasted.padEnd(6, ' ').split('').map((ch) => (ch === ' ' ? '' : ch));
    updateAt(next);
    inputsRef.current[Math.min(5, pasted.length)]?.focus();
  };

  return (
    <div className="grid grid-cols-6 gap-2" onPaste={handlePaste}>
      {digits.map((d, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          disabled={disabled}
          autoFocus={autoFocus && idx === 0}
          value={d}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`Digit PIN ${idx + 1}`}
          className="h-12 w-full rounded-xl bg-[#F3F5F8] text-center font-mono text-[20px] font-bold text-[#121824] outline-none transition focus:bg-white focus:ring-2 focus:ring-[#0052FF] disabled:opacity-50"
        />
      ))}
    </div>
  );
}
