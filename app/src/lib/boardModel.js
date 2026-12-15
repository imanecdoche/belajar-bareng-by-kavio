export const BOARD_WIDTH = 1920;
export const BOARD_HEIGHT = 1080;

export const GRAMMAR_ROLES = [
  {
    key: '1',
    id: 'subject',
    label: 'Subject',
    darkColor: '#00D2FF',
    lightColor: '#0052FF',
    darkBg: 'rgba(0, 210, 255, 0.14)',
    lightBg: 'rgba(0, 82, 255, 0.10)',
  },
  {
    key: '2',
    id: 'helper',
    label: 'Helper / BE',
    darkColor: '#F87171',
    lightColor: '#DC2626',
    darkBg: 'rgba(248, 113, 113, 0.14)',
    lightBg: 'rgba(220, 38, 38, 0.10)',
  },
  {
    key: '3',
    id: 'verb',
    label: 'Verb',
    darkColor: '#34D399',
    lightColor: '#059669',
    darkBg: 'rgba(52, 211, 153, 0.14)',
    lightBg: 'rgba(5, 150, 105, 0.10)',
  },
  {
    key: '4',
    id: 'object',
    label: 'Object / Time',
    darkColor: '#FBBF24',
    lightColor: '#D97706',
    darkBg: 'rgba(251, 191, 36, 0.14)',
    lightBg: 'rgba(217, 119, 6, 0.10)',
  },
  {
    key: '0',
    id: 'neutral',
    label: 'Netral',
    darkColor: '#F4F7FA',
    lightColor: '#121824',
    darkBg: 'rgba(244, 247, 250, 0.08)',
    lightBg: 'rgba(18, 24, 36, 0.07)',
  },
];

export function getRoleTheme(roleId = 'neutral', boardTheme = 'light') {
  const found = GRAMMAR_ROLES.find((r) => r.id === roleId) || GRAMMAR_ROLES[4];
  const isDark = boardTheme === 'dark';
  return {
    ...found,
    color: isDark ? found.darkColor : found.lightColor,
    bg: isDark ? found.darkBg : found.lightBg,
  };
}

export function createEmptySlide(index = 1) {
  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Halaman ${index}`,
    items: [],
  };
}

export function createInitialSnapshot() {
  return {
    slides: [createEmptySlide(1)],
    activeSlideIndex: 0,
    boardTheme: 'light',
    showGrid: true,
  };
}

export function makeItemId(prefix = 'item') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Smooth mouse/pen points into a quadratic Bezier SVG path string.
 */
export function pointsToSmoothSvgPath(points = []) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${(p.y + 0.1).toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export async function compressImageFileToDataUrl(file, maxDim = 1200) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = dataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  return {
    src: canvas.toDataURL('image/jpeg', 0.82),
    width: Math.min(820, w),
    height: Math.round((Math.min(820, w) / w) * h),
  };
}
