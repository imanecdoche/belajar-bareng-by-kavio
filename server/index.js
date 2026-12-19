import http from 'node:http';
import crypto from 'node:crypto';
import { loadEnvFile } from 'node:process';
import { WebSocketServer } from 'ws';
import { sendScheduleAnnouncement, startDiscordBot } from './discordBot.js';
import {
  verifyGoogleIdToken,
  authenticateWithPassword,
  signSessionToken,
  verifySessionToken,
  upsertSignedInUser,
  updateOwnProfile,
  getUserByEmail,
  getEffectivePlan,
  listAllUsers,
  adminUpdateUser,
} from './authStore.js';
import {
  getVapidKeys,
  listSchedulesForTeacher,
  listPublicSchedules,
  getPublicScheduleById,
  createSchedule,
  createDirectClassSession,
  updateSchedule,
  isScheduledRoomClosed,
  markScheduleLiveByRoomCode,
  recordScheduleClassEnd,
  openScheduleFeedbackByRoomCode,
  addScheduleFeedbackByRoomCode,
  deleteSchedule,
  addInterest,
  registerScheduleReminder,
  registerScheduleAlerts,
  addScheduleComment,
  setScheduleCommentLike,
  deleteScheduleComment,
  dispatchDueScheduleNotifications,
} from './scheduleStore.js';

try {
  loadEnvFile(new URL('./.env', import.meta.url));
} catch {
  // Environment variables may be provided by the process manager instead.
}

const PORT = Number(process.env.PORT || 4080);

// Room registry: roomCode -> { code, hostPeerId, peers: Map<peerId, Peer>, snapshot: { slides, activeSlideIndex, boardTheme, showGrid } }
const rooms = new Map();
const POINTER_COLORS = [
  '#0052FF', '#E11D48', '#16A34A', '#D97706',
  '#7C3AED', '#0891B2', '#DB2777', '#65A30D',
];

function generatePeerId() {
  return crypto.randomBytes(6).toString('hex');
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 3; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const code = `KAV-${suffix}`;
  return rooms.has(code) || isScheduledRoomClosed(code) ? generateRoomCode() : code;
}

function normalizeRoomCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room, payload, excludePeerId = null) {
  const data = JSON.stringify(payload);
  for (const [peerId, peer] of room.peers.entries()) {
    if (peerId !== excludePeerId && peer.ws.readyState === 1) {
      peer.ws.send(data);
    }
  }
}

// Pointer movement is transient. If a slow client is already backed up, drop
// this frame and let the next delta catch up instead of adding latency.
function broadcastBoardPatch(room, patch, excludePeerId = null) {
  const data = JSON.stringify({ type: 'board:patch', patch });
  for (const [peerId, peer] of room.peers.entries()) {
    if (
      peerId !== excludePeerId &&
      peer.ws.readyState === 1 &&
      peer.ws.bufferedAmount < 256 * 1024
    ) {
      peer.ws.send(data);
    }
  }
}

function applyBoardPatch(snapshot, patch) {
  if (!snapshot || !Array.isArray(snapshot.slides) || !patch) return snapshot;
  const slideIndex = Number(patch.slideIndex);
  if (!Number.isInteger(slideIndex) || slideIndex < 0 || slideIndex >= snapshot.slides.length) {
    return snapshot;
  }
  const slide = snapshot.slides[slideIndex];
  const removed = new Set(Array.isArray(patch.removedIds) ? patch.removedIds : []);
  const upserts = Array.isArray(patch.upserts) ? patch.upserts.filter((item) => item?.id) : [];
  const upsertById = new Map(upserts.map((item) => [item.id, item]));
  const nextItems = [];
  const seen = new Set();
  for (const item of Array.isArray(slide.items) ? slide.items : []) {
    if (!item?.id || removed.has(item.id)) continue;
    nextItems.push(upsertById.get(item.id) || item);
    seen.add(item.id);
  }
  for (const item of upserts) {
    if (!seen.has(item.id)) nextItems.push(item);
  }
  const slides = snapshot.slides.slice();
  slides[slideIndex] = { ...slide, items: nextItems };
  return { ...snapshot, slides };
}

function getRoomRoster(room) {
  const list = [];
  for (const [peerId, peer] of room.peers.entries()) {
    list.push({
      peerId,
      name: peer.name,
      role: peer.role,
      handRaised: Boolean(peer.handRaised),
      micMuted: Boolean(peer.micMuted),
    });
  }
  return list;
}

function normalizeRoomSettings(raw = {}, prev = null) {
  const base = prev || {
    pinEnabled: false,
    pin: '',
    requireApproval: false,
    maxParticipants: 0,
    chatDisabled: false,
    allowBoardDownload: true,
    locked: false,
  };
  const pinDigits =
    raw.pin !== undefined ? String(raw.pin || '').replace(/\D/g, '').slice(0, 6) : base.pin;
  const pinEnabled =
    raw.pinEnabled !== undefined ? Boolean(raw.pinEnabled) : base.pinEnabled;
  const maxVal =
    raw.maxParticipants !== undefined ? Number(raw.maxParticipants) : base.maxParticipants;
  return {
    pinEnabled: pinEnabled && pinDigits.length === 6,
    pin: pinDigits,
    requireApproval:
      raw.requireApproval !== undefined ? Boolean(raw.requireApproval) : base.requireApproval,
    maxParticipants: Number.isFinite(maxVal) && maxVal > 0 ? Math.min(500, Math.floor(maxVal)) : 0,
    chatDisabled:
      raw.chatDisabled !== undefined ? Boolean(raw.chatDisabled) : base.chatDisabled,
    allowBoardDownload:
      raw.allowBoardDownload !== undefined
        ? Boolean(raw.allowBoardDownload)
        : base.allowBoardDownload,
    locked: raw.locked !== undefined ? Boolean(raw.locked) : base.locked,
  };
}

function getPublicRoomSettings(settings) {
  const s = normalizeRoomSettings(settings);
  return {
    pinEnabled: s.pinEnabled,
    requireApproval: s.requireApproval,
    maxParticipants: s.maxParticipants,
    chatDisabled: s.chatDisabled,
    allowBoardDownload: s.allowBoardDownload,
    locked: s.locked,
  };
}

function getPendingRequestsList(room) {
  if (!room?.pendingRequests) return [];
  return Array.from(room.pendingRequests.values()).map((r) => ({
    peerId: r.peerId,
    name: r.name,
    requestedAt: r.requestedAt,
  }));
}

function getStudentCount(room) {
  let count = 0;
  for (const p of room.peers.values()) {
    if (p.role === 'client') count += 1;
  }
  return count;
}

function notifyHostPendingRequests(room, newRequest = null) {
  if (!room?.hostPeerId) return;
  const host = room.peers.get(room.hostPeerId);
  if (!host) return;
  sendJson(host.ws, {
    type: 'room:pending_requests',
    pendingRequests: getPendingRequestsList(room),
    newRequest,
  });
}

function broadcastRoomSettings(room) {
  const publicSettings = getPublicRoomSettings(room.settings);
  for (const p of room.peers.values()) {
    sendJson(p.ws, {
      type: 'room:settings',
      settings: p.role === 'server' ? room.settings : publicSettings,
    });
  }
}

function completeStudentJoin(room, peer, name) {
  if (room.emptyTimer) {
    clearTimeout(room.emptyTimer);
    room.emptyTimer = null;
  }
  leaveCurrentRoom(peer);
  peer.pendingRoomCode = null;
  peer.roomCode = room.code;
  peer.role = 'client';
  peer.name = String(name || 'Siswa').trim().slice(0, 60);
  peer.handRaised = false;
  peer.micMuted = true;
  if (!peer.pointerColor) {
    peer.pointerColor = POINTER_COLORS[(room.pointerColorIndex || 0) % POINTER_COLORS.length];
    room.pointerColorIndex = (room.pointerColorIndex || 0) + 1;
  }
  room.peers.set(peer.peerId, peer);
  const currentClients = Array.from(room.peers.values()).filter((item) => item.role === 'client').length;
  room.participantCount = (room.participantCount || 0) + 1;
  room.peakParticipants = Math.max(room.peakParticipants || 0, currentClients);

  sendJson(peer.ws, {
    type: 'room:joined',
    roomCode: room.code,
    peerId: peer.peerId,
    role: 'client',
    hostPeerId: room.hostPeerId,
    startedAt: room.startedAt,
    pointerColor: peer.pointerColor,
    allStudentsMuted: Boolean(room.allStudentsMuted),
    scheduleId: room.scheduleId || null,
    isDirect: Boolean(room.isDirect),
    settings: getPublicRoomSettings(room.settings),
    snapshot: room.snapshot,
    blankStates: room.blankStates || {},
    messages: room.messages || [],
    activePoll: room.activePoll || null,
    isRecording: Boolean(room.isRecording),
    peers: getRoomRoster(room),
  });

  broadcastRoom(
    room,
    {
      type: 'peer:joined',
      peerId: peer.peerId,
      role: 'client',
      name: peer.name,
    },
    peer.peerId
  );
  broadcastRoster(room);
}

const NO_HOST_GRACE_MS = 30 * 60 * 1000; // keep a disconnected class recoverable for 30 minutes

function scheduleNoHostClose(room) {
  if (!room) return;
  if (room.noHostTimer) {
    clearTimeout(room.noHostTimer);
    room.noHostTimer = null;
  }
  room.noHostTimer = setTimeout(() => {
    const current = rooms.get(room.code);
    if (!current) return;
    if (current.hostPeerId && current.peers.has(current.hostPeerId)) {
      current.noHostTimer = null;
      return;
    }
    current.noHostTimer = null;
    // A dropped teacher connection is recoverable. Keep the room and its
    // schedule live so the teacher can reconnect with the same code; the
    // normal empty-room timer still removes rooms that nobody is using.
    broadcastRoom(current, {
      type: 'room:teacher_absent',
      message: 'Koneksi pengajar terputus sementara. Ruang kelas tetap menunggu pengajar.',
    });
    broadcastRoster(current);
  }, NO_HOST_GRACE_MS);
}

function sendRosterNow(room) {
  broadcastRoom(room, {
    type: 'room:roster',
    peers: getRoomRoster(room),
    hostConnected: Boolean(room.hostPeerId && room.peers.has(room.hostPeerId)),
    allStudentsMuted: Boolean(room.allStudentsMuted),
  });
}

// Joining many students at once should produce one fresh roster frame, not a
// queue of nearly identical rosters for every intermediate join.
function broadcastRoster(room) {
  if (!room || room.rosterTimer) return;
  room.rosterTimer = setTimeout(() => {
    room.rosterTimer = null;
    if (rooms.get(room.code) === room) sendRosterNow(room);
  }, 75);
}

function leaveCurrentRoom(peer) {
  if (!peer) return;
  if (peer.pendingRoomCode) {
    const pendingRoom = rooms.get(peer.pendingRoomCode);
    if (pendingRoom?.pendingRequests?.delete(peer.peerId)) {
      notifyHostPendingRequests(pendingRoom);
    }
    peer.pendingRoomCode = null;
  }
  if (!peer.roomCode) return;
  const room = rooms.get(peer.roomCode);
  if (!room) {
    peer.roomCode = null;
    return;
  }

  room.peers.delete(peer.peerId);
  if (room.hostPeerId === peer.peerId) {
    room.hostPeerId = null;
    scheduleNoHostClose(room);
  }

  if (room.blankStates) {
    for (const [blankId, st] of Object.entries(room.blankStates)) {
      if (st && st.lockedByPeerId === peer.peerId) {
        st.lockedByPeerId = null;
        st.lockedByName = '';
        broadcastRoom(room, { type: 'blank:state', blankId, state: st });
      }
    }
  }

  broadcastRoom(room, {
    type: 'peer:left',
    peerId: peer.peerId,
    role: peer.role,
    name: peer.name,
  });

  if (room.peers.size === 0) {
    // Keep empty room snapshot for 15 minutes in case teacher refreshes briefly
    room.emptyTimer = setTimeout(() => {
      const current = rooms.get(room.code);
      if (current && current.peers.size === 0) {
        rooms.delete(room.code);
      }
    }, 15 * 60 * 1000);
  } else {
    broadcastRoster(room);
  }

  peer.roomCode = null;
}

function readRequestJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload terlalu besar.'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON tidak valid.'));
      }
    });
    req.on('error', reject);
  });
}

function sendHttpJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Comment-Viewer',
  });
  res.end(JSON.stringify(payload));
}

function getBearerUser(req) {
  const authHeader = String(req.headers?.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const claims = verifySessionToken(token);
  if (!claims?.email) return null;
  return getUserByEmail(claims.email);
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Comment-Viewer',
    });
    res.end();
    return;
  }

  if (urlPath === '/health') {
    sendHttpJson(res, 200, {
      ok: true,
      rooms: rooms.size,
      uptimeSec: Math.round(process.uptime()),
    });
    return;
  }

  if (urlPath === '/api/auth/login' && req.method === 'POST') {
    try {
      const body = await readRequestJson(req);
      const user = authenticateWithPassword({
        email: body.email,
        password: body.password,
      });
      if (user.status === 'suspended') {
        sendHttpJson(res, 403, { error: 'Akun Anda sedang dinonaktifkan oleh admin.' });
        return;
      }
      const token = signSessionToken({ email: user.email, role: user.role });
      sendHttpJson(res, 200, { token, user });
    } catch (err) {
      sendHttpJson(res, 401, { error: err?.message || 'Email atau password salah.' });
    }
    return;
  }

  if (urlPath === '/api/auth/google' && req.method === 'POST') {
    try {
      const body = await readRequestJson(req);
      const profile = await verifyGoogleIdToken(body.credential);
      const user = upsertSignedInUser(profile);
      if (user.status === 'suspended') {
        sendHttpJson(res, 403, { error: 'Akun Anda sedang dinonaktifkan oleh admin.' });
        return;
      }
      const token = signSessionToken({ email: user.email, role: user.role });
      sendHttpJson(res, 200, { token, user });
    } catch (err) {
      sendHttpJson(res, 401, { error: err?.message || 'Autentikasi Google gagal.' });
    }
    return;
  }

  if (urlPath === '/api/auth/profile' && req.method === 'POST') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Masuk kembali untuk mengubah profil.' });
      return;
    }
    if (user.status === 'suspended') {
      sendHttpJson(res, 403, { error: 'Akun Anda sedang dinonaktifkan.' });
      return;
    }
    try {
      const body = await readRequestJson(req);
      const name = typeof body?.name === 'string' ? body.name.trim() : '';
      if (!name || name.length > 60 || /[\x00-\x1F\x7F]/.test(name)) {
        sendHttpJson(res, 400, { error: 'Isi nama dengan 1–60 karakter.' });
        return;
      }
      const updated = updateOwnProfile(user.email, name);
      if (!updated) {
        sendHttpJson(res, 403, { error: 'Akun tidak tersedia.' });
        return;
      }
      sendHttpJson(res, 200, { user: updated });
    } catch {
      sendHttpJson(res, 500, { error: 'Nama belum tersimpan.' });
    }
    return;
  }

  if (urlPath === '/api/auth/me' && req.method === 'GET') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Sesi tidak valid atau sudah berakhir.' });
      return;
    }
    sendHttpJson(res, 200, { user });
    return;
  }

  if (urlPath === '/api/admin/overview' && req.method === 'GET') {
    const admin = getBearerUser(req);
    if (!admin || admin.role !== 'admin') {
      sendHttpJson(res, 403, { error: 'Akses khusus admin.' });
      return;
    }
    const users = listAllUsers();
    let totalStudents = 0;
    for (const r of rooms.values()) {
      totalStudents += getStudentCount(r);
    }
    const stats = {
      totalUsers: users.length,
      proUsers: users.filter((u) => u.plan === 'pro' && u.status === 'active').length,
      freeUsers: users.filter((u) => u.plan === 'free' && u.status === 'active').length,
      suspendedUsers: users.filter((u) => u.status === 'suspended').length,
      activeRooms: rooms.size,
      totalStudents,
    };
    sendHttpJson(res, 200, { stats, users });
    return;
  }

  if (urlPath === '/api/admin/user' && req.method === 'POST') {
    const admin = getBearerUser(req);
    if (!admin || admin.role !== 'admin') {
      sendHttpJson(res, 403, { error: 'Akses khusus admin.' });
      return;
    }
    try {
      const body = await readRequestJson(req);
      const updated = adminUpdateUser({
        email: body.email,
        name: body.name,
        password: body.password,
        plan: body.plan,
        status: body.status,
        addDays: typeof body.addDays === 'number' ? body.addDays : undefined,
        expiresAt: body.expiresAt,
        role: body.role,
        notes: body.notes,
      });
      sendHttpJson(res, 200, { user: updated });
    } catch (err) {
      sendHttpJson(res, 400, { error: err?.message || 'Gagal memperbarui pengguna.' });
    }
    return;
  }

  if (urlPath === '/api/push/vapid-public-key' && req.method === 'GET') {
    const { publicKey } = getVapidKeys();
    sendHttpJson(res, 200, { publicKey });
    return;
  }

  if (urlPath === '/api/push/new-schedules' && req.method === 'POST') {
    try {
      const { subscription } = await readRequestJson(req);
      registerScheduleAlerts(subscription);
      sendHttpJson(res, 200, { ok: true });
    } catch {
      sendHttpJson(res, 400, { error: 'Notifikasi jadwal baru belum bisa diaktifkan.' });
    }
    return;
  }

  if (urlPath === '/api/schedules' && req.method === 'GET') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Harap masuk dengan akun pengajar.' });
      return;
    }
    const schedules = listSchedulesForTeacher(user.email, user.role === 'admin');
    sendHttpJson(res, 200, { schedules });
    return;
  }

  if (urlPath === '/api/schedules/public' && req.method === 'GET') {
    sendHttpJson(res, 200, { schedules: listPublicSchedules() });
    return;
  }

  if (urlPath === '/api/schedules/feedback' && req.method === 'POST') {
    try {
      const body = await readRequestJson(req);
      const result = addScheduleFeedbackByRoomCode(body.roomCode, body);
      sendHttpJson(res, result.status || 200, result);
    } catch (err) {
      sendHttpJson(res, 400, { error: err?.message || 'Gagal menyimpan umpan balik.' });
    }
    return;
  }

  if (urlPath === '/api/schedules' && req.method === 'POST') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Harap masuk dengan akun pengajar.' });
      return;
    }
    try {
      const body = await readRequestJson(req);
      const schedule = createSchedule({
        teacherEmail: user.email,
        teacherName: body.teacherName || user.name,
        roomCode: body.roomCode,
        className: body.className,
        material: body.material,
        scheduledAt: body.scheduledAt,
        settings: body.settings,
        allStudentsMuted: body.allStudentsMuted,
        templateSnapshot: body.templateSnapshot,
      });
      sendHttpJson(res, 201, { schedule });
    } catch (err) {
      sendHttpJson(res, 400, { error: err?.message || 'Gagal membuat jadwal kelas.' });
    }
    return;
  }

  if (urlPath === '/api/schedules/public' && req.method === 'GET') {
    sendHttpJson(res, 200, { schedules: listPublicSchedules() });
    return;
  }

  const discordAnnouncementMatch = urlPath.match(/^\/api\/schedules\/([a-z0-9]+)\/discord-announcement$/);
  if (discordAnnouncementMatch && req.method === 'POST') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Harap masuk sebagai pembuat jadwal.' });
      return;
    }
    const schedule = getPublicScheduleById(discordAnnouncementMatch[1], user);
    if (!schedule?.isOwner) {
      sendHttpJson(res, 403, { error: 'Hanya pembuat jadwal yang dapat mengirim pengumuman.' });
      return;
    }
    try {
      const result = await sendScheduleAnnouncement(schedule);
      sendHttpJson(res, 200, { ok: true, ...result });
    } catch (err) {
      sendHttpJson(res, 502, { error: err?.message || 'Gagal mengirim pengumuman Discord.' });
    }
    return;
  }

  const scheduleMatch = urlPath.match(/^\/api\/schedules\/([a-z0-9]+)$/);
  if (scheduleMatch && req.method === 'GET') {
    const viewer = getBearerUser(req);
    const viewerIp = String(
      req.headers['cf-connecting-ip'] ||
        String(req.headers['x-forwarded-for'] || '').split(',')[0] ||
        req.socket?.remoteAddress ||
        ''
    ).trim();
    const schedule = getPublicScheduleById(scheduleMatch[1], viewer, viewerIp, req.headers['x-comment-viewer']);
    if (!schedule) {
      sendHttpJson(res, 404, { error: 'Jadwal kelas tidak ditemukan.' });
      return;
    }
    sendHttpJson(res, 200, { schedule });
    return;
  }

  if (scheduleMatch && req.method === 'PATCH') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Harap masuk dengan akun pengajar.' });
      return;
    }
    try {
      const body = await readRequestJson(req);
      const scheduleId = scheduleMatch[1];
      const activeRoom = body.status === 'closed'
        ? [...rooms.values()].find(room => room.scheduleId === scheduleId)
        : null;
      const result = updateSchedule(scheduleId, user, body, activeRoom);
      if (result.error) {
        sendHttpJson(res, result.status || 400, { error: result.error });
        return;
      }
      if (body.status === 'closed' && activeRoom) {
        const event = { type: 'room:closed', scheduleId };
        broadcastRoom(activeRoom, event);
        for (const peer of activeRoom.peers.values()) peer.roomCode = null;
        for (const { peer } of activeRoom.pendingRequests?.values() || []) {
          peer.pendingRoomCode = null;
          sendJson(peer.ws, event);
        }
        clearTimeout(activeRoom.emptyTimer);
        clearTimeout(activeRoom.noHostTimer);
        clearTimeout(activeRoom.rosterTimer);
        rooms.delete(activeRoom.code);
      }
      sendHttpJson(res, 200, { schedule: result.schedule });
    } catch (err) {
      sendHttpJson(res, 400, { error: err?.message || 'Gagal memperbarui jadwal.' });
    }
    return;
  }

  if (scheduleMatch && req.method === 'DELETE') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Harap masuk dengan akun pengajar.' });
      return;
    }
    const result = deleteSchedule(scheduleMatch[1], user);
    if (result.error) {
      sendHttpJson(res, result.status || 400, { error: result.error });
      return;
    }
    sendHttpJson(res, 200, { ok: true });
    return;
  }

  const interestMatch = urlPath.match(/^\/api\/schedules\/([a-z0-9]+)\/interest$/);
  if (interestMatch && req.method === 'POST') {
    try {
      const body = await readRequestJson(req);
      const clientIp = String(
        req.headers['cf-connecting-ip'] ||
          String(req.headers['x-forwarded-for'] || '').split(',')[0] ||
          req.socket?.remoteAddress ||
          ''
      ).trim();
      const result = addInterest(interestMatch[1], { ...body, ip: clientIp });
      sendHttpJson(res, result.alreadyRegistered ? 200 : 201, result);
    } catch (err) {
      sendHttpJson(res, 400, { error: err?.message || 'Gagal mendaftarkan ketertarikan.' });
    }
    return;
  }

  const reminderMatch = urlPath.match(/^\/api\/schedules\/([a-z0-9]+)\/reminders$/);
  if (reminderMatch && req.method === 'POST') {
    try {
      const { subscription } = await readRequestJson(req);
      registerScheduleReminder(reminderMatch[1], subscription);
      sendHttpJson(res, 200, { ok: true });
    } catch (err) {
      sendHttpJson(res, 400, { error: err.message || 'Pengingat gagal diaktifkan.' });
    }
    return;
  }

  const commentPostMatch = urlPath.match(/^\/api\/schedules\/([a-z0-9]+)\/comments$/);
  if (commentPostMatch && req.method === 'POST') {
    try {
      const body = await readRequestJson(req);
      const comment = addScheduleComment(commentPostMatch[1], body);
      sendHttpJson(res, 201, { comment });
    } catch (err) {
      sendHttpJson(res, 400, { error: err?.message || 'Gagal mengirim komentar.' });
    }
    return;
  }

  const likeMatch = urlPath.match(/^\/api\/schedules\/([a-z0-9]+)\/comments\/([a-z0-9-]+)\/like$/i);
  if (likeMatch && req.method === 'POST') {
    try {
      const { liked } = await readRequestJson(req);
      const result = setScheduleCommentLike(likeMatch[1], likeMatch[2], req.headers['x-comment-viewer'], liked);
      sendHttpJson(res, 200, result);
    } catch (err) {
      sendHttpJson(res, 400, { error: err.message || 'Gagal menyimpan suka.' });
    }
    return;
  }

  const commentDelMatch = urlPath.match(/^\/api\/schedules\/([a-z0-9]+)\/comments\/([a-z0-9-]+)$/i);
  if (commentDelMatch && req.method === 'DELETE') {
    const user = getBearerUser(req);
    if (!user) {
      sendHttpJson(res, 401, { error: 'Harap masuk dengan akun pengajar.' });
      return;
    }
    const result = deleteScheduleComment(commentDelMatch[1], commentDelMatch[2], user);
    if (result.error) {
      sendHttpJson(res, result.status || 400, { error: result.error });
      return;
    }
    sendHttpJson(res, 200, { ok: true });
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Belajar Bareng by Kavio Academy Realtime Server');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  const peer = {
    peerId: generatePeerId(),
    ws,
    roomCode: null,
    role: 'client',
    name: 'Peserta',
    handRaised: false,
    micMuted: true,
  };

  sendJson(ws, { type: 'welcome', peerId: peer.peerId });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong', ts: msg.ts || Date.now() });
      return;
    }

    if (msg.type === 'room:create') {
      leaveCurrentRoom(peer);
      let teacherUser = null;
      if (msg.authToken) {
        const claims = verifySessionToken(msg.authToken);
        if (claims?.email) {
          teacherUser = getUserByEmail(claims.email);
        }
      }
      if (teacherUser?.status === 'suspended') {
        sendJson(ws, {
          type: 'room:error',
          code: 'ACCOUNT_SUSPENDED',
          message: 'Akun Anda sedang dinonaktifkan oleh admin.',
        });
        return;
      }
      const teacherPlan = teacherUser ? getEffectivePlan(teacherUser) : 'free';
      const enforcePlanSettings = (s) => {
        if (teacherPlan === 'pro') return s;
        return {
          ...s,
          pinEnabled: false,
          pin: '',
          requireApproval: false,
          chatDisabled: false,
          maxParticipants:
            s.maxParticipants > 0 ? Math.min(5, s.maxParticipants) : 5,
        };
      };

      const requestedCode = normalizeRoomCode(msg.roomCode);
      if (requestedCode && isScheduledRoomClosed(requestedCode)) {
        sendJson(ws, { type: 'room:error', code: 'ROOM_CLOSED', message: 'Kelas sudah ditutup oleh pemilik jadwal.' });
        return;
      }
      const code = requestedCode || generateRoomCode();
      let room = rooms.get(code);
      const initialSettings = enforcePlanSettings(normalizeRoomSettings(msg.settings || {}));
      const initialAllMuted = Boolean(msg.allStudentsMuted);
      if (!room) {
        room = {
          code,
          hostPeerId: peer.peerId,
          hostEmail: teacherUser?.email || '',
          hostPlan: teacherPlan,
          peers: new Map(),
          pendingRequests: new Map(),
          snapshot: msg.initialSnapshot || null,
          blankStates: {},
          messages: [],
          activePoll: null,
          isRecording: false,
          settings: initialSettings,
          startedAt: Date.now(),
          allStudentsMuted: initialAllMuted,
          emptyTimer: null,
          noHostTimer: null,
          participantCount: 0,
          peakParticipants: 0,
          pointerColorIndex: 0,
          scheduleId: null,
          isDirect: false,
        };
        rooms.set(code, room);
      } else {
        // Block duplicate room code if another teacher is currently active in this room
        if (room.hostPeerId && room.hostPeerId !== peer.peerId && room.peers.has(room.hostPeerId)) {
          sendJson(ws, {
            type: 'room:error',
            code: 'ROOM_IN_USE',
            roomCode: code,
            message: `Kode kelas "${code}" sedang digunakan oleh pengajar lain. Gunakan kode lain atau kosongkan untuk kode otomatis.`,
          });
          return;
        }
        if (room.emptyTimer) {
          clearTimeout(room.emptyTimer);
          room.emptyTimer = null;
        }
        if (room.noHostTimer) {
          clearTimeout(room.noHostTimer);
          room.noHostTimer = null;
        }
        room.hostPeerId = peer.peerId;
        room.hostEmail = teacherUser?.email || room.hostEmail || '';
        room.hostPlan = teacherPlan;
        if (!room.pendingRequests) room.pendingRequests = new Map();
        if (msg.settings) {
          room.settings = enforcePlanSettings(normalizeRoomSettings(msg.settings, room.settings));
        } else {
          room.settings = enforcePlanSettings(room.settings || {});
        }
        if (typeof msg.allStudentsMuted === 'boolean') {
          room.allStudentsMuted = msg.allStudentsMuted;
        }
        if (!room.startedAt) {
          room.startedAt = Date.now();
        }
        if (msg.initialSnapshot && !room.snapshot) {
          room.snapshot = msg.initialSnapshot;
        }
      }

      // Starting the room is the source of truth for a scheduled class. This
      // keeps public schedule pages in sync even if the teacher entered from
      // another route or the preliminary PATCH was delayed.
      const linkedSchedule = markScheduleLiveByRoomCode(code, teacherUser);
      if (!room.scheduleId && linkedSchedule) {
        room.scheduleId = linkedSchedule.id;
        room.isDirect = false;
      }
      if (!room.scheduleId && teacherUser?.email) {
        const directSession = createDirectClassSession({
          teacherEmail: teacherUser.email,
          teacherName: msg.name,
          roomCode: code,
          className: msg.className,
          settings: initialSettings,
          allStudentsMuted: initialAllMuted,
          startedAt: room.startedAt,
        });
        room.scheduleId = directSession.id;
        room.isDirect = true;
      }

      peer.roomCode = code;
      peer.role = 'server';
      peer.isAdmin = teacherUser?.role === 'admin';
      peer.name = String(msg.name || 'Guru KAVIO').trim().slice(0, 60);
      peer.handRaised = false;
      peer.micMuted = Boolean(msg.micMuted);
      room.peers.set(peer.peerId, peer);

      sendJson(ws, {
        type: 'room:joined',
        roomCode: code,
        peerId: peer.peerId,
        role: 'server',
        startedAt: room.startedAt,
        scheduleId: room.scheduleId || null,
        isDirect: Boolean(room.isDirect),
        allStudentsMuted: Boolean(room.allStudentsMuted),
        hostPlan: room.hostPlan || 'free',
        settings: room.settings,
        pendingRequests: getPendingRequestsList(room),
        snapshot: room.snapshot,
        blankStates: room.blankStates || {},
        messages: room.messages || [],
        activePoll: room.activePoll || null,
        isRecording: Boolean(room.isRecording),
        peers: getRoomRoster(room),
      });
      // Notify any waiting/existing students so they reconnect audio to the new/returning teacher
      broadcastRoom(
        room,
        {
          type: 'peer:joined',
          peerId: peer.peerId,
          role: 'server',
          name: peer.name,
        },
        peer.peerId
      );
      broadcastRoster(room);
      return;
    }

    if (msg.type === 'room:cancel_request') {
      if (peer.pendingRoomCode) {
        const pendingRoom = rooms.get(peer.pendingRoomCode);
        if (pendingRoom?.pendingRequests?.delete(peer.peerId)) {
          notifyHostPendingRequests(pendingRoom);
        }
        peer.pendingRoomCode = null;
      }
      return;
    }

    if (msg.type === 'room:join') {
      const code = normalizeRoomCode(msg.roomCode);
      const room = rooms.get(code);
      if (!room) {
        const closed = isScheduledRoomClosed(code);
        sendJson(ws, {
          type: 'room:error',
          code: closed ? 'ROOM_CLOSED' : 'ROOM_NOT_FOUND',
          roomCode: code,
          message: closed ? 'Kelas sudah ditutup oleh pemilik jadwal.'
            : `Kelas dengan kode "${code || '-'}" tidak ditemukan atau belum dimulai Guru.`,
        });
        return;
      }

      const settings = normalizeRoomSettings(room.settings);

      if (settings.locked) {
        sendJson(ws, {
          type: 'room:error',
          code: 'ROOM_LOCKED',
          roomCode: code,
          message: 'Ruang kelas sedang dikunci oleh guru.',
        });
        return;
      }

      if (settings.maxParticipants > 0 && getStudentCount(room) >= settings.maxParticipants) {
        sendJson(ws, {
          type: 'room:error',
          code: 'ROOM_FULL',
          roomCode: code,
          message: `Maaf, ruang kelas sudah penuh (maksimal ${settings.maxParticipants} peserta).`,
        });
        return;
      }

      if (settings.pinEnabled && settings.pin) {
        const providedPin = String(msg.pin || '').replace(/\D/g, '').slice(0, 6);
        if (!providedPin) {
          sendJson(ws, {
            type: 'room:pin_required',
            roomCode: code,
          });
          return;
        }
        if (providedPin !== settings.pin) {
          sendJson(ws, {
            type: 'room:pin_invalid',
            roomCode: code,
            message: 'PIN 6 digit salah. Silakan periksa kembali.',
          });
          return;
        }
      }

      const cleanName = String(msg.name || 'Siswa').trim().slice(0, 60);

      if (settings.requireApproval) {
        if (!room.pendingRequests) room.pendingRequests = new Map();
        leaveCurrentRoom(peer);
        peer.pendingRoomCode = code;
        peer.name = cleanName;
        const reqObj = {
          peerId: peer.peerId,
          name: cleanName,
          peer,
          requestedAt: Date.now(),
        };
        room.pendingRequests.set(peer.peerId, reqObj);
        sendJson(ws, {
          type: 'room:waiting_approval',
          roomCode: code,
        });
        notifyHostPendingRequests(room, {
          peerId: reqObj.peerId,
          name: reqObj.name,
          requestedAt: reqObj.requestedAt,
        });
        return;
      }

      completeStudentJoin(room, peer, cleanName);
      return;
    }

    if (!peer.roomCode) return;
    const room = rooms.get(peer.roomCode);
    if (!room) return;

    if (msg.type === 'room:pause') {
      if (peer.role !== 'server') return;
      const showPromo = peer.isAdmin && msg.showPromo === true;
      if (showPromo) {
        openScheduleFeedbackByRoomCode(room.code, room.hostEmail);
      }
      if (room.emptyTimer) {
        clearTimeout(room.emptyTimer);
        room.emptyTimer = null;
      }
      if (room.noHostTimer) {
        clearTimeout(room.noHostTimer);
        room.noHostTimer = null;
      }
      broadcastRoom(
        room,
        {
          type: 'room:paused',
          roomCode: room.code,
          showPromo,
          message: 'Sesi ditutup sementara oleh pengajar. Jadwal tetap tersedia untuk masuk kembali.',
        },
        peer.peerId
      );
      if (room.pendingRequests) {
        for (const request of room.pendingRequests.values()) {
          request.peer.pendingRoomCode = null;
          sendJson(request.peer.ws, {
            type: 'room:paused',
            roomCode: room.code,
            showPromo,
            message: 'Sesi ditutup sementara oleh pengajar. Jadwal tetap tersedia untuk masuk kembali.',
          });
        }
        room.pendingRequests.clear();
      }
      for (const participant of room.peers.values()) {
        participant.roomCode = null;
      }
      room.peers.clear();
      room.hostPeerId = null;
      rooms.delete(room.code);
      return;
    }

    if (msg.type === 'room:end') {
      if (peer.role !== 'server') return;
      recordScheduleClassEnd(room.code, room.hostEmail, {
        scheduleId: room.scheduleId,
        participantCount: room.participantCount || 0,
        peakParticipants: room.peakParticipants || 0,
      });
      if (room.emptyTimer) {
        clearTimeout(room.emptyTimer);
        room.emptyTimer = null;
      }
      broadcastRoom(
        room,
        {
          type: 'room:ended',
          roomCode: room.code,
          endedBy: peer.name,
          showPromo: peer.isAdmin && msg.showPromo === true,
          message: 'Sesi belajar telah diakhiri oleh pengajar.',
        },
        peer.peerId
      );
      for (const p of room.peers.values()) {
        p.roomCode = null;
      }
      room.peers.clear();
      rooms.delete(room.code);
      return;
    }

    if (msg.type === 'host:kick') {
      if (peer.role !== 'server') return;
      const target = room.peers.get(msg.targetPeerId);
      if (!target || target.role !== 'client') return;
      sendJson(target.ws, {
        type: 'room:kicked',
        message: 'Kamu telah dikeluarkan dari kelas oleh pengajar.',
      });
      room.peers.delete(target.peerId);
      target.roomCode = null;
      broadcastRoom(room, {
        type: 'peer:left',
        peerId: target.peerId,
        role: 'client',
        name: target.name,
        kicked: true,
      });
      broadcastRoster(room);
      return;
    }

    if (msg.type === 'host:mute-peer') {
      if (peer.role !== 'server') return;
      const target = room.peers.get(msg.targetPeerId);
      if (!target || target.role !== 'client') return;
      target.micMuted = Boolean(msg.muted);
      sendJson(target.ws, {
        type: 'mic:force',
        muted: target.micMuted,
        by: peer.name,
      });
      broadcastRoster(room);
      return;
    }

    if (msg.type === 'host:mute-all') {
      if (peer.role !== 'server') return;
      room.allStudentsMuted = Boolean(msg.muted);
      for (const p of room.peers.values()) {
        if (p.role === 'client') {
          p.micMuted = room.allStudentsMuted;
          sendJson(p.ws, {
            type: 'mic:force',
            muted: room.allStudentsMuted,
            by: peer.name,
            all: true,
          });
        }
      }
      broadcastRoster(room);
      return;
    }

    // Board state sync (Server -> Clients)
    if (msg.type === 'board:sync') {
      if (peer.role !== 'server') return;
      room.snapshot = msg.snapshot;
      broadcastRoom(room, { type: 'board:sync', snapshot: msg.snapshot }, peer.peerId);
      return;
    }

    if (msg.type === 'board:patch') {
      if (peer.role !== 'server') return;
      const patch = msg.patch && typeof msg.patch === 'object' ? msg.patch : null;
      if (!patch) return;
      room.snapshot = applyBoardPatch(room.snapshot, patch);
      broadcastBoardPatch(room, patch, peer.peerId);
      return;
    }

    if (msg.type === 'laser:move') {
      if (peer.role !== 'server') return;
      broadcastRoom(room, { type: 'laser:move', point: msg.point || null }, peer.peerId);
      return;
    }

    if (msg.type === 'magnifier:move') {
      if (peer.role !== 'server') return;
      broadcastRoom(room, { type: 'magnifier:move', state: msg.state || null }, peer.peerId);
      return;
    }

    if (msg.type === 'room:update_settings') {
      if (peer.role !== 'server') return;
      const nextSettings = normalizeRoomSettings(msg.settings || {}, room.settings);
      room.settings =
        room.hostPlan === 'pro'
          ? nextSettings
          : {
              ...nextSettings,
              pinEnabled: false,
              pin: '',
              requireApproval: false,
              chatDisabled: false,
              maxParticipants:
                nextSettings.maxParticipants > 0
                  ? Math.min(5, nextSettings.maxParticipants)
                  : 5,
            };
      if (typeof msg.allStudentsMuted === 'boolean') {
        room.allStudentsMuted = msg.allStudentsMuted;
        if (room.allStudentsMuted) {
          for (const p of room.peers.values()) {
            if (p.role === 'client') {
              p.micMuted = true;
              sendJson(p.ws, { type: 'student:muted', muted: true });
            }
          }
        }
        broadcastRoster(room);
      }
      broadcastRoomSettings(room);
      return;
    }

    if (msg.type === 'room:approve_join') {
      if (peer.role !== 'server' || !msg.targetPeerId) return;
      const reqObj = room.pendingRequests?.get(msg.targetPeerId);
      if (!reqObj) return;
      room.pendingRequests.delete(msg.targetPeerId);
      notifyHostPendingRequests(room);
      completeStudentJoin(room, reqObj.peer, reqObj.name);
      return;
    }

    if (msg.type === 'room:reject_join') {
      if (peer.role !== 'server' || !msg.targetPeerId) return;
      const reqObj = room.pendingRequests?.get(msg.targetPeerId);
      if (!reqObj) return;
      room.pendingRequests.delete(msg.targetPeerId);
      if (reqObj.peer) reqObj.peer.pendingRoomCode = null;
      sendJson(reqObj.peer.ws, {
        type: 'room:join_rejected',
        message: 'Permintaan masuk kelas ditolak oleh guru.',
      });
      notifyHostPendingRequests(room);
      return;
    }

    if (msg.type === 'recording:state') {
      if (peer.role !== 'server' || room.hostPlan !== 'pro') return;
      room.isRecording = Boolean(msg.recording);
      broadcastRoom(room, { type: 'recording:state', recording: room.isRecording });
      return;
    }

    if (msg.type === 'poll:start') {
      if (peer.role !== 'server' || room.hostPlan !== 'pro') return;
      const question = String(msg.question || '').trim().slice(0, 200);
      const rawOptions = Array.isArray(msg.options) ? msg.options : [];
      const options = rawOptions
        .map((o, idx) => ({
          id: String(o?.id || `opt-${idx}`),
          label: String(o?.label || '').trim().slice(0, 80),
        }))
        .filter((o) => o.label)
        .slice(0, 6);
      if (options.length < 2) return;
      room.activePoll = {
        id: `poll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        question,
        options,
        votes: {}, // peerId -> { optionId, name }
        status: 'open',
        createdAt: Date.now(),
      };
      broadcastRoom(room, { type: 'poll:state', poll: room.activePoll });
      return;
    }

    if (msg.type === 'poll:vote') {
      if (!room.activePoll || room.activePoll.status !== 'open') return;
      const optId = String(msg.optionId || '');
      if (!room.activePoll.options.some((o) => o.id === optId)) return;
      room.activePoll.votes[peer.peerId] = {
        optionId: optId,
        name: peer.name || 'Siswa',
      };
      broadcastRoom(room, { type: 'poll:state', poll: room.activePoll });
      return;
    }

    if (msg.type === 'poll:close') {
      if (peer.role !== 'server' || !room.activePoll) return;
      room.activePoll.status = 'closed';
      broadcastRoom(room, { type: 'poll:state', poll: room.activePoll });
      return;
    }

    if (msg.type === 'poll:clear') {
      if (peer.role !== 'server') return;
      room.activePoll = null;
      broadcastRoom(room, { type: 'poll:state', poll: null });
      return;
    }

    if (msg.type === 'chat:send') {
      if (room.settings?.chatDisabled && peer.role !== 'server') return;
      const text = String(msg.text || '').trim().slice(0, 1000);
      if (!text) return;
      if (!Array.isArray(room.messages)) room.messages = [];
      const message = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        peerId: peer.peerId,
        name: peer.name || (peer.role === 'server' ? 'Guru' : 'Siswa'),
        role: peer.role,
        text,
        ts: Date.now(),
      };
      room.messages.push(message);
      if (room.messages.length > 200) {
        room.messages = room.messages.slice(-200);
      }
      broadcastRoom(room, { type: 'chat:message', message });
      return;
    }

    if (msg.type === 'slide:change') {
      if (peer.role !== 'server') return;
      if (room.snapshot && typeof msg.activeSlideIndex === 'number') {
        room.snapshot.activeSlideIndex = msg.activeSlideIndex;
      }
      broadcastRoom(room, { type: 'slide:change', activeSlideIndex: msg.activeSlideIndex }, peer.peerId);
      return;
    }

    if (msg.type === 'theme:sync') {
      if (peer.role !== 'server') return;
      if (room.snapshot) {
        if (msg.boardTheme) room.snapshot.boardTheme = msg.boardTheme;
        if (typeof msg.showGrid === 'boolean') room.snapshot.showGrid = msg.showGrid;
      }
      broadcastRoom(
        room,
        { type: 'theme:sync', boardTheme: msg.boardTheme, showGrid: msg.showGrid },
        peer.peerId
      );
      return;
    }

    if (msg.type === 'student:hand') {
      peer.handRaised = Boolean(msg.raised);
      broadcastRoster(room);
      broadcastRoom(
        room,
        {
          type: 'student:hand',
          peerId: peer.peerId,
          name: peer.name,
          raised: peer.handRaised,
        },
        peer.peerId
      );
      return;
    }

    if (msg.type === 'student:point') {
      if (peer.role !== 'client') return;
      broadcastRoom(
        room,
        {
          type: 'student:point',
          peerId: peer.peerId,
          name: peer.name,
          color: peer.pointerColor,
          point: msg.point || null,
        },
        peer.peerId
      );
      return;
    }

    if (msg.type === 'mic:status') {
      peer.micMuted = Boolean(msg.muted);
      broadcastRoster(room);
      return;
    }

    if (msg.type === 'blank:lock') {
      const blankId = String(msg.blankId || '').trim();
      if (!blankId) return;
      if (!room.blankStates) room.blankStates = {};
      if (!room.blankStates[blankId]) {
        room.blankStates[blankId] = {
          value: '',
          status: 'idle',
          updatedByPeerId: null,
          updatedByName: '',
          lockedByPeerId: null,
          lockedByName: '',
        };
      }
      const st = room.blankStates[blankId];
      if (msg.locked) {
        if (!st.lockedByPeerId || st.lockedByPeerId === peer.peerId) {
          st.lockedByPeerId = peer.peerId;
          st.lockedByName = peer.name;
        }
      } else if (st.lockedByPeerId === peer.peerId) {
        st.lockedByPeerId = null;
        st.lockedByName = '';
      }
      broadcastRoom(room, { type: 'blank:state', blankId, state: st });
      return;
    }

    if (msg.type === 'blank:update') {
      const blankId = String(msg.blankId || '').trim();
      if (!blankId) return;
      if (!room.blankStates) room.blankStates = {};
      if (!room.blankStates[blankId]) {
        room.blankStates[blankId] = {
          value: '',
          status: 'idle',
          updatedByPeerId: null,
          updatedByName: '',
          lockedByPeerId: null,
          lockedByName: '',
        };
      }
      const st = room.blankStates[blankId];
      if (st.lockedByPeerId && st.lockedByPeerId !== peer.peerId) return;
      st.value = String(msg.value || '').slice(0, 160);
      st.updatedByPeerId = peer.peerId;
      st.updatedByName = peer.name;
      st.status = 'idle';
      st.reason = '';
      broadcastRoom(room, { type: 'blank:state', blankId, state: st }, peer.peerId);
      return;
    }

    if (msg.type === 'blank:feedback') {
      if (peer.role !== 'server') return;
      const blankId = String(msg.blankId || '').trim();
      if (!blankId) return;
      if (!room.blankStates) room.blankStates = {};
      if (msg.status === 'clear') {
        room.blankStates[blankId] = {
          value: '',
          status: 'idle',
          reason: '',
          updatedByPeerId: null,
          updatedByName: '',
          lockedByPeerId: null,
          lockedByName: '',
        };
      } else {
        if (!room.blankStates[blankId]) {
          room.blankStates[blankId] = {
            value: '',
            status: 'idle',
            reason: '',
            updatedByPeerId: null,
            updatedByName: '',
            lockedByPeerId: null,
            lockedByName: '',
          };
        }
        room.blankStates[blankId].status = msg.status === 'correct' ? 'correct' : 'retry';
        room.blankStates[blankId].reason = String(msg.reason || '').slice(0, 220);
      }
      broadcastRoom(room, {
        type: 'blank:state',
        blankId,
        state: room.blankStates[blankId],
        feedbackEvent: msg.status,
      });
      return;
    }

    // WebRTC P2P Audio Signaling Relay
    if (msg.type === 'rtc:offer' || msg.type === 'rtc:answer' || msg.type === 'rtc:ice') {
      const targetPeer = room.peers.get(msg.targetPeerId);
      if (targetPeer) {
        sendJson(targetPeer.ws, {
          ...msg,
          fromPeerId: peer.peerId,
          fromRole: peer.role,
          fromName: peer.name,
        });
      }
    }
  });

  ws.on('close', () => {
    leaveCurrentRoom(peer);
  });

  ws.on('error', () => {
    leaveCurrentRoom(peer);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Belajar Bareng Realtime Server running on http://0.0.0.0:${PORT}`);
  void startDiscordBot().catch((error) => {
    const detail = [error?.name, error?.code, error?.message].filter(Boolean).join(' ') || String(error);
    console.error('[discord] Bot gagal dijalankan:', detail);
  });
  setInterval(() => {
    dispatchDueScheduleNotifications().catch(() => {});
  }, 30_000);
});
