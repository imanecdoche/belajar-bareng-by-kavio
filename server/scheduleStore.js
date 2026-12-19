import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import * as webpush from 'web-push';
import { hashPassword } from './authStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const SCHEDULES_FILE = path.join(DATA_DIR, 'schedules.json');
const VAPID_FILE = path.join(DATA_DIR, 'vapid.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

let vapidKeysCache = null;

export function getVapidKeys() {
  if (vapidKeysCache) return vapidKeysCache;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    vapidKeysCache = {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    };
  } else {
    ensureDataDir();
    if (fs.existsSync(VAPID_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8'));
        if (parsed?.publicKey && parsed?.privateKey) {
          vapidKeysCache = parsed;
        }
      } catch {
        // regenerate below
      }
    }
    if (!vapidKeysCache) {
      vapidKeysCache = webpush.generateVAPIDKeys();
      fs.writeFileSync(VAPID_FILE, JSON.stringify(vapidKeysCache, null, 2), 'utf8');
    }
  }

  webpush.setVapidDetails(
    'mailto:kaviocreativestudio@gmail.com',
    vapidKeysCache.publicKey,
    vapidKeysCache.privateKey
  );
  return vapidKeysCache;
}

function loadSchedules() {
  ensureDataDir();
  if (!fs.existsSync(SCHEDULES_FILE)) {
    return { schedules: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(SCHEDULES_FILE, 'utf8'));
    if (Array.isArray(parsed?.schedules)) {
      return parsed;
    }
  } catch {
    // ignore corrupt file
  }
  return { schedules: [] };
}

function saveSchedules(db) {
  ensureDataDir();
  fs.writeFileSync(SCHEDULES_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function getAnalytics(schedule) {
  const analytics = schedule.analytics || {};
  return {
    startedAt: Number(analytics.startedAt || schedule.liveStartedAt || 0) || null,
    endedAt: Number(analytics.endedAt || schedule.endedAt || 0) || null,
    participantCount: Math.max(0, Number(analytics.participantCount) || 0),
    peakParticipants: Math.max(0, Number(analytics.peakParticipants) || 0),
    durationSec: Math.max(0, Number(analytics.durationSec) || 0),
    feedback: Array.isArray(analytics.feedback) ? analytics.feedback : [],
  };
}

function ownerAnalytics(schedule) {
  const analytics = getAnalytics(schedule);
  const feedback = analytics.feedback.map((entry) => ({
    rating: entry.rating,
    feedback: entry.feedback || '',
    createdAt: entry.createdAt,
  }));
  const ratings = feedback.filter((entry) => Number.isInteger(entry.rating) && entry.rating >= 1 && entry.rating <= 5);
  return {
    startedAt: analytics.startedAt,
    endedAt: analytics.endedAt,
    participantCount: analytics.participantCount,
    peakParticipants: analytics.peakParticipants,
    durationSec: analytics.durationSec,
    ratingCount: ratings.length,
    averageRating: ratings.length
      ? Math.round((ratings.reduce((sum, entry) => sum + entry.rating, 0) / ratings.length) * 10) / 10
      : 0,
    feedback,
  };
}

function makeScheduleId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 7; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function listSchedulesForTeacher(teacherEmail, isAdmin = false) {
  const db = loadSchedules();
  const normalized = String(teacherEmail || '').toLowerCase();
  const items = isAdmin
    ? db.schedules.filter((s) => !s.isDirect)
    : db.schedules.filter((s) => !s.isDirect && String(s.teacherEmail || '').toLowerCase() === normalized);

  return items
    .slice()
    .sort((a, b) => (a.scheduledAt || 0) - (b.scheduledAt || 0))
    .map((s) => ({
      ...s,
      interestedCount: Array.isArray(s.interested) ? s.interested.length : 0,
      interested: (s.interested || []).map((p) => ({
        id: p.id,
        name: p.name,
        phone: p.phone || '',
        hasAccount: Boolean(p.hasAccount),
        comment: p.comment || '',
        source: p.source || '',
        hasPush: Boolean(p.pushSubscription),
        createdAt: p.createdAt,
      })),
    }));
}

export function listPublicSchedules() {
  const db = loadSchedules();
  return db.schedules.filter((s) => !s.isDirect).map((s) => ({
    id: s.id,
    roomCode: s.roomCode,
    className: s.className,
    material: s.material || '',
    teacherName: s.teacherName,
    scheduledAt: s.scheduledAt,
    status: s.status || 'scheduled',
    maxParticipants: Number(s.settings?.maxParticipants || 0),
    interestedCount: Array.isArray(s.interested) ? s.interested.length : 0,
    createdAt: s.createdAt,
  })).sort((a, b) => (a.scheduledAt || 0) - (b.scheduledAt || 0));
}

function commentViewerKey(id, viewer) {
  if (!/^[a-f0-9]{32}$/.test(viewer || '')) return null;
  return crypto.createHash('sha256').update(id + ':' + viewer).digest('hex');
}

export function getPublicScheduleById(id, viewerUser = null, viewerIp = '', viewer = '') {
  const viewerKey = commentViewerKey(id, viewer);
  const db = loadSchedules();
  const found = db.schedules.find((s) => s.id === id);
  if (!found) return null;

  const isOwner =
    viewerUser &&
    (viewerUser.role === 'admin' ||
      String(viewerUser.email || '').toLowerCase() ===
        String(found.teacherEmail || '').toLowerCase());

  const cleanIp = String(viewerIp || '').trim();
  const matchedInterest =
    cleanIp && Array.isArray(found.interested)
      ? found.interested.find((p) => p.ip && p.ip === cleanIp)
      : null;

  const base = {
    id: found.id,
    roomCode: found.roomCode,
    className: found.className,
    material: found.material || '',
    teacherName: found.teacherName,
    scheduledAt: found.scheduledAt,
    status: found.status || 'scheduled',
    commentsDisabled: Boolean(found.commentsDisabled),
    maxParticipants: Number(found.settings?.maxParticipants || 0),
    scheduleHistory: Array.isArray(found.scheduleHistory) ? found.scheduleHistory : [],
    interestedCount: Array.isArray(found.interested) ? found.interested.length : 0,
    myInterestName: matchedInterest ? matchedInterest.name : '',
    comments: (found.comments || []).map(c => {
      const likes = db.commentLikes?.[c.id] || [];
      return { ...c, likeCount: likes.length, liked: !!viewerKey && likes.includes(viewerKey) };
    }),
    createdAt: found.createdAt,
    isOwner: Boolean(isOwner),
    canClose: Boolean(viewerUser?.email && !found.isDirect && found.status !== 'closed' &&
      viewerUser.email.toLowerCase() === String(found.teacherEmail || '').toLowerCase()),
  };

  if (isOwner) {
    base.analytics = ownerAnalytics(found);
    base.interested = (found.interested || []).map((p) => ({
      id: p.id,
      name: p.name,
      phone: p.phone || '',
      hasAccount: Boolean(p.hasAccount),
      comment: p.comment || '',
      source: p.source || '',
      hasPush: Boolean(p.pushSubscription),
      createdAt: p.createdAt,
    }));
  } else {
    base.interested = (found.interested || []).map((p) => ({
      id: p.id,
      comment: p.comment || '',
      createdAt: p.createdAt,
    }));
  }

  return base;
}

export function createSchedule({
  teacherEmail,
  teacherName,
  roomCode,
  className,
  material = '',
  scheduledAt,
  settings = {},
  allStudentsMuted = false,
  templateSnapshot = null,
}) {
  const ts = Number(scheduledAt);
  if (!Number.isFinite(ts) || ts < Date.now() - 60_000) {
    throw new Error('Waktu jadwal tidak boleh di masa lalu.');
  }
  const db = loadSchedules();
  const normalizedCode = String(roomCode || '').trim().toUpperCase().slice(0, 12) || 'KAV';
  if (db.schedules.some(s => !s.isDirect && s.roomCode === normalizedCode && s.status === 'closed')) {
    throw new Error('Pilih kode yang berbeda dari kelas yang sudah ditutup.');
  }
  let id = makeScheduleId();
  while (db.schedules.some((s) => s.id === id)) {
    id = makeScheduleId();
  }

  const record = {
    id,
    teacherEmail: String(teacherEmail || '').toLowerCase(),
    teacherName: String(teacherName || 'Pengajar').trim().slice(0, 60),
    roomCode: normalizedCode,
    className: String(className || 'Kelas Belajar Bareng').trim().slice(0, 100),
    material: String(material || '').trim().slice(0, 240),
    scheduledAt: ts,
    settings: settings || {},
    allStudentsMuted: Boolean(allStudentsMuted),
    templateSnapshot: templateSnapshot || null,
    status: 'scheduled',
    commentsDisabled: false,
    notified1h: false,
    interested: [],
    comments: [],
    createdAt: Date.now(),
  };

  db.schedules.push(record);
  saveSchedules(db);
  if (db.scheduleAlerts?.length) {
    notifyNewSchedule(record, db.scheduleAlerts).catch(() => console.warn('New schedule notification failed'));
  }
  return record;
}

export function createDirectClassSession({
  teacherEmail,
  teacherName,
  roomCode,
  className = '',
  settings = {},
  allStudentsMuted = false,
  startedAt = Date.now(),
}) {
  const db = loadSchedules();
  let id = makeScheduleId();
  while (db.schedules.some((s) => s.id === id)) id = makeScheduleId();
  const record = {
    id,
    isDirect: true,
    teacherEmail: String(teacherEmail || '').toLowerCase(),
    teacherName: String(teacherName || 'Pengajar').trim().slice(0, 60),
    roomCode: String(roomCode || '').trim().toUpperCase().slice(0, 12),
    className: String(className || 'Kelas Belajar Bareng').trim().slice(0, 100),
    material: '',
    scheduledAt: Number(startedAt) || Date.now(),
    settings: settings || {},
    allStudentsMuted: Boolean(allStudentsMuted),
    status: 'live',
    liveStartedAt: Number(startedAt) || Date.now(),
    commentsDisabled: false,
    notified1h: false,
    interested: [],
    comments: [],
    analytics: {
      startedAt: Number(startedAt) || Date.now(),
      endedAt: null,
      participantCount: 0,
      peakParticipants: 0,
      durationSec: 0,
      feedback: [],
    },
    createdAt: Date.now(),
  };
  db.schedules.push(record);
  saveSchedules(db);
  return record;
}

export function updateSchedule(id, teacherUser, patch = {}, activeRoom = null) {
  const db = loadSchedules();
  const idx = db.schedules.findIndex((s) => s.id === id);
  if (idx === -1) return { error: 'Jadwal tidak ditemukan.', status: 404 };
  const target = db.schedules[idx];
  const isOwner =
    teacherUser.role === 'admin' ||
    String(teacherUser.email || '').toLowerCase() ===
      String(target.teacherEmail || '').toLowerCase();
  if (!isOwner) return { error: 'Akses ditolak.', status: 403 };

  if (patch.status === 'closed') {
    if (target.isDirect || !teacherUser.email ||
        teacherUser.email.toLowerCase() !== String(target.teacherEmail || '').toLowerCase()) {
      return { error: 'Hanya pemilik jadwal yang bisa menutup kelas.', status: 403 };
    }
    if (target.status !== 'closed') {
      if (activeRoom?.scheduleId === target.id) applyScheduleEnd(target, activeRoom);
      target.status = 'closed';
      target.commentsDisabled = true;
      saveSchedules(db);
    }
    return { schedule: target };
  }
  if (target.status === 'closed') return { error: 'Kelas sudah ditutup.', status: 409 };

  if (patch.status && ['scheduled', 'live', 'ended'].includes(patch.status)) {
    target.status = patch.status;
  }
  if (typeof patch.commentsDisabled === 'boolean') {
    target.commentsDisabled = patch.commentsDisabled;
  }
  if (typeof patch.className === 'string' && patch.className.trim()) {
    target.className = patch.className.trim().slice(0, 100);
  }
  if (typeof patch.teacherName === 'string' && patch.teacherName.trim()) {
    target.teacherName = patch.teacherName.trim().slice(0, 60);
  }
  if (typeof patch.material === 'string') {
    target.material = patch.material.trim().slice(0, 240);
  }
  if (patch.maxParticipants !== undefined) {
    const mp = Math.max(0, Math.floor(Number(patch.maxParticipants) || 0));
    target.settings = { ...(target.settings || {}), maxParticipants: mp };
  }
  if (patch.scheduledAt !== undefined) {
    const nextTs = Number(patch.scheduledAt);
    if (!Number.isFinite(nextTs) || nextTs < Date.now() - 60_000) {
      return { error: 'Waktu jadwal baru tidak boleh di masa lalu.', status: 400 };
    }
    if (nextTs !== target.scheduledAt) {
      target.scheduleHistory = Array.isArray(target.scheduleHistory) ? target.scheduleHistory : [];
      target.scheduleHistory.push({
        from: target.scheduledAt,
        to: nextTs,
        changedAt: Date.now(),
      });
      target.scheduledAt = nextTs;
      target.notified1h = false;
    }
  }
  saveSchedules(db);
  return { schedule: target };
}

export function isScheduledRoomClosed(roomCode) {
  return loadSchedules().schedules.some(s => !s.isDirect && s.roomCode === roomCode && s.status === 'closed');
}

export function markScheduleLiveByRoomCode(roomCode, teacherUser = null) {
  const normalizedCode = String(roomCode || '').trim().toUpperCase();
  if (!normalizedCode) return null;
  const db = loadSchedules();
  const target = db.schedules.find((schedule) =>
    String(schedule.roomCode || '').trim().toUpperCase() === normalizedCode
  );
  if (!target || target.status === 'closed') return null;

  const isOwner =
    teacherUser?.role === 'admin' ||
    String(teacherUser?.email || '').toLowerCase() ===
      String(target.teacherEmail || '').toLowerCase();
  if (!isOwner) return null;

  if (target.status !== 'live') {
    target.status = 'live';
    target.liveStartedAt = Date.now();
    const analytics = getAnalytics(target);
    target.analytics = { ...analytics, startedAt: target.liveStartedAt };
    saveSchedules(db);
  }
  return target;
}

export function markScheduleEndedByRoomCode(roomCode, teacherEmail = '') {
  const normalizedCode = String(roomCode || '').trim().toUpperCase();
  if (!normalizedCode) return null;
  const db = loadSchedules();
  const target = db.schedules.find((schedule) =>
    schedule.isDirect && String(schedule.roomCode || '').trim().toUpperCase() === normalizedCode
  ) || db.schedules.find((schedule) =>
    String(schedule.roomCode || '').trim().toUpperCase() === normalizedCode
  );
  if (!target) return null;

  const normalizedEmail = String(teacherEmail || '').trim().toLowerCase();
  if (normalizedEmail && normalizedEmail !== String(target.teacherEmail || '').toLowerCase()) {
    return null;
  }

  if (target.status !== 'ended' && target.status !== 'closed') {
    target.status = 'ended';
    target.endedAt = Date.now();
    saveSchedules(db);
  }
  return target;
}

export function recordScheduleClassEnd(roomCode, teacherEmail = '', stats = {}) {
  const db = loadSchedules();
  const stored = stats.scheduleId
    ? db.schedules.find((schedule) => schedule.id === stats.scheduleId)
    : db.schedules.find((schedule) =>
      String(schedule.roomCode || '').trim().toUpperCase() === String(roomCode || '').trim().toUpperCase()
    );
  if (!stored) return null;
  const normalizedEmail = String(teacherEmail || '').trim().toLowerCase();
  if (normalizedEmail && normalizedEmail !== String(stored.teacherEmail || '').toLowerCase()) return null;
  if (stored.status === 'closed') return stored;
  applyScheduleEnd(stored, stats);
  saveSchedules(db);
  return stored;
}

function applyScheduleEnd(stored, stats) {
  stored.status = 'ended';
  stored.endedAt = Number(stats.endedAt || Date.now());
  const analytics = getAnalytics(stored);
  const endedAt = stored.endedAt;
  const startedAt = analytics.startedAt || Number(stored.liveStartedAt || 0) || null;
  stored.analytics = {
    ...analytics,
    startedAt,
    endedAt,
    participantCount: Math.max(analytics.participantCount, Number(stats.participantCount) || 0),
    peakParticipants: Math.max(analytics.peakParticipants, Number(stats.peakParticipants) || 0),
    durationSec: startedAt ? Math.max(0, Math.round((endedAt - startedAt) / 1000)) : analytics.durationSec,
  };
}

export function openScheduleFeedbackByRoomCode(roomCode, teacherEmail = '') {
  const normalizedCode = String(roomCode || '').trim().toUpperCase();
  if (!normalizedCode) return null;
  const db = loadSchedules();
  const target = db.schedules.find((schedule) =>
    schedule.isDirect && String(schedule.roomCode || '').trim().toUpperCase() === normalizedCode
  ) || db.schedules.find((schedule) =>
    String(schedule.roomCode || '').trim().toUpperCase() === normalizedCode
  );
  if (!target) return null;
  const normalizedEmail = String(teacherEmail || '').trim().toLowerCase();
  if (normalizedEmail && normalizedEmail !== String(target.teacherEmail || '').toLowerCase()) return null;
  target.feedbackOpen = true;
  target.feedbackOpenedAt = Date.now();
  saveSchedules(db);
  return target;
}

export function addScheduleFeedbackByRoomCode(roomCode, { rating = 0, feedback = '' } = {}) {
  const normalizedCode = String(roomCode || '').trim().toUpperCase();
  const numericRating = Math.floor(Number(rating));
  const cleanFeedback = String(feedback || '').trim().slice(0, 1000);
  if (!normalizedCode || (numericRating < 1 || numericRating > 5) && !cleanFeedback) {
    return { error: 'Rating atau umpan balik wajib diisi.', status: 400 };
  }
  if (numericRating && (numericRating < 1 || numericRating > 5)) {
    return { error: 'Rating harus antara 1 dan 5.', status: 400 };
  }
  const db = loadSchedules();
  const target = db.schedules.find((schedule) =>
    schedule.isDirect && String(schedule.roomCode || '').trim().toUpperCase() === normalizedCode
  ) || db.schedules.find((schedule) =>
    String(schedule.roomCode || '').trim().toUpperCase() === normalizedCode
  );
  if (!target) return { error: 'Jadwal kelas tidak ditemukan.', status: 404 };
  if (target.status !== 'ended' && !target.feedbackOpen) {
    return { error: 'Feedback tersedia setelah kelas berakhir.', status: 409 };
  }
  const analytics = getAnalytics(target);
  analytics.feedback.push({
    rating: numericRating || null,
    feedback: cleanFeedback,
    createdAt: Date.now(),
  });
  target.analytics = analytics;
  saveSchedules(db);
  return { ok: true };
}

export function deleteSchedule(id, teacherUser) {
  const db = loadSchedules();
  const idx = db.schedules.findIndex((s) => s.id === id);
  if (idx === -1) return { error: 'Jadwal tidak ditemukan.', status: 404 };
  const target = db.schedules[idx];
  const isOwner =
    teacherUser.role === 'admin' ||
    String(teacherUser.email || '').toLowerCase() ===
      String(target.teacherEmail || '').toLowerCase();
  if (!isOwner) return { error: 'Akses ditolak.', status: 403 };

  db.schedules.splice(idx, 1);
  for (const c of target.comments || []) delete db.commentLikes?.[c.id];
  if (db.reminders) db.reminders = db.reminders.filter(r => r.scheduleId !== id);
  saveSchedules(db);
  return { ok: true };
}

export function addInterest(
  id,
  {
    name,
    phone = '',
    pin = '',
    comment = '',
    source = '',
    hasAccount = false,
    pushSubscription = null,
    ip = '',
  }
) {
  const cleanName = String(name || '').trim().slice(0, 60);
  if (!cleanName) throw new Error('Nama wajib diisi.');

  const db = loadSchedules();
  const target = db.schedules.find((s) => s.id === id);
  if (!target) throw new Error('Jadwal tidak ditemukan.');

  const cleanIp = String(ip || '').trim();
  if (target.status === 'closed') throw new Error('Kelas sudah ditutup.');
  const cleanPhone = hasAccount ? String(phone || '').trim().slice(0, 24) : '';
  target.interested = target.interested || [];

  const existing = target.interested.find(
    (p) =>
      (cleanIp && p.ip && p.ip === cleanIp) ||
      (cleanPhone && p.phone && p.phone === cleanPhone)
  );
  if (existing) {
    return {
      alreadyRegistered: true,
      existingName: existing.name,
      interestedCount: target.interested.length,
    };
  }

  if (hasAccount) {
    const cleanPin = String(pin || '').trim();
    if (!cleanPhone) throw new Error('Nomor HP wajib diisi untuk akun sementara.');
    if (!/^\d{4}$/.test(cleanPin)) throw new Error('PIN harus 4 digit angka.');
  }

  const entry = {
    id: `int-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    name: cleanName,
    phone: cleanPhone,
    hasAccount: Boolean(hasAccount),
    pinHash: hasAccount ? hashPassword(String(pin).trim()) : '',
    comment: String(comment || '').trim().slice(0, 240),
    source: String(source || '').trim().slice(0, 120),
    ip: cleanIp,
    pushSubscription: pushSubscription || null,
    createdAt: Date.now(),
  };

  target.interested.push(entry);
  saveSchedules(db);

  return {
    alreadyRegistered: false,
    existingName: entry.name,
    interestedCount: target.interested.length,
    entryId: entry.id,
  };
}

export function setScheduleCommentLike(id, commentId, viewer, liked) {
  const key = commentViewerKey(id, viewer);
  if (!key || typeof liked !== 'boolean') throw new Error('Permintaan suka tidak valid.');
  const db = loadSchedules();
  const target = db.schedules.find(s => s.id === id);
  if (!target?.comments?.some(c => c.id === commentId)) throw new Error('Komentar tidak ditemukan.');
  if (target.commentsDisabled) throw new Error('Komentar dinonaktifkan oleh pengajar.');
  // Store viewer hashes outside schedule objects returned by the API.
  db.commentLikes ??= {};
  const likes = new Set(db.commentLikes[commentId]);
  if (likes.has(key) !== liked) {
    if (liked) likes.add(key);
    else likes.delete(key);
    if (likes.size) db.commentLikes[commentId] = [...likes];
    else delete db.commentLikes[commentId];
    saveSchedules(db);
  }
  return { liked, likeCount: likes.size };
}

export function addScheduleComment(id, { authorName = '', text = '', parentId = null }) {
  const cleanText = String(text || '').trim().slice(0, 500);
  if (!cleanText) throw new Error('Komentar tidak boleh kosong.');

  const db = loadSchedules();
  const target = db.schedules.find((s) => s.id === id);
  if (!target) throw new Error('Jadwal tidak ditemukan.');
  if (target.commentsDisabled) {
    throw new Error('Komentar untuk kelas ini sedang dinonaktifkan oleh pengajar.');
  }

  target.comments = target.comments || [];
  if (parentId !== null && !target.comments.some((c) => c.id === parentId)) {
    throw new Error('Komentar yang dibalas sudah tidak tersedia.');
  }

  const comment = {
    parentId,
    id: `cmt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    authorName: String(authorName || '').trim().slice(0, 50) || 'Anonim',
    text: cleanText,
    createdAt: Date.now(),
  };

  target.comments.push(comment);
  if (target.comments.length > 200) {
    for (const c of target.comments.splice(0, target.comments.length - 200)) delete db.commentLikes?.[c.id];
  }
  saveSchedules(db);
  return comment;
}

export function deleteScheduleComment(id, commentId, teacherUser) {
  const db = loadSchedules();
  const target = db.schedules.find((s) => s.id === id);
  if (!target) return { error: 'Jadwal tidak ditemukan.', status: 404 };
  const isOwner =
    teacherUser.role === 'admin' ||
    String(teacherUser.email || '').toLowerCase() ===
      String(target.teacherEmail || '').toLowerCase();
  if (!isOwner) return { error: 'Akses ditolak.', status: 403 };

  if (target.comments?.some(c => c.id === commentId)) delete db.commentLikes?.[commentId];
  target.comments = (target.comments || []).filter((c) => c.id !== commentId);
  saveSchedules(db);
  return { ok: true };
}

function validSubscription(sub) {
  try {
    const url = new URL(sub.endpoint);
    const host = url.hostname;
    const allowed = host === 'fcm.googleapis.com' || host === 'updates.push.services.mozilla.com'
      || host === 'web.push.apple.com' || host.endsWith('.push.apple.com')
      || host.endsWith('.notify.windows.com');
    if (!allowed || url.protocol !== 'https:' || url.port || url.username || url.password) return false;
    const { auth, p256dh } = sub.keys;
    if (typeof auth !== 'string' || typeof p256dh !== 'string' ||
        Buffer.from(auth, 'base64url').length !== 16) return false;
    crypto.ECDH.convertKey(Buffer.from(p256dh, 'base64url'), 'prime256v1');
    return true;
  } catch {
    return false;
  }
}

export function registerScheduleAlerts(subscription) {
  if (!validSubscription(subscription)) throw new Error('Langganan tidak valid.');
  const db = loadSchedules();
  const { endpoint, keys: { auth, p256dh } } = subscription;
  db.scheduleAlerts = (db.scheduleAlerts || []).filter(sub => sub.endpoint !== endpoint);
  db.scheduleAlerts.push({ endpoint, keys: { auth, p256dh } });
  saveSchedules(db);
}

async function notifyNewSchedule(schedule, subscribers) {
  getVapidKeys();
  const payload = JSON.stringify({
    title: 'Jadwal kelas baru di Belajar Bareng',
    body: schedule.className,
    url: `/jadwal/${schedule.id}`,
  });
  const expired = new Set();
  await Promise.allSettled(subscribers.map(async sub => {
    try {
      await webpush.sendNotification(sub, payload);
    } catch (err) {
      if ([404, 410].includes(err.statusCode)) expired.add(sub.endpoint);
    }
  }));
  if (expired.size) {
    const current = loadSchedules();
    current.scheduleAlerts = (current.scheduleAlerts || []).filter(sub => !expired.has(sub.endpoint));
    saveSchedules(current);
  }
}

export function registerScheduleReminder(id, subscription) {
  const db = loadSchedules();
  const schedule = db.schedules.find(s => s.id === id);
  if (!schedule || schedule.status !== 'scheduled' || schedule.scheduledAt <= Date.now()) {
    throw new Error('Pengingat hanya tersedia sebelum kelas dimulai.');
  }
  if (!validSubscription(subscription)) throw new Error('Langganan notifikasi tidak valid.');
  // Keep private subscriptions out of schedule objects returned to teachers.
  db.reminders ??= [];
  const { endpoint, keys: { p256dh, auth } } = subscription;
  const existing = db.reminders.find(r => r.scheduleId === id && r.subscription.endpoint === endpoint);
  const entry = existing || { scheduleId: id };
  entry.subscription = { endpoint, keys: { p256dh, auth } };
  if (!existing) {
    if (schedule.notified1h && schedule.interested?.some(p => p.pushSubscription?.endpoint === endpoint)) {
      entry.sentFor = schedule.scheduledAt;
    }
    db.reminders.push(entry);
  }
  saveSchedules(db);
}

export async function dispatchDueScheduleNotifications() {
  getVapidKeys();
  const db = loadSchedules();
  const now = Date.now();
  const deliveries = [];
  let changed = false;

  for (const s of db.schedules) {
    const diff = s.scheduledAt - now;
    if (s.status !== 'scheduled' || !(diff > 0 && diff <= 3600_000)) continue;
    const subscribers = new Map();
    if (!s.notified1h) {
      s.notified1h = true;
      changed = true;
      for (const { pushSubscription: sub } of s.interested || []) {
        if (validSubscription(sub)) subscribers.set(sub.endpoint, sub);
      }
    }
    for (const entry of db.reminders || []) {
      if (entry.scheduleId !== s.id || entry.sentFor === s.scheduledAt) continue;
      subscribers.set(entry.subscription.endpoint, entry.subscription);
      entry.sentFor = s.scheduledAt;
      changed = true;
    }
    const minutes = Math.ceil(diff / 60000);
    const payload = JSON.stringify({
      title: `Kelas "${s.className}" dimulai ${minutes === 60 ? '1 jam' : minutes + ' menit'} lagi!`,
      body: `Pengajar: ${s.teacherName} • Kode: ${s.roomCode}`,
      url: `/jadwal/${s.id}`,
    });
    for (const sub of subscribers.values()) deliveries.push({ sub, payload });
  }

  // Persist before waiting for network I/O so new comments are never overwritten.
  if (changed) saveSchedules(db);
  await Promise.allSettled(deliveries.map(async ({ sub, payload }) => webpush.sendNotification(sub, payload)));
}
