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
import { analyzeSentenceRoles } from './grammarEngine';

const LASER_TRAIL_LIFETIME_MS = 260;
const LASER_TRAIL_MAX_POINTS = 22;

function pickSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=h264,opus',
    'video/webm',
    'video/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported?.(mime)) return mime;
  }
  return '';
}

/**
 * Records the clean 16:9 whiteboard (including laser pointer, student pointers, and grammar roles)
 * mixed with teacher + all students' WebRTC audio directly in the browser — zero server cost.
 */
export class ClassRecorder {
  constructor({ getState, getAudioStreams, roomCode = 'KELAS', isMobile = false }) {
    this.getState = getState;
    this.getAudioStreams = getAudioStreams;
    this.roomCode = roomCode;
    this.isMobile = isMobile;

    this.width = isMobile ? 1280 : 1920;
    this.height = isMobile ? 720 : 1080;
    this.fps = isMobile ? 15 : 24;

    this.canvas = null;
    this.ctx = null;
    this.audioCtx = null;
    this.audioDest = null;
    this.connectedStreamIds = new Set();
    this.mediaRecorder = null;
    this.chunks = [];
    this.drawTimer = null;
    this.audioSyncTimer = null;
    this.imageCache = new Map();
    this.laserTrail = [];
    this.recording = false;
  }

  getImage(src) {
    if (!src) return null;
    const cached = this.imageCache.get(src);
    if (cached) return cached.complete ? cached : null;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    this.imageCache.set(src, img);
    return img.complete ? img : null;
  }

  syncAudioStreams() {
    if (!this.audioCtx || !this.audioDest || !this.getAudioStreams) return;
    const streams = this.getAudioStreams() || [];
    for (const stream of streams) {
      if (!stream || !stream.id || this.connectedStreamIds.has(stream.id)) continue;
      try {
        const src = this.audioCtx.createMediaStreamSource(stream);
        src.connect(this.audioDest);
        this.connectedStreamIds.add(stream.id);
      } catch {
        // ignore streams that cannot be attached
      }
    }
  }

  drawFrame() {
    if (!this.ctx || !this.getState) return;
    const state = this.getState();
    const slide = state?.slide;
    const items = slide?.items || [];
    const boardTheme = state?.boardTheme || 'light';
    const showGrid = state?.showGrid !== false;
    const laserPoint = state?.laserPoint || null;
    const studentPointers = state?.studentPointers || [];
    const isDark = boardTheme === 'dark';

    const ctx = this.ctx;
    const scaleX = this.width / BOARD_WIDTH;
    const scaleY = this.height / BOARD_HEIGHT;

    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    // Background
    ctx.fillStyle = isDark ? '#121824' : '#FFFFFF';
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    // Subtle dot grid
    if (showGrid) {
      ctx.fillStyle = isDark ? 'rgba(244, 247, 250, 0.10)' : 'rgba(18, 24, 36, 0.10)';
      for (let gx = 40; gx < BOARD_WIDTH; gx += 40) {
        for (let gy = 40; gy < BOARD_HEIGHT; gy += 40) {
          ctx.fillRect(gx - 1, gy - 1, 2, 2);
        }
      }
    }

    // Draw items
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
        const img = this.getImage(item.src);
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
      } else if (item.type === 'line' || item.type === 'arrow') {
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
        if (curve) ctx.quadraticCurveTo(curve.cx, curve.cy, item.x2, item.y2);
        else ctx.lineTo(item.x2, item.y2);
        ctx.stroke();
        if (item.type === 'arrow') {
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
        }
        ctx.restore();
      } else if (item.type === 'text') {
        ctx.save();
        const textColor =
          item.color || (item.role === 'neutral' ? (isDark ? '#F4F7FA' : '#121824') : theme.color);
        const fontCss = resolveFontCss(item.fontFamily || 'sans');
        const fs = item.fontSize || 36;
        const fw = item.fontWeight || 600;
        const align = item.textAlign || 'left';
        ctx.font = `${fw} ${fs}px ${fontCss}`;
        ctx.fillStyle = textColor;

        if (item.showGrammarRoles) {
          const parsedLines = analyzeSentenceRoles(item.text || '');
          const roleFs = Math.max(10, Math.round(fs * 0.34));
          let curY = item.y + fs + 6;
          for (const segs of parsedLines) {
            let curX = item.x + 12;
            for (const seg of segs) {
              ctx.font = `${fw} ${fs}px ${fontCss}`;
              ctx.fillStyle = textColor;
              ctx.textAlign = 'left';
              const w = ctx.measureText(seg.text).width;
              ctx.fillText(seg.text, curX, curY);
              if (seg.role) {
                ctx.strokeStyle = '#16A34A';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(curX, curY + 5);
                ctx.lineTo(curX + w, curY + 5);
                ctx.stroke();

                ctx.font = `700 ${roleFs}px "Plus Jakarta Sans", sans-serif`;
                ctx.fillStyle = '#15803D';
                ctx.textAlign = 'center';
                ctx.fillText(seg.role, curX + w / 2, curY + 5 + roleFs + 4);
              }
              curX += w + fs * 0.3;
            }
            curY += fs * 1.45 + roleFs + 10;
          }
        } else {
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
        }
        ctx.restore();
      }
    }

    // Live red laser trail & dot
    const now = Date.now();
    this.laserTrail = this.laserTrail.filter((p) => now - p.ts < LASER_TRAIL_LIFETIME_MS);
    if (laserPoint) {
      const last = this.laserTrail[this.laserTrail.length - 1];
      if (!last || Math.hypot(last.x - laserPoint.x, last.y - laserPoint.y) >= 2) {
        this.laserTrail = [
          ...this.laserTrail.slice(-LASER_TRAIL_MAX_POINTS),
          { x: laserPoint.x, y: laserPoint.y, ts: now },
        ];
      }
    }
    if (this.laserTrail.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#FF2D2D';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < this.laserTrail.length; i += 1) {
        const p0 = this.laserTrail[i - 1];
        const p1 = this.laserTrail[i];
        const progress = i / this.laserTrail.length;
        ctx.lineWidth = 2 + progress * 9;
        ctx.globalAlpha = 0.1 + progress * 0.8;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (laserPoint) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 45, 45, 0.28)';
      ctx.beginPath();
      ctx.arc(laserPoint.x, laserPoint.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF2D2D';
      ctx.beginPath();
      ctx.arc(laserPoint.x, laserPoint.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Student pointers
    for (const sp of studentPointers) {
      if (typeof sp?.x !== 'number' || typeof sp?.y !== 'number') continue;
      ctx.save();
      ctx.fillStyle = 'rgba(0, 82, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0052FF';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
      ctx.fill();
      if (sp.name) {
        ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(sp.name, sp.x + 16, sp.y + 6);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  async start() {
    if (this.recording) return true;
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('Browser tidak mendukung perekaman video.');
    }

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext('2d');
    this.chunks = [];
    this.connectedStreamIds.clear();

    // Draw first frame immediately
    this.drawFrame();

    const canvasStream = this.canvas.captureStream(this.fps);
    const tracks = [...canvasStream.getVideoTracks()];

    // Mix teacher + all students' WebRTC audio
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
        if (this.audioCtx.state === 'suspended') {
          await this.audioCtx.resume().catch(() => {});
        }
        this.audioDest = this.audioCtx.createMediaStreamDestination();

        // Keep audio track alive smoothly even when everyone is muted
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        gain.gain.value = 0.00001;
        osc.connect(gain);
        gain.connect(this.audioDest);
        osc.start();

        this.syncAudioStreams();
        tracks.push(...this.audioDest.stream.getAudioTracks());
      }
    } catch {
      // Fallback to video-only if audio context fails
    }

    const combinedStream = new MediaStream(tracks);
    const mimeType = pickSupportedMimeType();
    this.mediaRecorder = mimeType
      ? new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: this.isMobile ? 900_000 : 1_800_000,
          audioBitsPerSecond: 96_000,
        })
      : new MediaRecorder(combinedStream);

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.chunks.push(e.data);
      }
    };

    this.mediaRecorder.start(1000);
    this.recording = true;

    const intervalMs = Math.round(1000 / this.fps);
    this.drawTimer = setInterval(() => this.drawFrame(), intervalMs);
    this.audioSyncTimer = setInterval(() => this.syncAudioStreams(), 1500);
    return true;
  }

  stop() {
    if (!this.recording || !this.mediaRecorder) return Promise.resolve();
    this.recording = false;

    if (this.drawTimer) {
      clearInterval(this.drawTimer);
      this.drawTimer = null;
    }
    if (this.audioSyncTimer) {
      clearInterval(this.audioSyncTimer);
      this.audioSyncTimer = null;
    }

    return new Promise((resolve) => {
      const mr = this.mediaRecorder;
      const mimeType = mr.mimeType || 'video/webm';
      mr.onstop = () => {
        try {
          if (this.chunks.length > 0) {
            const blob = new Blob(this.chunks, { type: mimeType });
            const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
            const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Rekaman_BelajarBareng_${this.roomCode}_${stamp}.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 5000);
          }
        } finally {
          this.chunks = [];
          this.mediaRecorder = null;
          if (this.audioCtx) {
            this.audioCtx.close().catch(() => {});
            this.audioCtx = null;
          }
          this.audioDest = null;
          this.connectedStreamIds.clear();
          resolve();
        }
      };

      try {
        if (mr.state !== 'inactive') {
          mr.stop();
        } else {
          resolve();
        }
      } catch {
        resolve();
      }
    });
  }
}
