import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  getRoleTheme,
  makeItemId,
} from './boardModel';
import { resolveFontCss, plainTextToHtml, sanitizeRichHtml } from './richTextEditor';

export function getTrianglePoints(x, y, w, h) {
  return [
    { x: x + w / 2, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

export function getStarPoints(x, y, w, h) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2;
  const ry = h / 2;
  const innerRx = rx * 0.42;
  const innerRy = ry * 0.42;
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rX = i % 2 === 0 ? rx : innerRx;
    const rY = i % 2 === 0 ? ry : innerRy;
    pts.push({
      x: cx + rX * Math.cos(angle),
      y: cy + rY * Math.sin(angle),
    });
  }
  return pts;
}

export function getArrowHeadPath(x1, y1, x2, y2, size = 22) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const spread = Math.PI / 6;
  const lx = x2 - size * Math.cos(angle - spread);
  const ly = y2 - size * Math.sin(angle - spread);
  const rx = x2 - size * Math.cos(angle + spread);
  const ry = y2 - size * Math.sin(angle + spread);
  return [
    [lx, ly],
    [x2, y2],
    [rx, ry],
  ];
}

export function getItemBounds(item, domMap, stageScale = 1) {
  if (!item) return { x: 0, y: 0, w: 0, h: 0, right: 0, bottom: 0, cx: 0, cy: 0 };

  if (item.type === 'text' || item.type === 'block') {
    const el = domMap?.get(item.id);
    if (el) {
      const w = el.offsetWidth || item.width || 220;
      const h = el.offsetHeight || item.height || 60;
      return {
        x: item.x,
        y: item.y,
        w,
        h,
        right: item.x + w,
        bottom: item.y + h,
        cx: item.x + w / 2,
        cy: item.y + h / 2,
      };
    }
    if (item.type === 'text') {
      const lines = String(item.text || '').split('\n');
      const maxChars = Math.max(4, ...lines.map((l) => l.length));
      const fs = item.fontSize || 36;
      const w = Math.max(140, maxChars * fs * 0.62 + 24);
      const h = Math.max(56, lines.length * fs * 1.35 + 16);
      return {
        x: item.x,
        y: item.y,
        w,
        h,
        right: item.x + w,
        bottom: item.y + h,
        cx: item.x + w / 2,
        cy: item.y + h / 2,
      };
    }
    const w = item.width || 240;
    const h = item.height || 84;
    return {
      x: item.x,
      y: item.y,
      w,
      h,
      right: item.x + w,
      bottom: item.y + h,
      cx: item.x + w / 2,
      cy: item.y + h / 2,
    };
  }

  if (item.type === 'image') {
    const w = item.width || 300;
    const h = item.height || 200;
    return {
      x: item.x,
      y: item.y,
      w,
      h,
      right: item.x + w,
      bottom: item.y + h,
      cx: item.x + w / 2,
      cy: item.y + h / 2,
    };
  }

  if (
    item.type === 'rect' ||
    item.type === 'ellipse' ||
    item.type === 'triangle' ||
    item.type === 'star'
  ) {
    const x = Math.min(item.x, item.x + item.w);
    const y = Math.min(item.y, item.y + item.h);
    const w = Math.abs(item.w);
    const h = Math.abs(item.h);
    return {
      x,
      y,
      w,
      h,
      right: x + w,
      bottom: y + h,
      cx: x + w / 2,
      cy: y + h / 2,
    };
  }

  if (item.type === 'arrow' || item.type === 'line') {
    const x = Math.min(item.x1, item.x2);
    const y = Math.min(item.y1, item.y2);
    const w = Math.max(12, Math.abs(item.x2 - item.x1));
    const h = Math.max(12, Math.abs(item.y2 - item.y1));
    return {
      x,
      y,
      w,
      h,
      right: x + w,
      bottom: y + h,
      cx: x + w / 2,
      cy: y + h / 2,
    };
  }

  if (item.type === 'stroke') {
    const pts = item.points || [];
    if (pts.length === 0) {
      return { x: 0, y: 0, w: 0, h: 0, right: 0, bottom: 0, cx: 0, cy: 0 };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = (item.width || 5) / 2;
    const x = minX - pad;
    const y = minY - pad;
    const w = Math.max(12, maxX - minX + pad * 2);
    const h = Math.max(12, maxY - minY + pad * 2);
    return {
      x,
      y,
      w,
      h,
      right: x + w,
      bottom: y + h,
      cx: x + w / 2,
      cy: y + h / 2,
    };
  }

  return { x: 0, y: 0, w: 0, h: 0, right: 0, bottom: 0, cx: 0, cy: 0 };
}

export function getCombinedBounds(items = [], domMap) {
  if (!items || items.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const it of items) {
    const b = getItemBounds(it, domMap);
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.right > maxX) maxX = b.right;
    if (b.bottom > maxY) maxY = b.bottom;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  return {
    x: minX,
    y: minY,
    w,
    h,
    right: maxX,
    bottom: maxY,
    cx: minX + w / 2,
    cy: minY + h / 2,
  };
}

export function rectsIntersect(a, b) {
  return !(
    a.right < b.x ||
    a.x > b.right ||
    a.bottom < b.y ||
    a.y > b.bottom
  );
}

export function hitTestItem(item, pt, domMap) {
  const b = getItemBounds(item, domMap);
  if (item.type === 'stroke') {
    const thresh = 18 + (item.width || 5) / 2;
    return (item.points || []).some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= thresh);
  }
  if (item.type === 'arrow' || item.type === 'line') {
    if (item.curved) {
      const { cx, cy } = getConnectorCurve(item);
      let prevX = item.x1;
      let prevY = item.y1;
      for (let i = 1; i <= 8; i += 1) {
        const u = i / 8;
        const mu = 1 - u;
        const px = mu * mu * item.x1 + 2 * mu * u * cx + u * u * item.x2;
        const py = mu * mu * item.y1 + 2 * mu * u * cy + u * u * item.y2;
        const dx = px - prevX;
        const dy = py - prevY;
        const len2 = dx * dx + dy * dy;
        const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((pt.x - prevX) * dx + (pt.y - prevY) * dy) / len2));
        if (Math.hypot(pt.x - (prevX + t * dx), pt.y - (prevY + t * dy)) <= 18) return true;
        prevX = px;
        prevY = py;
      }
      return false;
    }
    const dx = item.x2 - item.x1;
    const dy = item.y2 - item.y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(pt.x - item.x1, pt.y - item.y1) <= 16;
    const t = Math.max(0, Math.min(1, ((pt.x - item.x1) * dx + (pt.y - item.y1) * dy) / len2));
    const projX = item.x1 + t * dx;
    const projY = item.y1 + t * dy;
    return Math.hypot(pt.x - projX, pt.y - projY) <= 18;
  }
  return pt.x >= b.x - 6 && pt.x <= b.right + 6 && pt.y >= b.y - 6 && pt.y <= b.bottom + 6;
}

export const CONNECTABLE_TYPES = new Set([
  'text',
  'block',
  'rect',
  'ellipse',
  'triangle',
  'star',
  'image',
]);

export function getItemAnchorPoints(item, domMap, gap = 6) {
  const b = getItemBounds(item, domMap);
  return [
    { side: 'top', x: b.cx, y: b.y - gap },
    { side: 'right', x: b.right + gap, y: b.cy },
    { side: 'bottom', x: b.cx, y: b.bottom + gap },
    { side: 'left', x: b.x - gap, y: b.cy },
  ];
}

export function findNearestAnchor(items = [], pt, domMap, threshold = 34) {
  if (!pt) return null;
  let best = null;
  let bestDist = Infinity;

  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (!CONNECTABLE_TYPES.has(item.type)) continue;
    const b = getItemBounds(item, domMap);
    const anchors = getItemAnchorPoints(item, domMap);
    const insideExpanded =
      pt.x >= b.x - 16 && pt.x <= b.right + 16 && pt.y >= b.y - 16 && pt.y <= b.bottom + 16;

    for (const a of anchors) {
      const dist = Math.hypot(pt.x - a.x, pt.y - a.y);
      if ((dist <= threshold || insideExpanded) && dist < bestDist) {
        bestDist = dist;
        best = { itemId: item.id, side: a.side, x: a.x, y: a.y, item, anchors };
      }
    }
  }
  return best;
}

export function reconcileConnectedLines(items = [], domMap) {
  if (!Array.isArray(items) || items.length === 0) return items;
  const byId = new Map(items.map((it) => [it.id, it]));
  let changed = false;

  const next = items.map((it) => {
    if ((it.type !== 'line' && it.type !== 'arrow') || (!it.startBinding && !it.endBinding)) {
      return it;
    }
    let updated = it;
    let itemChanged = false;

    if (it.startBinding?.itemId) {
      const target = byId.get(it.startBinding.itemId);
      if (target) {
        const anchor = getItemAnchorPoints(target, domMap).find(
          (a) => a.side === it.startBinding.side
        );
        if (anchor && (Math.abs(anchor.x - updated.x1) > 0.2 || Math.abs(anchor.y - updated.y1) > 0.2)) {
          updated = { ...updated, x1: anchor.x, y1: anchor.y };
          itemChanged = true;
        }
      } else {
        const { startBinding: _sb, ...rest } = updated;
        updated = rest;
        itemChanged = true;
      }
    }

    if (it.endBinding?.itemId) {
      const target = byId.get(it.endBinding.itemId);
      if (target) {
        const anchor = getItemAnchorPoints(target, domMap).find(
          (a) => a.side === it.endBinding.side
        );
        if (anchor && (Math.abs(anchor.x - updated.x2) > 0.2 || Math.abs(anchor.y - updated.y2) > 0.2)) {
          updated = { ...updated, x2: anchor.x, y2: anchor.y };
          itemChanged = true;
        }
      } else {
        const { endBinding: _eb, ...rest } = updated;
        updated = rest;
        itemChanged = true;
      }
    }

    if (itemChanged) changed = true;
    return updated;
  });

  return changed ? next : items;
}

const SIDE_NORMALS = {
  top: [0, -1],
  right: [1, 0],
  bottom: [0, 1],
  left: [-1, 0],
};

export function getConnectorCurve(item) {
  const x1 = item.x1;
  const y1 = item.y1;
  const x2 = item.x2;
  const y2 = item.y2;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const bend = Math.min(120, Math.max(36, dist * 0.25));

  const n1 = item.startBinding?.side ? SIDE_NORMALS[item.startBinding.side] : null;
  const n2 = item.endBinding?.side ? SIDE_NORMALS[item.endBinding.side] : null;

  let cx = mx;
  let cy = my;
  if (n1 || n2) {
    const nx = (n1 ? n1[0] : 0) + (n2 ? n2[0] : 0);
    const ny = (n1 ? n1[1] : 0) + (n2 ? n2[1] : 0);
    const nLen = Math.hypot(nx, ny);
    if (nLen > 0.01) {
      cx = mx + (nx / nLen) * bend;
      cy = my + (ny / nLen) * bend;
    } else if (dist > 0.01) {
      cx = mx + (-dy / dist) * bend;
      cy = my + (dx / dist) * bend;
    }
  } else if (dist > 0.01) {
    cx = mx + (-dy / dist) * bend;
    cy = my + (dx / dist) * bend;
  }

  return {
    d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
    cx,
    cy,
  };
}

export function translateItem(item, dx, dy) {
  if (item.type === 'arrow' || item.type === 'line') {
    return {
      ...item,
      x1: item.x1 + dx,
      y1: item.y1 + dy,
      x2: item.x2 + dx,
      y2: item.y2 + dy,
    };
  }
  if (item.type === 'stroke') {
    return {
      ...item,
      points: (item.points || []).map((p) => ({ x: p.x + dx, y: p.y + dy })),
    };
  }
  return {
    ...item,
    x: item.x + dx,
    y: item.y + dy,
  };
}

export function scaleItemInBounds(item, fromBounds, toBounds) {
  const fw = Math.max(1, fromBounds.w);
  const fh = Math.max(1, fromBounds.h);
  const sx = toBounds.w / fw;
  const sy = toBounds.h / fh;
  const sMean = Math.sqrt(Math.max(0.01, sx * sy));
  const mapX = (x) => toBounds.x + (x - fromBounds.x) * sx;
  const mapY = (y) => toBounds.y + (y - fromBounds.y) * sy;

  if (item.type === 'stroke') {
    return {
      ...item,
      points: (item.points || []).map((p) => ({
        x: mapX(p.x),
        y: mapY(p.y),
      })),
      width: Math.max(1, Math.round((item.width || 5) * sMean)),
    };
  }
  if (item.type === 'line' || item.type === 'arrow') {
    return {
      ...item,
      x1: Math.round(mapX(item.x1)),
      y1: Math.round(mapY(item.y1)),
      x2: Math.round(mapX(item.x2)),
      y2: Math.round(mapY(item.y2)),
      ...(item.curveOffset !== undefined
        ? { curveOffset: Math.round(item.curveOffset * sMean) }
        : {}),
    };
  }
  if (
    item.type === 'rect' ||
    item.type === 'ellipse' ||
    item.type === 'triangle' ||
    item.type === 'star' ||
    item.type === 'image'
  ) {
    return {
      ...item,
      x: Math.round(mapX(item.x)),
      y: Math.round(mapY(item.y)),
      w: Math.max(12, Math.round((item.w || 40) * sx)),
      h: Math.max(12, Math.round((item.h || 40) * sy)),
    };
  }
  if (item.type === 'text') {
    const next = {
      ...item,
      x: Math.round(mapX(item.x)),
      y: Math.round(mapY(item.y)),
      fontSize: Math.max(12, Math.min(180, Math.round((item.fontSize || 36) * sMean))),
    };
    if (item.boxWidth) next.boxWidth = Math.max(80, Math.round(item.boxWidth * sx));
    if (item.boxHeight) next.boxHeight = Math.max(40, Math.round(item.boxHeight * sy));
    return next;
  }
  return {
    ...item,
    x: Math.round(mapX(item.x)),
    y: Math.round(mapY(item.y)),
  };
}

export function computeSmartSnap(dragBounds, otherItems = [], domMap, threshold = 10) {
  const targetsX = [
    { pos: BOARD_WIDTH / 2, minY: 0, maxY: BOARD_HEIGHT },
  ];
  const targetsY = [
    { pos: BOARD_HEIGHT / 2, minX: 0, maxX: BOARD_WIDTH },
  ];

  for (const it of otherItems) {
    const b = getItemBounds(it, domMap);
    targetsX.push({ pos: b.x, minY: b.y, maxY: b.bottom });
    targetsX.push({ pos: b.cx, minY: b.y, maxY: b.bottom });
    targetsX.push({ pos: b.right, minY: b.y, maxY: b.bottom });
    targetsY.push({ pos: b.y, minX: b.x, maxX: b.right });
    targetsY.push({ pos: b.cy, minX: b.x, maxX: b.right });
    targetsY.push({ pos: b.bottom, minX: b.x, maxX: b.right });
  }

  let bestX = { diff: threshold + 1, dx: 0, target: null };
  for (const cand of [dragBounds.x, dragBounds.cx, dragBounds.right]) {
    for (const t of targetsX) {
      const diff = Math.abs(t.pos - cand);
      if (diff < bestX.diff) {
        bestX = { diff, dx: t.pos - cand, target: t };
      }
    }
  }

  let bestY = { diff: threshold + 1, dy: 0, target: null };
  for (const cand of [dragBounds.y, dragBounds.cy, dragBounds.bottom]) {
    for (const t of targetsY) {
      const diff = Math.abs(t.pos - cand);
      if (diff < bestY.diff) {
        bestY = { diff, dy: t.pos - cand, target: t };
      }
    }
  }

  const snapDx = bestX.diff <= threshold ? bestX.dx : 0;
  const snapDy = bestY.diff <= threshold ? bestY.dy : 0;
  const guides = [];

  if (bestX.diff <= threshold && bestX.target) {
    guides.push({
      type: 'v',
      pos: bestX.target.pos,
      start: Math.min(dragBounds.y + snapDy, bestX.target.minY),
      end: Math.max(dragBounds.bottom + snapDy, bestX.target.maxY),
    });
  }
  if (bestY.diff <= threshold && bestY.target) {
    guides.push({
      type: 'h',
      pos: bestY.target.pos,
      start: Math.min(dragBounds.x + snapDx, bestY.target.minX),
      end: Math.max(dragBounds.right + snapDx, bestY.target.maxX),
    });
  }

  return { snapDx, snapDy, guides };
}

const RICH_TEXT_EMBEDDED_CSS = `
  .bb-richtext { word-break: break-word; line-height: 1.375; }
  .bb-richtext p, .bb-richtext > div { margin: 0 0 0.45em 0; }
  .bb-richtext p:last-child, .bb-richtext > div:last-child,
  .bb-richtext ol:last-child, .bb-richtext ul:last-child { margin-bottom: 0; }
  .bb-richtext ol { list-style-type: decimal; padding-left: 1.45em; margin: 0 0 0.45em 0; }
  .bb-richtext ul:not(.bb-arrow-list) { list-style-type: disc; padding-left: 1.45em; margin: 0 0 0.45em 0; }
  .bb-richtext ul.bb-sublist { list-style-type: disc; padding-left: 1.35em; margin-top: 0.22em; margin-bottom: 0.15em; }
  .bb-richtext ul.bb-arrow-list { list-style: none; padding-left: 1.45em; margin: 0 0 0.45em 0; }
  .bb-richtext ul.bb-arrow-list > li { position: relative; }
  .bb-richtext ul.bb-arrow-list > li::before { content: '\\2192'; position: absolute; left: -1.25em; font-weight: 700; }
  .bb-richtext li { margin-bottom: 0.25em; }
  .bb-richtext li:last-child { margin-bottom: 0; }
`;

function measureRichTextBox(item) {
  const fs = item.fontSize || 36;
  const fw = item.fontWeight || 600;
  const fontCss = resolveFontCss(item.fontFamily || 'sans');
  const html = sanitizeRichHtml(item.html || plainTextToHtml(item.text));
  const mode = item.resizeMode || 'auto-width';

  if (typeof document === 'undefined') {
    return { w: item.boxWidth || 260, h: item.boxHeight || 64, html };
  }
  const probe = document.createElement('div');
  probe.className = 'bb-richtext';
  probe.style.position = 'fixed';
  probe.style.left = '-99999px';
  probe.style.top = '-99999px';
  probe.style.visibility = 'hidden';
  probe.style.boxSizing = 'border-box';
  if (mode === 'auto-width') {
    probe.style.width = 'max-content';
    probe.style.maxWidth = '1600px';
  } else {
    probe.style.width = `${item.boxWidth || 360}px`;
  }
  if (mode === 'fixed' && item.boxHeight) {
    probe.style.height = `${item.boxHeight}px`;
    probe.style.overflow = 'hidden';
  }
  probe.style.padding = '6px 12px';
  probe.style.fontFamily = fontCss;
  probe.style.fontWeight = String(fw);
  probe.style.fontSize = `${fs}px`;
  probe.style.lineHeight = '1.375';
  probe.innerHTML = html;
  document.body.appendChild(probe);
  const w = mode === 'auto-width' ? Math.ceil(probe.offsetWidth) + 4 : item.boxWidth || Math.ceil(probe.offsetWidth);
  const h = mode === 'fixed' && item.boxHeight ? item.boxHeight : Math.ceil(probe.offsetHeight) + 4;
  probe.remove();
  return { w: Math.max(80, w), h: Math.max(40, h), html };
}

function rasterizeRichTextToImage(item, color, w, h, html) {
  return new Promise((resolve) => {
    const fs = item.fontSize || 36;
    const fw = item.fontWeight || 600;
    const fontCss = resolveFontCss(item.fontFamily || 'sans');

    const wrapper = document.createElement('div');
    wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    wrapper.className = 'bb-richtext';
    wrapper.style.cssText = `
      box-sizing: border-box;
      width: ${w}px;
      height: ${h}px;
      padding: 6px 12px;
      color: ${color};
      font-family: ${fontCss};
      font-weight: ${fw};
      font-size: ${fs}px;
      line-height: 1.375;
    `;
    wrapper.innerHTML = html;
    const serialized = new XMLSerializer().serializeToString(wrapper);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <style>${RICH_TEXT_EMBEDDED_CSS}</style>
      <foreignObject x="0" y="0" width="${w}" height="${h}">${serialized}</foreignObject>
    </svg>`;

    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export function mapBlendMode(mode) {
  return !mode || mode === 'normal' ? 'source-over' : mode;
}

export async function renderItemsToPngItem(items = [], boardTheme = 'light', domMap) {
  const measuredMap = new Map();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const it of items) {
    let b = getItemBounds(it, domMap);
    if (it.type === 'text') {
      const m = measureRichTextBox(it);
      measuredMap.set(it.id, m);
      b = { x: it.x, y: it.y, right: it.x + m.w, bottom: it.y + m.h };
    }
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.right > maxX) maxX = b.right;
    if (b.bottom > maxY) maxY = b.bottom;
  }

  if (!Number.isFinite(minX)) return null;

  const pad = 16;
  const originX = minX - pad;
  const originY = minY - pad;
  const width = Math.max(64, Math.ceil(maxX - minX + pad * 2));
  const height = Math.max(64, Math.ceil(maxY - minY + pad * 2));

  const scaleFactor = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scaleFactor;
  canvas.height = height * scaleFactor;
  const ctx = canvas.getContext('2d');
  ctx.scale(scaleFactor, scaleFactor);
  ctx.translate(-originX, -originY);

  const isDark = boardTheme === 'dark';

  for (const item of items) {
    const theme = getRoleTheme(item.role, boardTheme);

    if (item.type === 'image' && item.src) {
      await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.save();
          ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
          ctx.globalAlpha = item.opacity ?? 1;
          ctx.drawImage(img, item.x, item.y, item.width, item.height);
          ctx.restore();
          resolve();
        };
        img.onerror = resolve;
        img.src = item.src;
      });
    } else if (item.type === 'stroke' && item.points?.length) {
      ctx.save();
      ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
      ctx.strokeStyle = theme.color;
      ctx.globalAlpha = (item.opacity ?? 1) * (item.highlighter ? 0.34 : 0.96);
      ctx.lineWidth = item.width || 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(item.points[0].x, item.points[0].y);
      for (let i = 1; i < item.points.length; i += 1) {
        ctx.lineTo(item.points[i].x, item.points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    } else if (item.type === 'rect') {
      const sw = item.strokeWidth ?? 4;
      ctx.save();
      ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
      ctx.beginPath();
      ctx.roundRect(item.x, item.y, item.w, item.h, item.borderRadius ?? 16);
      if (item.fillEnabled !== false) {
        ctx.globalAlpha = (item.opacity ?? 1) * (item.fillOpacity ?? 1);
        ctx.fillStyle = item.bg || theme.bg;
        ctx.fill();
      }
      if (item.strokeEnabled !== false && sw > 0) {
        ctx.globalAlpha = (item.opacity ?? 1) * (item.strokeOpacity ?? 1);
        ctx.strokeStyle = item.color || theme.color;
        ctx.lineWidth = sw;
        if (item.dashed) ctx.setLineDash([sw * 2.8, sw * 2]);
        ctx.stroke();
      }
      ctx.restore();
    } else if (item.type === 'ellipse') {
      const sw = item.strokeWidth ?? 4;
      ctx.save();
      ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
      ctx.beginPath();
      ctx.ellipse(
        item.x + item.w / 2,
        item.y + item.h / 2,
        Math.abs(item.w) / 2,
        Math.abs(item.h) / 2,
        0,
        0,
        Math.PI * 2
      );
      if (item.fillEnabled !== false) {
        ctx.globalAlpha = (item.opacity ?? 1) * (item.fillOpacity ?? 1);
        ctx.fillStyle = item.bg || theme.bg;
        ctx.fill();
      }
      if (item.strokeEnabled !== false && sw > 0) {
        ctx.globalAlpha = (item.opacity ?? 1) * (item.strokeOpacity ?? 1);
        ctx.strokeStyle = item.color || theme.color;
        ctx.lineWidth = sw;
        if (item.dashed) ctx.setLineDash([sw * 2.8, sw * 2]);
        ctx.stroke();
      }
      ctx.restore();
    } else if (item.type === 'triangle' || item.type === 'star') {
      const sw = item.strokeWidth ?? 4;
      const pts =
        item.type === 'triangle'
          ? getTrianglePoints(item.x, item.y, item.w, item.h)
          : getStarPoints(item.x, item.y, item.w, item.h);
      ctx.save();
      ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      if (item.fillEnabled !== false) {
        ctx.globalAlpha = (item.opacity ?? 1) * (item.fillOpacity ?? 1);
        ctx.fillStyle = item.bg || theme.bg;
        ctx.fill();
      }
      if (item.strokeEnabled !== false && sw > 0) {
        ctx.globalAlpha = (item.opacity ?? 1) * (item.strokeOpacity ?? 1);
        ctx.strokeStyle = item.color || theme.color;
        ctx.lineWidth = sw;
        if (item.dashed) ctx.setLineDash([sw * 2.8, sw * 2]);
        ctx.stroke();
      }
      ctx.restore();
    } else if (item.type === 'line') {
      if (item.strokeEnabled === false) continue;
      const sw = item.strokeWidth ?? 5;
      if (sw <= 0) continue;
      ctx.save();
      ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
      ctx.globalAlpha = (item.opacity ?? 1) * (item.strokeOpacity ?? 1);
      ctx.strokeStyle = item.color || theme.color;
      ctx.lineWidth = sw;
      ctx.lineCap = 'round';
      if (item.dashed) ctx.setLineDash([sw * 2.8, sw * 2]);
      ctx.beginPath();
      ctx.moveTo(item.x1, item.y1);
      if (item.curved) {
        const { cx, cy } = getConnectorCurve(item);
        ctx.quadraticCurveTo(cx, cy, item.x2, item.y2);
      } else {
        ctx.lineTo(item.x2, item.y2);
      }
      ctx.stroke();
      ctx.restore();
    } else if (item.type === 'arrow') {
      if (item.strokeEnabled === false) continue;
      const sw = item.strokeWidth ?? 5;
      if (sw <= 0) continue;
      ctx.save();
      ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
      ctx.globalAlpha = (item.opacity ?? 1) * (item.strokeOpacity ?? 1);
      ctx.strokeStyle = item.color || theme.color;
      ctx.lineWidth = sw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (item.dashed) ctx.setLineDash([sw * 2.8, sw * 2]);
      const curve = item.curved ? getConnectorCurve(item) : null;
      ctx.beginPath();
      ctx.moveTo(item.x1, item.y1);
      if (curve) {
        ctx.quadraticCurveTo(curve.cx, curve.cy, item.x2, item.y2);
      } else {
        ctx.lineTo(item.x2, item.y2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const [[lx, ly], [tipX, tipY], [rx, ry]] = getArrowHeadPath(
        curve ? curve.cx : item.x1,
        curve ? curve.cy : item.y1,
        item.x2,
        item.y2,
        item.arrowSize || 22
      );
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.restore();
    } else if (item.type === 'block') {
      ctx.save();
      ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
      ctx.globalAlpha = item.opacity ?? 1;
      ctx.fillStyle = theme.bg;
      ctx.strokeStyle = theme.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(item.x, item.y, Math.max(200, (item.text?.length || 4) * 24), 86, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.color;
      ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(theme.label.toUpperCase(), item.x + 22, item.y + 30);
      ctx.fillStyle = isDark ? '#F4F7FA' : '#121824';
      ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(item.text || '', item.x + 22, item.y + 68);
      ctx.restore();
    } else if (item.type === 'text') {
      const color = item.color || theme.color;
      const m = measuredMap.get(item.id) || measureRichTextBox(item);
      const richImg = await rasterizeRichTextToImage(item, color, m.w, m.h, m.html);
      if (richImg) {
        ctx.save();
        ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
        ctx.globalAlpha = item.opacity ?? 1;
        ctx.drawImage(richImg, item.x, item.y, m.w, m.h);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalCompositeOperation = mapBlendMode(item.blendMode);
        ctx.globalAlpha = item.opacity ?? 1;
        ctx.fillStyle = color;
        const fs = item.fontSize || 36;
        const fw = item.fontWeight || 600;
        const fontCss = resolveFontCss(item.fontFamily || 'sans');
        ctx.font = `${fw} ${fs}px ${fontCss}`;
        const lines = String(item.text || '').split('\n');
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, item.x + 12, item.y + fs + 6 + idx * (fs * 1.35));
        });
        ctx.restore();
      }
    }
  }

  return {
    id: makeItemId('img'),
    type: 'image',
    x: Math.min(BOARD_WIDTH - width, Math.max(0, originX + 32)),
    y: Math.min(BOARD_HEIGHT - height, Math.max(0, originY + 32)),
    width,
    height,
    src: canvas.toDataURL('image/png'),
  };
}

export function alignItems(items = [], selectedIds = [], mode, domMap) {
  if (!selectedIds || selectedIds.length < 2) return items;
  const selSet = new Set(selectedIds);
  const selectedBounds = [];
  for (const it of items) {
    if (selSet.has(it.id)) {
      selectedBounds.push({ item: it, b: getItemBounds(it, domMap) });
    }
  }
  if (selectedBounds.length < 2) return items;

  const minX = Math.min(...selectedBounds.map((s) => s.b.x));
  const maxRight = Math.max(...selectedBounds.map((s) => s.b.right));
  const minY = Math.min(...selectedBounds.map((s) => s.b.y));
  const maxBottom = Math.max(...selectedBounds.map((s) => s.b.bottom));
  const cx = (minX + maxRight) / 2;
  const cy = (minY + maxBottom) / 2;

  const movedMap = new Map();
  for (const { item, b } of selectedBounds) {
    let dx = 0;
    let dy = 0;
    if (mode === 'left') dx = minX - b.x;
    else if (mode === 'center-h') dx = cx - b.cx;
    else if (mode === 'right') dx = maxRight - b.right;
    else if (mode === 'top') dy = minY - b.y;
    else if (mode === 'center-v') dy = cy - b.cy;
    else if (mode === 'bottom') dy = maxBottom - b.bottom;
    movedMap.set(item.id, dx === 0 && dy === 0 ? item : translateItem(item, dx, dy));
  }

  return reconcileConnectedLines(
    items.map((it) => movedMap.get(it.id) || it),
    domMap
  );
}

/**
 * Align the selection (single or multi, grouped or not) to the canvas as ONE unit.
 * mode: 'center-h' | 'center-v' | 'center-both'
 */
export function alignSelectionToCanvas(
  items = [],
  selectedIds = [],
  mode,
  domMap,
  canvasW = 1920,
  canvasH = 1080
) {
  if (!selectedIds || selectedIds.length === 0) return items;
  const selSet = new Set(selectedIds);
  const selected = items.filter((it) => selSet.has(it.id));
  if (selected.length === 0) return items;

  const bounds = selected.map((it) => getItemBounds(it, domMap));
  const minX = Math.min(...bounds.map((b) => b.x));
  const maxRight = Math.max(...bounds.map((b) => b.right));
  const minY = Math.min(...bounds.map((b) => b.y));
  const maxBottom = Math.max(...bounds.map((b) => b.bottom));

  let dx = 0;
  let dy = 0;
  if (mode === 'center-h' || mode === 'center-both') {
    dx = canvasW / 2 - (minX + maxRight) / 2;
  }
  if (mode === 'center-v' || mode === 'center-both') {
    dy = canvasH / 2 - (minY + maxBottom) / 2;
  }
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return items;

  return reconcileConnectedLines(
    items.map((it) => (selSet.has(it.id) ? translateItem(it, dx, dy) : it)),
    domMap
  );
}

export function distributeItems(items = [], selectedIds = [], axis = 'h', domMap) {
  if (!selectedIds || selectedIds.length < 3) return items;
  const selSet = new Set(selectedIds);
  const entries = items
    .filter((it) => selSet.has(it.id))
    .map((it) => ({ item: it, b: getItemBounds(it, domMap) }));
  if (entries.length < 3) return items;

  entries.sort((a, b) => (axis === 'h' ? a.b.x - b.b.x : a.b.y - b.b.y));
  const first = entries[0];
  const last = entries[entries.length - 1];

  const totalSpan =
    axis === 'h' ? last.b.right - first.b.x : last.b.bottom - first.b.y;
  const totalSizes = entries.reduce(
    (sum, e) => sum + (axis === 'h' ? e.b.w : e.b.h),
    0
  );
  const gap = (totalSpan - totalSizes) / (entries.length - 1);

  const movedMap = new Map();
  let cursor = axis === 'h' ? first.b.x : first.b.y;
  for (let i = 0; i < entries.length; i += 1) {
    const { item, b } = entries[i];
    if (i > 0 && i < entries.length - 1) {
      const dx = axis === 'h' ? cursor - b.x : 0;
      const dy = axis === 'v' ? cursor - b.y : 0;
      movedMap.set(item.id, translateItem(item, dx, dy));
    } else {
      movedMap.set(item.id, item);
    }
    cursor += (axis === 'h' ? b.w : b.h) + gap;
  }

  return reconcileConnectedLines(
    items.map((it) => movedMap.get(it.id) || it),
    domMap
  );
}
