import { useMemo } from 'react';
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  getRoleTheme,
  pointsToSmoothSvgPath,
} from '../lib/boardModel';
import {
  resolveFontCss,
  plainTextToHtml,
  hydrateRichHtmlWithBlanks,
} from '../lib/richTextEditor';
import {
  getTrianglePoints,
  getStarPoints,
  getArrowHeadPath,
  mapBlendMode,
  getConnectorCurve,
} from '../lib/boardGeometry';
import { analyzeSentenceRoles } from '../lib/grammarEngine';

/**
 * Generates a radial optical barrel-distortion displacement map (PNG data URL).
 * Center (r < 0.62) is neutral (128,128) so text in the middle stays razor sharp;
 * outer rim (0.62 <= r <= 1.0) smoothly bends pixels radially like a real convex glass edge.
 */
function buildLensDisplacementMap(size = 128) {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const half = size / 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const r = Math.hypot(nx, ny);
      let dx = 0;
      let dy = 0;
      if (r > 0.6 && r <= 1.0) {
        const edgeT = (r - 0.6) / 0.4; // 0 at inner ring -> 1 at rim
        const bend = Math.pow(edgeT, 2.2);
        const ux = nx / r;
        const uy = ny / r;
        dx = ux * bend;
        dy = uy * bend;
      }
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(Math.max(0, Math.min(255, 128 + dx * 127)));
      data[idx + 1] = Math.round(Math.max(0, Math.min(255, 128 + dy * 127)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

export default function MagnifierLens({
  point,
  zoom = 2.2,
  stageScale = 1,
  items = [],
  boardTheme = 'light',
  showGrid = true,
  blankStates = {},
  selfPeerId = null,
}) {
  const displacementMapUrl = useMemo(() => buildLensDisplacementMap(128), []);

  if (!point) return null;

  const isDark = boardTheme === 'dark';
  const boardBg = isDark ? '#121824' : '#FFFFFF';
  const gridDotColor = isDark ? 'rgba(244, 247, 250, 0.12)' : 'rgba(18, 24, 36, 0.12)';
  const lensDiameterPx = 264;
  const invScale = 1 / Math.max(0.25, stageScale);
  const lensBoardDiameter = lensDiameterPx * invScale;
  const lensBoardRadius = lensBoardDiameter / 2;

  const isSvgType = (t) =>
    t === 'stroke' ||
    t === 'arrow' ||
    t === 'line' ||
    t === 'rect' ||
    t === 'ellipse' ||
    t === 'triangle' ||
    t === 'star';

  const tx = lensBoardRadius - point.x * zoom;
  const ty = lensBoardRadius - point.y * zoom;

  return (
    <div
      style={{
        left: `${point.x - lensBoardRadius}px`,
        top: `${point.y - lensBoardRadius}px`,
        width: `${lensBoardDiameter}px`,
        height: `${lensBoardDiameter}px`,
        zIndex: items.length + 250,
        boxShadow:
          '0 22px 54px rgba(15, 23, 42, 0.32), 0 0 0 2px rgba(255, 255, 255, 0.92), 0 0 0 3.5px rgba(15, 23, 42, 0.14)',
      }}
      className="pointer-events-none absolute rounded-full overflow-hidden select-none"
    >
      {/* Hidden SVG Optical Refraction Filter */}
      {displacementMapUrl && (
        <svg width="0" height="0" className="absolute">
          <defs>
            <filter id="bb-magnifier-refract" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
              <feImage
                href={displacementMapUrl}
                x="0"
                y="0"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="dispMap"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale={Math.round(22 * invScale)}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      {/* Magnified & Edge-Refracted Board Content */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: boardBg,
          filter: displacementMapUrl ? 'url(#bb-magnifier-refract)' : undefined,
        }}
      >
        <div
          style={{
            width: `${BOARD_WIDTH}px`,
            height: `${BOARD_HEIGHT}px`,
            transform: `translate(${tx}px, ${ty}px) scale(${zoom})`,
            transformOrigin: '0 0',
            backgroundColor: boardBg,
            backgroundImage: showGrid
              ? `radial-gradient(${gridDotColor} 1.5px, transparent 1.5px)`
              : 'none',
            backgroundSize: '32px 32px',
          }}
          className="relative"
        >
          {/* SVG Layer (Strokes, Shapes, Lines, Arrows) */}
          <svg
            viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
            className="absolute inset-0 w-full h-full overflow-visible"
          >
            {items.filter((it) => isSvgType(it.type)).map((item) => {
              const theme = getRoleTheme(item.role, boardTheme);
              if (item.type === 'stroke') {
                return (
                  <path
                    key={item.id}
                    d={pointsToSmoothSvgPath(item.points)}
                    fill="none"
                    stroke={item.color || theme.color}
                    strokeWidth={item.width || 5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity={item.highlighter ? 0.34 : 0.96}
                  />
                );
              }
              const sw = item.strokeWidth ?? 4;
              const fill = item.fillEnabled === false ? 'none' : item.bg || theme.bg;
              const stroke = item.strokeEnabled === false || sw <= 0 ? 'none' : item.color || theme.color;
              const dash = item.dashed ? `${sw * 2.8} ${sw * 2}` : undefined;
              const commonStyle = { mixBlendMode: mapBlendMode(item.blendMode) };

              if (item.type === 'rect') {
                return (
                  <rect
                    key={item.id}
                    x={item.x}
                    y={item.y}
                    width={item.w}
                    height={item.h}
                    rx={item.borderRadius ?? 16}
                    fill={fill}
                    fillOpacity={(item.opacity ?? 1) * (item.fillOpacity ?? 1)}
                    stroke={stroke}
                    strokeOpacity={(item.opacity ?? 1) * (item.strokeOpacity ?? 1)}
                    strokeWidth={sw}
                    strokeDasharray={dash}
                    style={commonStyle}
                  />
                );
              }
              if (item.type === 'ellipse') {
                return (
                  <ellipse
                    key={item.id}
                    cx={item.x + item.w / 2}
                    cy={item.y + item.h / 2}
                    rx={Math.abs(item.w) / 2}
                    ry={Math.abs(item.h) / 2}
                    fill={fill}
                    fillOpacity={(item.opacity ?? 1) * (item.fillOpacity ?? 1)}
                    stroke={stroke}
                    strokeOpacity={(item.opacity ?? 1) * (item.strokeOpacity ?? 1)}
                    strokeWidth={sw}
                    strokeDasharray={dash}
                    style={commonStyle}
                  />
                );
              }
              if (item.type === 'triangle' || item.type === 'star') {
                const pts =
                  item.type === 'triangle'
                    ? getTrianglePoints(item.x, item.y, item.w, item.h)
                    : getStarPoints(item.x, item.y, item.w, item.h);
                const pointsStr = pts.map((p) => `${p.x},${p.y}`).join(' ');
                return (
                  <polygon
                    key={item.id}
                    points={pointsStr}
                    fill={fill}
                    fillOpacity={(item.opacity ?? 1) * (item.fillOpacity ?? 1)}
                    stroke={stroke}
                    strokeOpacity={(item.opacity ?? 1) * (item.strokeOpacity ?? 1)}
                    strokeWidth={sw}
                    strokeLinejoin="round"
                    strokeDasharray={dash}
                    style={commonStyle}
                  />
                );
              }
              if (item.type === 'line' || item.type === 'arrow') {
                if (item.strokeEnabled === false) return null;
                const lsw = item.strokeWidth ?? 5;
                if (lsw <= 0) return null;
                const curve = item.curved ? getConnectorCurve(item) : null;
                const pathD = curve
                  ? `M ${item.x1} ${item.y1} Q ${curve.cx} ${curve.cy} ${item.x2} ${item.y2}`
                  : `M ${item.x1} ${item.y1} L ${item.x2} ${item.y2}`;
                const head =
                  item.type === 'arrow'
                    ? getArrowHeadPath(
                        curve ? curve.cx : item.x1,
                        curve ? curve.cy : item.y1,
                        item.x2,
                        item.y2,
                        item.arrowSize || 22
                      )
                    : null;
                return (
                  <g
                    key={item.id}
                    opacity={(item.opacity ?? 1) * (item.strokeOpacity ?? 1)}
                    style={commonStyle}
                  >
                    <path
                      d={pathD}
                      fill="none"
                      stroke={item.color || theme.color}
                      strokeWidth={lsw}
                      strokeLinecap="round"
                      strokeDasharray={item.dashed ? `${lsw * 2.8} ${lsw * 2}` : undefined}
                    />
                    {head && (
                      <path
                        d={`M ${head[0][0]} ${head[0][1]} L ${head[1][0]} ${head[1][1]} L ${head[2][0]} ${head[2][1]}`}
                        fill="none"
                        stroke={item.color || theme.color}
                        strokeWidth={lsw}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </g>
                );
              }
              return null;
            })}
          </svg>

          {/* Images */}
          {items.filter((it) => it.type === 'image').map((item) => (
            <img
              key={item.id}
              src={item.src}
              alt=""
              style={{
                left: `${item.x}px`,
                top: `${item.y}px`,
                width: `${item.w}px`,
                height: `${item.h}px`,
                opacity: item.opacity ?? 1,
              }}
              className="absolute object-contain rounded-xl"
            />
          ))}

          {/* Blocks */}
          {items.filter((it) => it.type === 'block').map((item) => {
            const theme = getRoleTheme(item.role, boardTheme);
            return (
              <div
                key={item.id}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  backgroundColor: theme.bg,
                  borderColor: theme.color,
                }}
                className="absolute border-2 rounded-2xl px-5 py-3 min-w-[180px]"
              >
                <div style={{ color: theme.color }} className="text-[13px] font-bold uppercase">
                  {theme.label}
                </div>
                <div
                  style={{ color: isDark ? '#F4F7FA' : '#121824' }}
                  className="text-[30px] font-bold leading-tight mt-0.5"
                >
                  {item.text}
                </div>
              </div>
            );
          })}

          {/* Text Items (including Grammar Role annotations) */}
          {items.filter((it) => it.type === 'text').map((item) => {
            const theme = getRoleTheme(item.role, boardTheme);
            const textColor = item.color || (item.role === 'neutral' ? (isDark ? '#F4F7FA' : '#121824') : theme.color);
            const textSize = item.fontSize || 36;
            const resizeMode = item.resizeMode || 'auto-width';
            const align = item.textAlign || 'left';
            const roleFontSize = Math.max(10, Math.round(textSize * 0.34));
            const roleGap = Math.max(3, Math.round(textSize * 0.1));
            const justifyClass =
              align === 'center'
                ? 'justify-center'
                : align === 'right'
                ? 'justify-end'
                : align === 'justify'
                ? 'justify-between'
                : 'justify-start';

            return (
              <div
                key={item.id}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  color: textColor,
                  fontFamily: resolveFontCss(item.fontFamily || 'sans'),
                  fontWeight: item.fontWeight || 600,
                  fontSize: `${textSize}px`,
                  textAlign: align,
                  opacity: item.opacity ?? 1,
                  mixBlendMode: item.blendMode || 'normal',
                  width: resizeMode === 'auto-width' ? 'max-content' : `${item.boxWidth || 360}px`,
                  maxWidth: resizeMode === 'auto-width' ? '1600px' : undefined,
                  height: resizeMode === 'fixed' && item.boxHeight ? `${item.boxHeight}px` : 'auto',
                }}
                className="absolute px-3 py-1.5 leading-snug"
              >
                {item.showGrammarRoles ? (
                  <div className="flex flex-col gap-2">
                    {analyzeSentenceRoles(item.text || '').map((lineSegs, lIdx) => (
                      <div key={lIdx} className={`flex flex-wrap items-start gap-x-[0.3em] gap-y-2 ${justifyClass}`}>
                        {lineSegs.map((seg, sIdx) =>
                          seg.role ? (
                            <span key={sIdx} className="inline-flex flex-col items-center">
                              <span className="border-b-2 border-[#16A34A] pb-[0.06em] leading-snug">
                                {seg.text}
                              </span>
                              <span
                                style={{
                                  fontSize: `${roleFontSize}px`,
                                  marginTop: `${roleGap}px`,
                                }}
                                className="font-sans font-bold text-[#15803D] leading-none whitespace-nowrap"
                              >
                                {seg.role}
                              </span>
                            </span>
                          ) : (
                            <span key={sIdx} className="leading-snug">
                              {seg.text}
                            </span>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`bb-richtext ${resizeMode === 'fixed' ? 'h-full overflow-hidden' : ''}`}
                    dangerouslySetInnerHTML={{
                      __html: hydrateRichHtmlWithBlanks(
                        item.html || plainTextToHtml(item.text),
                        blankStates,
                        { isTeacher: true, selfPeerId }
                      ),
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Chromatic Edge Diffraction + Optical Glass Bevel & Specular Sheen */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 26%, rgba(255,255,255,0) 56%, rgba(14,165,233,0.07) 84%, rgba(239,68,68,0.07) 92%, rgba(15,23,42,0.16) 100%)',
          boxShadow:
            'inset 0 0 20px rgba(255, 255, 255, 0.58), inset 0 3px 8px rgba(255, 255, 255, 0.72), inset 0 -10px 22px rgba(15, 23, 42, 0.14), inset 2px 0 8px rgba(56, 189, 248, 0.18), inset -2px 0 8px rgba(244, 63, 94, 0.14)',
        }}
      />

      {/* Crisp Curved Glass Specular Arc */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        <path
          d="M 18 34 A 38 38 0 0 1 46 14"
          fill="none"
          stroke="rgba(255,255,255,0.62)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
