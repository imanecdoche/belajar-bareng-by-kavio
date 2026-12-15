import {
  EyeIcon,
  EyeOffIcon,
  SendToBackIcon,
  BringToFrontIcon,
  LayerDownIcon,
  LayerUpIcon,
  FlipHorizontalIcon,
  XIcon,
  AlignLeftIcon,
  AlignCenterHIcon,
  AlignRightIcon,
  AlignTopIcon,
  AlignCenterVIcon,
  AlignBottomIcon,
  DistributeHIcon,
  DistributeVIcon,
  TextAutoWidthIcon,
  TextAutoHeightIcon,
  TextFixedSizeIcon,
  TextAlignLeftIcon,
  TextAlignCenterIcon,
  TextAlignRightIcon,
  TextAlignJustifyIcon,
} from './icons';
import { TEXT_PRESETS, FONT_FAMILIES, FONT_WEIGHTS } from '../lib/richTextEditor';

const BLEND_MODES = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'color-burn', label: 'Color Burn' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
];

const COLOR_PRESETS = [
  '#FFFFFF',
  '#F1F5F9',
  '#121824',
  '#0052FF',
  '#D97706',
  '#059669',
  '#DC2626',
  '#7C3AED',
];

const TYPE_LABELS = {
  rect: 'Rectangle',
  ellipse: 'Ellipse',
  triangle: 'Polygon',
  star: 'Star',
  line: 'Line',
  arrow: 'Arrow',
  text: 'Teks',
  image: 'Gambar',
};

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function normalizeHex(raw, fallback) {
  const cleaned = String(raw || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) return `#${cleaned.toUpperCase()}`;
  return fallback;
}

export default function ShapePropertiesPanel({
  mode = 'shape',
  activeType,
  selectedCount = 0,
  values,
  hasSelection = false,
  side = 'right',
  onToggleSide,
  onCollapse,
  onChange,
  onTextChange,
  onReorderLayer,
  onAlign,
  onDistribute,
}) {
  const isShape =
    activeType === 'rect' ||
    activeType === 'ellipse' ||
    activeType === 'triangle' ||
    activeType === 'star';
  const isLineLike = activeType === 'line' || activeType === 'arrow';
  const isText = mode === 'text';
  const isImage = mode === 'image';
  const isMulti = mode === 'multi';

  const opacityPct = Math.round((values.opacity ?? 1) * 100);
  const fillOpacityPct = Math.round((values.fillOpacity ?? 1) * 100);
  const strokeOpacityPct = Math.round((values.strokeOpacity ?? 1) * 100);
  const fillHex = normalizeHex(values.fillColor, '#F1F5F9');
  const strokeHex = normalizeHex(values.strokeColor, '#121824');
  const textHex = normalizeHex(values.textColor, '#121824');
  const strokeWidth = isLineLike ? (values.lineStrokeWidth ?? 5) : (values.strokeWidth ?? 4);

  const handleHexInput = (key, raw) => {
    const trimmed = raw.trim();
    if (/^#?[0-9A-Fa-f]{6}$/.test(trimmed)) {
      onChange({ [key]: trimmed.startsWith('#') ? trimmed.toUpperCase() : `#${trimmed.toUpperCase()}` });
    }
  };

  const title = isMulti
    ? `${selectedCount} Elemen`
    : TYPE_LABELS[activeType] || 'Properties';

  return (
    <aside
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="w-[260px] bg-white shadow-[0_8px_28px_rgba(18,24,36,0.14)] rounded-2xl overflow-hidden select-none text-[#121824] flex flex-col max-h-[calc(100vh-140px)]"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-black/6 shrink-0">
        <span className="text-[12px] font-bold tracking-tight text-[#121824]">
          {title}
        </span>
        <div className="flex items-center gap-0.5">
          {onToggleSide && (
            <button
              type="button"
              onClick={onToggleSide}
              title={side === 'right' ? 'Pindah ke Kiri' : 'Pindah ke Kanan'}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 hover:text-[#121824] cursor-pointer transition"
            >
              <FlipHorizontalIcon size={14} />
            </button>
          )}
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="Sembunyikan Panel (Ctrl+\)"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 hover:text-[#121824] cursor-pointer transition"
            >
              <XIcon size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="overflow-y-auto no-scrollbar">
        {/* Layer Order Row */}
        {hasSelection && (
          <div className="px-3.5 py-2 flex items-center justify-between border-b border-black/6">
            <span className="text-[11px] font-semibold text-[#526075]">Layer</span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onReorderLayer?.('back')}
                title="Send to Back (Ctrl+[)"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 hover:text-[#121824] cursor-pointer transition"
              >
                <SendToBackIcon size={14} />
              </button>
              <button
                type="button"
                onClick={() => onReorderLayer?.('backward')}
                title="Send Backward (Ctrl+Alt+[)"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 hover:text-[#121824] cursor-pointer transition"
              >
                <LayerDownIcon size={14} />
              </button>
              <button
                type="button"
                onClick={() => onReorderLayer?.('forward')}
                title="Bring Forward (Ctrl+Alt+])"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 hover:text-[#121824] cursor-pointer transition"
              >
                <LayerUpIcon size={14} />
              </button>
              <button
                type="button"
                onClick={() => onReorderLayer?.('front')}
                title="Bring to Front (Ctrl+])"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 hover:text-[#121824] cursor-pointer transition"
              >
                <BringToFrontIcon size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Multi-Select Alignment & Distribute */}
        {isMulti && (
          <div className="px-3.5 py-2.5 space-y-2 border-b border-black/6">
            <div className="text-[11px] font-semibold text-[#526075]">Position</div>
            <div className="flex items-center justify-between gap-0.5">
              {[
                { m: 'left', title: 'Rata Kiri', Icon: AlignLeftIcon },
                { m: 'center-h', title: 'Rata Tengah H', Icon: AlignCenterHIcon },
                { m: 'right', title: 'Rata Kanan', Icon: AlignRightIcon },
                { m: 'top', title: 'Rata Atas', Icon: AlignTopIcon },
                { m: 'center-v', title: 'Rata Tengah V', Icon: AlignCenterVIcon },
                { m: 'bottom', title: 'Rata Bawah', Icon: AlignBottomIcon },
              ].map(({ m, title: t, Icon }) => (
                <button
                  key={m}
                  type="button"
                  title={t}
                  onClick={() => onAlign?.(m)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                >
                  <Icon size={15} />
                </button>
              ))}
              <button
                type="button"
                disabled={selectedCount < 3}
                title="Distribusi Horizontal"
                onClick={() => onDistribute?.('h')}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <DistributeHIcon size={15} />
              </button>
              <button
                type="button"
                disabled={selectedCount < 3}
                title="Distribusi Vertikal"
                onClick={() => onDistribute?.('v')}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <DistributeVIcon size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Position X / Y / W / H */}
        {hasSelection && (isShape || isImage || isText) && (
          <div className="px-3.5 py-2.5 space-y-2 border-b border-black/6">
            <div className="text-[11px] font-semibold text-[#526075]">Position &amp; Size</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2.5 h-8 text-[12px]">
                <span className="text-[#526075] text-[11px]">X</span>
                <input
                  type="number"
                  value={Math.round(values.x ?? 0)}
                  onChange={(e) => onChange({ x: Number(e.target.value) || 0 })}
                  className="w-14 bg-transparent text-right font-mono font-semibold text-[12px] outline-none"
                />
              </label>
              <label className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2.5 h-8 text-[12px]">
                <span className="text-[#526075] text-[11px]">Y</span>
                <input
                  type="number"
                  value={Math.round(values.y ?? 0)}
                  onChange={(e) => onChange({ y: Number(e.target.value) || 0 })}
                  className="w-14 bg-transparent text-right font-mono font-semibold text-[12px] outline-none"
                />
              </label>
              {(isShape || isImage) && (
                <>
                  <label className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2.5 h-8 text-[12px]">
                    <span className="text-[#526075] text-[11px]">W</span>
                    <input
                      type="number"
                      min={16}
                      value={Math.round(values.w ?? 100)}
                      onChange={(e) => onChange({ w: Math.max(16, Number(e.target.value) || 16) })}
                      className="w-14 bg-transparent text-right font-mono font-semibold text-[12px] outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2.5 h-8 text-[12px]">
                    <span className="text-[#526075] text-[11px]">H</span>
                    <input
                      type="number"
                      min={16}
                      value={Math.round(values.h ?? 100)}
                      onChange={(e) => onChange({ h: Math.max(16, Number(e.target.value) || 16) })}
                      className="w-14 bg-transparent text-right font-mono font-semibold text-[12px] outline-none"
                    />
                  </label>
                </>
              )}
            </div>
          </div>
        )}

        {/* Appearance */}
        <div className="px-3.5 py-2.5 space-y-2 border-b border-black/6">
          <div className="text-[11px] font-semibold text-[#526075]">Appearance</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2.5 h-8 text-[12px]">
              <span className="text-[#526075] text-[11px]">Opacity</span>
              <div className="flex items-center gap-0.5">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={opacityPct}
                  onChange={(e) =>
                    onChange({ opacity: clamp(Number(e.target.value) || 0, 0, 100) / 100 })
                  }
                  className="w-9 bg-transparent text-right font-mono font-semibold text-[12px] outline-none"
                />
                <span className="text-[#526075] text-[11px]">%</span>
              </div>
            </label>
            {activeType === 'rect' || isImage ? (
              <label className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2.5 h-8 text-[12px]">
                <span className="text-[#526075] text-[11px]">Radius</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={values.borderRadius ?? (isImage ? 0 : 16)}
                  onChange={(e) =>
                    onChange({ borderRadius: clamp(Number(e.target.value) || 0, 0, 120) })
                  }
                  className="w-10 bg-transparent text-right font-mono font-semibold text-[12px] outline-none"
                />
              </label>
            ) : (
              <div />
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#526075] shrink-0">Blend</span>
            <select
              value={values.blendMode || 'normal'}
              onChange={(e) => onChange({ blendMode: e.target.value })}
              className="flex-1 h-8 bg-[#F3F5F8] rounded-lg px-2 text-[12px] font-medium text-[#121824] outline-none cursor-pointer"
            >
              {BLEND_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Typography (Text only) */}
        {isText && (
          <div className="px-3.5 py-2.5 space-y-2.5">
            <div className="text-[11px] font-semibold text-[#526075]">Typography</div>
            <div className="grid grid-cols-4 gap-1 bg-[#F3F5F8] rounded-lg p-0.5">
              {TEXT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    onTextChange?.({
                      preset: p.id,
                      fontSize: p.fontSize,
                      fontWeight: p.fontWeight,
                    })
                  }
                  className={`h-7 rounded-md text-[11px] font-bold cursor-pointer transition ${
                    values.preset === p.id
                      ? 'bg-white text-[#121824] shadow-sm'
                      : 'text-[#526075]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1 bg-[#F3F5F8] rounded-lg p-0.5">
              {FONT_FAMILIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onTextChange?.({ fontFamily: f.id })}
                  className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                    values.fontFamily === f.id
                      ? 'bg-white text-[#121824] shadow-sm'
                      : 'text-[#526075]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 grid grid-cols-4 gap-0.5 bg-[#F3F5F8] rounded-lg p-0.5">
                {FONT_WEIGHTS.map((w) => (
                  <button
                    key={w.value}
                    type="button"
                    title={w.title}
                    onClick={() => onTextChange?.({ fontWeight: w.value, preset: '' })}
                    className={`h-7 rounded-md text-[11px] font-bold cursor-pointer transition ${
                      values.fontWeight === w.value
                        ? 'bg-white text-[#121824] shadow-sm'
                        : 'text-[#526075]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-1.5 h-8 w-[84px]">
                <button
                  type="button"
                  onClick={() =>
                    onTextChange?.({ fontSize: clamp((values.fontSize || 36) - 4, 16, 144) })
                  }
                  className="w-5 h-5 rounded flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer font-bold"
                >
                  -
                </button>
                <span className="font-mono text-[11px] font-semibold tabular-nums">
                  {values.fontSize || 36}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onTextChange?.({ fontSize: clamp((values.fontSize || 36) + 4, 16, 144) })
                  }
                  className="w-5 h-5 rounded flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer font-bold"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#526075]">Box Mode</span>
              <div className="flex items-center gap-0.5 bg-[#F3F5F8] rounded-lg p-0.5">
                {[
                  { id: 'auto-width', title: 'Auto Width', Icon: TextAutoWidthIcon },
                  { id: 'auto-height', title: 'Auto Height', Icon: TextAutoHeightIcon },
                  { id: 'fixed', title: 'Fixed Size', Icon: TextFixedSizeIcon },
                ].map(({ id, title: t, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    title={t}
                    onClick={() => onTextChange?.({ resizeMode: id })}
                    className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer transition ${
                      (values.resizeMode || 'auto-width') === id
                        ? 'bg-white text-[#121824] shadow-sm'
                        : 'text-[#526075]'
                    }`}
                  >
                    <Icon size={14} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#526075]">Alignment</span>
              <div className="flex items-center gap-0.5 bg-[#F3F5F8] rounded-lg p-0.5">
                {[
                  { id: 'left', title: 'Rata Kiri', Icon: TextAlignLeftIcon },
                  { id: 'center', title: 'Rata Tengah', Icon: TextAlignCenterIcon },
                  { id: 'right', title: 'Rata Kanan', Icon: TextAlignRightIcon },
                  { id: 'justify', title: 'Rata Kiri Kanan', Icon: TextAlignJustifyIcon },
                ].map(({ id, title: t, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    title={t}
                    onClick={() => onTextChange?.({ textAlign: id })}
                    className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer transition ${
                      (values.textAlign || 'left') === id
                        ? 'bg-white text-[#121824] shadow-sm'
                        : 'text-[#526075]'
                    }`}
                  >
                    <Icon size={14} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-[#F3F5F8] rounded-lg px-2 h-8">
              <input
                type="color"
                value={textHex}
                onChange={(e) => onChange({ textColor: e.target.value.toUpperCase() })}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
              />
              <input
                type="text"
                key={`text-${textHex}`}
                defaultValue={textHex.replace('#', '')}
                onBlur={(e) => handleHexInput('textColor', e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleHexInput('textColor', e.currentTarget.value);
                    e.currentTarget.blur();
                  }
                }}
                className="w-16 bg-transparent font-mono text-[11px] font-semibold uppercase outline-none"
              />
            </div>
            <div className="flex items-center justify-between pt-0.5">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={`text-preset-${hex}`}
                  type="button"
                  onClick={() => onChange({ textColor: hex })}
                  style={{ backgroundColor: hex }}
                  title={hex}
                  className={`w-4 h-4 rounded-full cursor-pointer transition ${
                    textHex === hex ? 'ring-2 ring-[#0052FF] ring-offset-1' : 'ring-1 ring-black/15'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Fill (Shapes only) */}
        {isShape && (
          <div className="px-3.5 py-2.5 space-y-2 border-b border-black/6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#526075]">Fill</span>
              <button
                type="button"
                onClick={() => onChange({ fillEnabled: values.fillEnabled === false })}
                title={values.fillEnabled === false ? 'Tampilkan Fill' : 'Sembunyikan Fill'}
                className="w-6 h-6 rounded-md flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer transition"
              >
                {values.fillEnabled === false ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
              </button>
            </div>
            <div
              className={`flex items-center gap-1.5 bg-[#F3F5F8] rounded-lg px-2 h-8 ${
                values.fillEnabled === false ? 'opacity-45' : ''
              }`}
            >
              <input
                type="color"
                value={fillHex}
                onChange={(e) =>
                  onChange({ fillColor: e.target.value.toUpperCase(), fillEnabled: true })
                }
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
              />
              <input
                type="text"
                key={`fill-${fillHex}`}
                defaultValue={fillHex.replace('#', '')}
                onBlur={(e) => handleHexInput('fillColor', e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleHexInput('fillColor', e.currentTarget.value);
                    e.currentTarget.blur();
                  }
                }}
                className="w-16 bg-transparent font-mono text-[11px] font-semibold uppercase outline-none"
              />
              <div className="ml-auto flex items-center gap-0.5">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={fillOpacityPct}
                  onChange={(e) =>
                    onChange({ fillOpacity: clamp(Number(e.target.value) || 0, 0, 100) / 100 })
                  }
                  className="w-8 bg-transparent text-right font-mono text-[11px] font-semibold outline-none"
                />
                <span className="text-[#526075] text-[10px]">%</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={`fill-preset-${hex}`}
                  type="button"
                  onClick={() => onChange({ fillColor: hex, fillEnabled: true })}
                  style={{ backgroundColor: hex }}
                  title={hex}
                  className={`w-4 h-4 rounded-full cursor-pointer transition ${
                    fillHex === hex ? 'ring-2 ring-[#0052FF] ring-offset-1' : 'ring-1 ring-black/15'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Stroke (Shapes, Line, Arrow) */}
        {(isShape || isLineLike) && (
          <div className="px-3.5 py-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#526075]">Stroke</span>
              {isShape && (
                <button
                  type="button"
                  onClick={() => onChange({ strokeEnabled: values.strokeEnabled === false })}
                  title={values.strokeEnabled === false ? 'Tampilkan Stroke' : 'Sembunyikan Stroke'}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer transition"
                >
                  {values.strokeEnabled === false ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
                </button>
              )}
            </div>
            <div
              className={`flex items-center gap-1.5 bg-[#F3F5F8] rounded-lg px-2 h-8 ${
                values.strokeEnabled === false ? 'opacity-45' : ''
              }`}
            >
              <input
                type="color"
                value={strokeHex}
                onChange={(e) =>
                  onChange({ strokeColor: e.target.value.toUpperCase(), strokeEnabled: true })
                }
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
              />
              <input
                type="text"
                key={`stroke-${strokeHex}`}
                defaultValue={strokeHex.replace('#', '')}
                onBlur={(e) => handleHexInput('strokeColor', e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleHexInput('strokeColor', e.currentTarget.value);
                    e.currentTarget.blur();
                  }
                }}
                className="w-16 bg-transparent font-mono text-[11px] font-semibold uppercase outline-none"
              />
              <div className="ml-auto flex items-center gap-0.5">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={strokeOpacityPct}
                  onChange={(e) =>
                    onChange({ strokeOpacity: clamp(Number(e.target.value) || 0, 0, 100) / 100 })
                  }
                  className="w-8 bg-transparent text-right font-mono text-[11px] font-semibold outline-none"
                />
                <span className="text-[#526075] text-[10px]">%</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={`stroke-preset-${hex}`}
                  type="button"
                  onClick={() => onChange({ strokeColor: hex, strokeEnabled: true })}
                  style={{ backgroundColor: hex }}
                  title={hex}
                  className={`w-4 h-4 rounded-full cursor-pointer transition ${
                    strokeHex === hex ? 'ring-2 ring-[#0052FF] ring-offset-1' : 'ring-1 ring-black/15'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <div className="flex-1 flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2 h-8">
                <button
                  type="button"
                  onClick={() => {
                    const next = clamp(strokeWidth - 1, 0, 24);
                    onChange(isLineLike ? { lineStrokeWidth: next } : { strokeWidth: next });
                  }}
                  className="w-5 h-5 rounded flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer font-bold"
                >
                  -
                </button>
                <span className="font-mono text-[11px] font-semibold tabular-nums">
                  {strokeWidth}px
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = clamp(strokeWidth + 1, 0, 24);
                    onChange(isLineLike ? { lineStrokeWidth: next } : { strokeWidth: next });
                  }}
                  className="w-5 h-5 rounded flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer font-bold"
                >
                  +
                </button>
              </div>
              <div className="flex items-center bg-[#F3F5F8] rounded-lg p-0.5 h-8">
                <button
                  type="button"
                  onClick={() => onChange({ dashed: false })}
                  className={`px-2 h-7 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                    !values.dashed ? 'bg-white text-[#121824] shadow-sm' : 'text-[#526075]'
                  }`}
                >
                  Solid
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ dashed: true })}
                  className={`px-2 h-7 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                    values.dashed ? 'bg-white text-[#121824] shadow-sm' : 'text-[#526075]'
                  }`}
                >
                  Dash
                </button>
              </div>
            </div>

            {isLineLike && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-[#526075] shrink-0">Konektor</span>
                <div className="flex items-center bg-[#F3F5F8] rounded-lg p-0.5 h-8">
                  <button
                    type="button"
                    onClick={() => onChange({ curved: false })}
                    className={`px-2.5 h-7 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                      !values.curved ? 'bg-white text-[#121824] shadow-sm' : 'text-[#526075]'
                    }`}
                  >
                    Lurus
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ curved: true })}
                    className={`px-2.5 h-7 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                      values.curved ? 'bg-white text-[#121824] shadow-sm' : 'text-[#526075]'
                    }`}
                  >
                    Lengkung
                  </button>
                </div>
              </div>
            )}

            {activeType === 'arrow' && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-[#526075] shrink-0">Kepala Panah</span>
                <div className="flex items-center justify-between bg-[#F3F5F8] rounded-lg px-2 h-8 w-[112px]">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ arrowSize: clamp((values.arrowSize ?? 22) - 2, 12, 48) })
                    }
                    className="w-5 h-5 rounded flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer font-bold"
                  >
                    -
                  </button>
                  <span className="font-mono text-[11px] font-semibold tabular-nums">
                    {values.arrowSize ?? 22}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ arrowSize: clamp((values.arrowSize ?? 22) + 2, 12, 48) })
                    }
                    className="w-5 h-5 rounded flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
