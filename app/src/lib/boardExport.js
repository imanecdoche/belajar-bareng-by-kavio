import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  getRoleTheme,
  pointsToSmoothSvgPath,
} from './boardModel';
import { resolveFontCss } from './richTextEditor';
import {
  getTrianglePoints,
  getStarPoints,
  getArrowHeadPath,
  mapBlendMode,
  getConnectorCurve,
} from './boardGeometry';

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function triggerFileDownload(href, filename) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function renderSlideToCanvas({ slide, boardTheme = 'light' }) {
  const items = slide?.items || [];
  const canvas = document.createElement('canvas');
  canvas.width = BOARD_WIDTH;
  canvas.height = BOARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  const isDark = boardTheme === 'dark';

  ctx.fillStyle = isDark ? '#121824' : '#FFFFFF';
  ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

  const imageMap = new Map();
  const imageItems = items.filter((it) => it.type === 'image' && it.src);
  if (imageItems.length > 0) {
    const loaded = await Promise.all(imageItems.map((it) => loadImage(it.src)));
    imageItems.forEach((it, idx) => {
      if (loaded[idx]) imageMap.set(it.id, loaded[idx]);
    });
  }

  for (const item of items) {
    const theme = getRoleTheme(item.role, boardTheme);
    if (item.type === 'stroke') {
      const path = new Path2D(pointsToSmoothSvgPath(item.points));
      ctx.save();
      ctx.strokeStyle = item.color || theme.color;
      ctx.lineWidth = item.width || 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = item.highlighter ? 0.34 : 0.96;
      ctx.stroke(path);
      ctx.restore();
    } else if (item.type === 'image') {
      const img = imageMap.get(item.id);
      if (!img) continue;
      ctx.save();
      ctx.globalAlpha = item.opacity ?? 1;
      ctx.drawImage(img, item.x, item.y, item.w, item.h);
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
      ctx.fillStyle = theme.bg;
      ctx.strokeStyle = theme.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(item.x, item.y, Math.max(200, (item.text?.length || 4) * 21 + 48), 90, 16);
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
      ctx.save();
      ctx.fillStyle = item.color || theme.color;
      const fontCss = resolveFontCss(item.fontFamily || 'sans');
      const fs = item.fontSize || 36;
      const fw = item.fontWeight || 600;
      const align = item.textAlign || 'left';
      ctx.font = `${fw} ${fs}px ${fontCss}`;
      const lines = String(item.text || '').split('\n');
      const maxLineW = lines.reduce((m, ln) => Math.max(m, ctx.measureText(ln).width), 0);
      const boxW =
        (item.resizeMode || 'auto-width') === 'auto-width'
          ? Math.max(240, maxLineW + 24)
          : item.boxWidth || 360;
      let drawX = item.x + 12;
      if (align === 'center') {
        ctx.textAlign = 'center';
        drawX = item.x + boxW / 2;
      } else if (align === 'right') {
        ctx.textAlign = 'right';
        drawX = item.x + boxW - 12;
      } else {
        ctx.textAlign = 'left';
      }
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, drawX, item.y + fs + 6 + idx * (fs * 1.35));
      });
      ctx.restore();
    }
  }

  return canvas;
}

export async function exportBoardSlideToPng({
  slide,
  boardTheme = 'light',
  roomCode = 'KELAS',
  slideIndex = 0,
}) {
  const canvas = await renderSlideToCanvas({ slide, boardTheme });
  const filename = `BelajarBareng_${roomCode}_Halaman_${slideIndex + 1}.png`;

  if (canvas.toBlob) {
    await new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const objUrl = URL.createObjectURL(blob);
          triggerFileDownload(objUrl, filename);
          setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
        } else {
          triggerFileDownload(canvas.toDataURL('image/png'), filename);
        }
        resolve();
      }, 'image/png');
    });
  } else {
    triggerFileDownload(canvas.toDataURL('image/png'), filename);
  }
}

function base64ToUint8Array(base64) {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Pure-JS zero-dependency multi-page 16:9 landscape PDF builder from JPEG canvases.
 */
function buildPdfFromJpegs(jpegBytesList, imgW = BOARD_WIDTH, imgH = BOARD_HEIGHT) {
  const pageW = 960;
  const pageH = 540;
  const enc = new TextEncoder();
  const chunks = [];
  let offset = 0;

  const pushStr = (s) => {
    const b = enc.encode(s);
    chunks.push(b);
    offset += b.length;
  };
  const pushBytes = (b) => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const offsets = [0]; // 1-indexed object offsets
  const n = jpegBytesList.length;
  // Object layout:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..n-1):
  //   pageObjId    = 3 + i * 3
  //   contentObjId = 4 + i * 3
  //   imgObjId     = 5 + i * 3
  const pageIds = [];
  for (let i = 0; i < n; i += 1) {
    pageIds.push(`${3 + i * 3} 0 R`);
  }

  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = offset;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.join(' ')}] /Count ${n} >>\nendobj\n`);

  for (let i = 0; i < n; i += 1) {
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imgObjId = 5 + i * 3;
    const jpegBytes = jpegBytesList[i];
    const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;

    offsets[pageObjId] = offset;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    offsets[contentObjId] = offset;
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );

    offsets[imgObjId] = offset;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefOffset = offset;
  const totalObjs = 2 + n * 3;
  pushStr(`xref\n0 ${totalObjs + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjs; id += 1) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return new Blob(chunks, { type: 'application/pdf' });
}

export async function exportAllSlidesToPdf({
  slides = [],
  boardTheme = 'light',
  roomCode = 'KELAS',
}) {
  if (!slides.length) return;
  const jpegBytesList = [];
  for (const slide of slides) {
    const canvas = await renderSlideToCanvas({ slide, boardTheme });
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1] || '';
    jpegBytesList.push(base64ToUint8Array(base64));
  }
  const pdfBlob = buildPdfFromJpegs(jpegBytesList, BOARD_WIDTH, BOARD_HEIGHT);
  const url = URL.createObjectURL(pdfBlob);
  triggerFileDownload(url, `BelajarBareng_${roomCode}_SemuaHalaman.pdf`);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportBoardTemplate({ snapshot, roomCode = 'MATERI' }) {
  const payload = {
    format: 'kavio-board-v1',
    exportedAt: new Date().toISOString(),
    boardTheme: snapshot?.boardTheme || 'light',
    showGrid: snapshot?.showGrid !== false,
    slides: Array.isArray(snapshot?.slides) ? snapshot.slides : [],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(url, `Materi_BelajarBareng_${roomCode}_${stamp}.kavio.json`);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export async function parseBoardTemplateFile(file) {
  if (!file) throw new Error('File tidak ditemukan.');
  const raw = await file.text();
  const parsed = JSON.parse(raw);
  if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
    throw new Error('Format file materi tidak valid.');
  }
  return {
    boardTheme: parsed.boardTheme === 'dark' ? 'dark' : 'light',
    showGrid: parsed.showGrid !== false,
    activeSlideIndex: 0,
    slides: parsed.slides.map((s, idx) => ({
      id: s?.id || `slide-${Date.now()}-${idx + 1}`,
      title: s?.title || `Halaman ${idx + 1}`,
      items: Array.isArray(s?.items) ? s.items : [],
    })),
  };
}
