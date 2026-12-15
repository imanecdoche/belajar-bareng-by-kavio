let sharedCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playToneSequence(notes) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    notes.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.11, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export function playJoinSound() {
  playToneSequence([
    { freq: 587.33, start: 0, duration: 0.12 }, // D5
    { freq: 880.0, start: 0.1, duration: 0.16 }, // A5
  ]);
}

export function playLeaveSound() {
  playToneSequence([
    { freq: 659.25, start: 0, duration: 0.11 }, // E5
    { freq: 440.0, start: 0.1, duration: 0.15 }, // A4
  ]);
}

export function playHandRaiseSound() {
  playToneSequence([
    { freq: 783.99, start: 0, duration: 0.09 }, // G5
    { freq: 987.77, start: 0.08, duration: 0.09 }, // B5
    { freq: 1174.66, start: 0.16, duration: 0.15 }, // D6
  ]);
}

export function playCorrectSound() {
  playToneSequence([
    { freq: 523.25, start: 0, duration: 0.1 }, // C5
    { freq: 783.99, start: 0.09, duration: 0.18 }, // G5
  ]);
}

export function playRetrySound() {
  playToneSequence([
    { freq: 329.63, start: 0, duration: 0.11 }, // E4
    { freq: 261.63, start: 0.1, duration: 0.16 }, // C4
  ]);
}

export function playChatSound() {
  playToneSequence([
    { freq: 698.46, start: 0, duration: 0.08, volume: 0.08 }, // F5 soft pop
    { freq: 880.0, start: 0.06, duration: 0.1, volume: 0.06 }, // A5
  ]);
}

export function formatDuration(startedAt, now = Date.now()) {
  if (!startedAt) return '00:00';
  const totalSec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}
