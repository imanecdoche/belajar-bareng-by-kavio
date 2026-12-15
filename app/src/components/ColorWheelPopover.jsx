import { useEffect, useRef, useState } from 'react';

function hslToHex(h, s, l) {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function hexToHsl(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { h: 220, s: 100, l: 50 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export default function ColorWheelPopover({ value = '#0052FF', onChange, onClose }) {
  const initial = hexToHsl(value);
  const [hue, setHue] = useState(initial.h);
  const [sat, setSat] = useState(initial.s);
  const [light, setLight] = useState(Math.max(15, Math.min(85, initial.l || 50)));
  const [hexDraft, setHexDraft] = useState(value.toUpperCase());
  const wheelRef = useRef(null);
  const draggingRef = useRef(false);

  const SIZE = 168;
  const RADIUS = SIZE / 2;

  useEffect(() => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(SIZE, SIZE);
    const data = img.data;
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const dx = x - RADIUS;
        const dy = y - RADIUS;
        const dist = Math.hypot(dx, dy);
        const idx = (y * SIZE + x) * 4;
        if (dist > RADIUS) {
          data[idx + 3] = 0;
          continue;
        }
        const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const sNorm = Math.min(1, dist / RADIUS);
        const lNorm = light / 100;
        const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
        const xx = c * (1 - Math.abs(((angle / 60) % 2) - 1));
        const m = lNorm - c / 2;
        let r = 0;
        let g = 0;
        let b = 0;
        if (angle < 60) [r, g, b] = [c, xx, 0];
        else if (angle < 120) [r, g, b] = [xx, c, 0];
        else if (angle < 180) [r, g, b] = [0, c, xx];
        else if (angle < 240) [r, g, b] = [0, xx, c];
        else if (angle < 300) [r, g, b] = [xx, 0, c];
        else [r, g, b] = [c, 0, xx];
        data[idx] = Math.round((r + m) * 255);
        data[idx + 1] = Math.round((g + m) * 255);
        data[idx + 2] = Math.round((b + m) * 255);
        data[idx + 3] = dist > RADIUS - 1.2 ? Math.round((RADIUS - dist) * 210) : 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [light]);

  const pickAt = (clientX, clientY) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const dist = Math.min(rect.width / 2, Math.hypot(dx, dy));
    const nextHue = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
    const nextSat = Math.round((dist / (rect.width / 2)) * 100);
    setHue(nextHue);
    setSat(nextSat);
    const nextHex = hslToHex(nextHue, nextSat, light);
    setHexDraft(nextHex);
    onChange?.(nextHex);
  };

  const markerAngle = (hue * Math.PI) / 180;
  const markerR = (sat / 100) * (RADIUS - 4);
  const markerX = RADIUS + Math.cos(markerAngle) * markerR;
  const markerY = RADIUS + Math.sin(markerAngle) * markerR;
  const currentHex = hslToHex(hue, sat, light);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="bg-white rounded-2xl p-3.5 shadow-[0_14px_40px_rgba(18,24,36,0.20)] w-[212px] space-y-3 select-none"
    >
      <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
        <canvas
          ref={wheelRef}
          width={SIZE}
          height={SIZE}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            draggingRef.current = true;
            pickAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            pickAt(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            draggingRef.current = false;
            e.currentTarget.releasePointerCapture?.(e.pointerId);
          }}
          className="rounded-full cursor-crosshair touch-none block"
        />
        <span
          style={{
            left: `${markerX}px`,
            top: `${markerY}px`,
            backgroundColor: currentHex,
            transform: 'translate(-50%, -50%)',
          }}
          className="pointer-events-none absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_1px_5px_rgba(0,0,0,0.45)]"
        />
      </div>

      {/* Custom Lightness Slider */}
      <div className="space-y-1">
        <div className="relative h-3 rounded-full overflow-hidden" style={{
          background: `linear-gradient(to right, #000000, ${hslToHex(hue, sat, 50)}, #FFFFFF)`,
        }}>
          <input
            type="range"
            min={5}
            max={95}
            value={light}
            onChange={(e) => {
              const nextL = Number(e.target.value);
              setLight(nextL);
              const nextHex = hslToHex(hue, sat, nextL);
              setHexDraft(nextHex);
              onChange?.(nextHex);
            }}
            aria-label="Kecerahan Warna"
            className="w-full h-full opacity-0 cursor-pointer absolute inset-0"
          />
          <span
            style={{ left: `${((light - 5) / 90) * 100}%`, transform: 'translate(-50%, -50%)' }}
            className="pointer-events-none absolute top-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.4)]"
          />
        </div>
      </div>

      {/* Hex Preview + Input */}
      <div className="flex items-center gap-2">
        <span
          style={{ backgroundColor: currentHex }}
          className="w-7 h-7 rounded-lg shrink-0 shadow-inner"
        />
        <input
          type="text"
          value={hexDraft}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') onClose?.();
          }}
          onChange={(e) => {
            const val = e.target.value.toUpperCase();
            setHexDraft(val);
            if (/^#[0-9A-F]{6}$/.test(val)) {
              const parsed = hexToHsl(val);
              setHue(parsed.h);
              setSat(parsed.s);
              setLight(parsed.l);
              onChange?.(val);
            }
          }}
          className="flex-1 h-7 px-2 rounded-lg bg-[#F3F5F8] font-mono text-[11.5px] font-bold text-[#121824] outline-none"
        />
      </div>
    </div>
  );
}
