import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SECRET_FILE = path.join(DATA_DIR, 'secret.key');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getAuthSecret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, 'utf8');
  return generated;
}

const AUTH_SECRET = getAuthSecret();

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function normalizeAccountEmail(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s.includes('@')) return s;
  return `${s}@kavio.id`;
}

function loadDb() {
  ensureDataDir();
  let db = { users: {} };
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed?.users && typeof parsed.users === 'object') {
        db = { users: parsed.users };
      }
    } catch {
      db = { users: {} };
    }
  }

  // Ensure at least one bootstrap admin exists
  const hasAdmin = Object.values(db.users).some((u) => u?.role === 'admin');
  if (!hasAdmin) {
    const adminEmail = normalizeAccountEmail(process.env.ADMIN_EMAIL || 'admin@kavio.id');
    const adminPass = process.env.ADMIN_PASSWORD || 'kavioadmin123';
    const existing = db.users[adminEmail];
    db.users[adminEmail] = {
      ...(existing || {}),
      email: adminEmail,
      name: existing?.name || 'Admin Kavio',
      picture: existing?.picture || '',
      passwordHash: existing?.passwordHash || hashPassword(adminPass),
      role: 'admin',
      plan: 'pro',
      status: 'active',
      expiresAt: null,
      notes: existing?.notes || 'Bootstrap Admin',
      createdAt: existing?.createdAt || Date.now(),
      lastLoginAt: existing?.lastLoginAt || null,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  }

  return db;
}

function saveDb(db) {
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  let s = str.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64').toString('utf8');
}

export function signSessionToken(payload, expiresInMs = 30 * 24 * 60 * 60 * 1000) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: Date.now(),
      exp: Date.now() + expiresInMs,
    })
  );
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const parsed = JSON.parse(base64UrlDecode(body));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function verifyGoogleIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('Token Google tidak ditemukan.');
  }
  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Token Google tidak valid atau sudah kedaluwarsa.');
  }
  const info = await res.json();
  const expectedClientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '';
  if (expectedClientId && info.aud !== expectedClientId) {
    throw new Error('Google Client ID tidak cocok.');
  }
  if (!info.email || String(info.email_verified) !== 'true') {
    throw new Error('Email Google belum terverifikasi.');
  }
  return {
    email: String(info.email).trim().toLowerCase(),
    name: String(info.name || info.email.split('@')[0] || 'Pengajar').trim(),
    picture: String(info.picture || ''),
  };
}

function getConfiguredAdminEmails() {
  const raw = process.env.ADMIN_EMAILS || '';
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function sanitizePublicUser(user) {
  if (!user) return null;
  const now = Date.now();
  let plan = user.plan === 'pro' ? 'pro' : 'free';
  let expiresAt = user.expiresAt ? Number(user.expiresAt) : null;
  if (plan === 'pro' && expiresAt && now > expiresAt) {
    plan = 'free';
    expiresAt = null;
  }
  return {
    email: user.email,
    name: user.name || user.email.split('@')[0],
    picture: user.picture || '',
    role: user.role === 'admin' ? 'admin' : 'teacher',
    plan,
    status: user.status === 'suspended' ? 'suspended' : 'active',
    expiresAt,
    notes: user.notes || '',
    hasPassword: Boolean(user.passwordHash),
    createdAt: user.createdAt || now,
    lastLoginAt: user.lastLoginAt || null,
  };
}

export function getEffectivePlan(user) {
  const norm = sanitizePublicUser(user);
  if (!norm || norm.status === 'suspended') return 'free';
  return norm.plan;
}

export function authenticateWithPassword({ email, password }) {
  const cleanEmail = normalizeAccountEmail(email);
  if (!cleanEmail || !password) {
    throw new Error('Email dan password wajib diisi.');
  }
  const db = loadDb();
  const raw = db.users[cleanEmail];
  if (!raw || !raw.passwordHash) {
    throw new Error('Email atau password salah.');
  }
  if (!verifyPassword(password, raw.passwordHash)) {
    throw new Error('Email atau password salah.');
  }
  const updated = {
    ...raw,
    lastLoginAt: Date.now(),
  };
  const pub = sanitizePublicUser(updated);
  if (pub.plan !== updated.plan || pub.expiresAt !== updated.expiresAt) {
    updated.plan = pub.plan;
    updated.expiresAt = pub.expiresAt;
  }
  db.users[cleanEmail] = updated;
  saveDb(db);
  return pub;
}

export function upsertSignedInUser({ email, name, picture }) {
  const cleanEmail = normalizeAccountEmail(email);
  if (!cleanEmail) throw new Error('Email wajib diisi.');

  const db = loadDb();
  const adminEmails = getConfiguredAdminEmails();
  const existing = db.users[cleanEmail];
  const now = Date.now();

  const shouldBeAdmin = adminEmails.has(cleanEmail) || existing?.role === 'admin';

  const record = {
    ...(existing || {}),
    email: cleanEmail,
    name: existing?.name || name || cleanEmail.split('@')[0],
    picture: picture || existing?.picture || '',
    role: shouldBeAdmin ? 'admin' : 'teacher',
    plan: existing?.plan || (shouldBeAdmin ? 'pro' : 'free'),
    status: existing?.status || 'active',
    expiresAt: existing?.expiresAt ?? null,
    createdAt: existing?.createdAt || now,
    lastLoginAt: now,
  };
  const pub = sanitizePublicUser(record);
  record.plan = pub.plan;
  record.expiresAt = pub.expiresAt;

  db.users[cleanEmail] = record;
  saveDb(db);
  return pub;
}

export function updateOwnProfile(email, name) {
  const db = loadDb();
  const user = db.users[email];
  if (!user || user.status === 'suspended') return null;
  const updated = { ...user, name };
  db.users[email] = updated;
  saveDb(db);
  return sanitizePublicUser(updated);
}

export function getUserByEmail(email) {
  const cleanEmail = normalizeAccountEmail(email);
  if (!cleanEmail) return null;
  const db = loadDb();
  const raw = db.users[cleanEmail];
  if (!raw) return null;
  const pub = sanitizePublicUser(raw);
  if (pub.plan !== raw.plan || pub.expiresAt !== raw.expiresAt) {
    db.users[cleanEmail] = { ...raw, plan: pub.plan, expiresAt: pub.expiresAt };
    saveDb(db);
  }
  return pub;
}

export function listAllUsers() {
  const db = loadDb();
  let changed = false;
  const result = [];
  for (const [email, raw] of Object.entries(db.users)) {
    const pub = sanitizePublicUser(raw);
    if (pub.plan !== raw.plan || pub.expiresAt !== raw.expiresAt) {
      db.users[email] = { ...raw, plan: pub.plan, expiresAt: pub.expiresAt };
      changed = true;
    }
    result.push(pub);
  }
  if (changed) saveDb(db);
  return result.sort((a, b) => (b.lastLoginAt || b.createdAt || 0) - (a.lastLoginAt || a.createdAt || 0));
}

export function adminUpdateUser({
  email,
  name,
  password,
  plan,
  status,
  addDays,
  expiresAt,
  role,
  notes,
}) {
  const cleanEmail = normalizeAccountEmail(email);
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Format email/username tidak valid.');
  }

  const db = loadDb();
  const existing = db.users[cleanEmail];
  if (!existing && (!password || String(password).length < 6)) {
    throw new Error('Password minimal 6 karakter untuk akun baru.');
  }

  const baseRecord = existing || {
    email: cleanEmail,
    name: cleanEmail.split('@')[0],
    picture: '',
    passwordHash: '',
    role: 'teacher',
    plan: 'free',
    status: 'active',
    expiresAt: null,
    notes: '',
    createdAt: Date.now(),
    lastLoginAt: null,
  };

  let nextPlan = plan === 'pro' || plan === 'free' ? plan : baseRecord.plan;
  let nextExpiresAt = baseRecord.expiresAt;

  if (typeof addDays === 'number' && addDays > 0) {
    const baseTime =
      baseRecord.plan === 'pro' && baseRecord.expiresAt && baseRecord.expiresAt > Date.now()
        ? baseRecord.expiresAt
        : Date.now();
    nextPlan = 'pro';
    nextExpiresAt = baseTime + addDays * 24 * 60 * 60 * 1000;
  } else if (expiresAt !== undefined) {
    nextExpiresAt = expiresAt ? Number(expiresAt) : null;
  } else if (nextPlan === 'free') {
    nextExpiresAt = null;
  }

  const nextPasswordHash =
    password && String(password).trim().length >= 6
      ? hashPassword(String(password).trim())
      : baseRecord.passwordHash;

  const updated = {
    ...baseRecord,
    ...(name ? { name: String(name).trim() } : {}),
    passwordHash: nextPasswordHash,
    plan: nextPlan,
    status: status === 'suspended' || status === 'active' ? status : baseRecord.status,
    expiresAt: nextExpiresAt,
    role: role === 'admin' || role === 'teacher' ? role : baseRecord.role,
    ...(notes !== undefined ? { notes: String(notes).slice(0, 300) } : {}),
  };

  const pub = sanitizePublicUser(updated);
  updated.plan = pub.plan;
  updated.expiresAt = pub.expiresAt;

  db.users[cleanEmail] = updated;
  saveDb(db);
  return pub;
}
