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

function loadDb() {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const empty = { users: {} };
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return { users: parsed?.users && typeof parsed.users === 'object' ? parsed.users : {} };
  } catch {
    return { users: {} };
  }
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

function normalizeUserRecord(user) {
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
    createdAt: user.createdAt || now,
    lastLoginAt: user.lastLoginAt || null,
  };
}

export function getEffectivePlan(user) {
  const norm = normalizeUserRecord(user);
  if (!norm || norm.status === 'suspended') return 'free';
  return norm.plan;
}

export function upsertSignedInUser({ email, name, picture }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) throw new Error('Email wajib diisi.');

  const db = loadDb();
  const adminEmails = getConfiguredAdminEmails();
  const hasAnyAdmin = Object.values(db.users).some((u) => u.role === 'admin');
  const existing = db.users[cleanEmail];
  const now = Date.now();

  const shouldBeAdmin =
    adminEmails.has(cleanEmail) ||
    existing?.role === 'admin' ||
    (!hasAnyAdmin && Object.keys(db.users).length === 0);

  const next = normalizeUserRecord({
    ...(existing || {}),
    email: cleanEmail,
    name: name || existing?.name || cleanEmail.split('@')[0],
    picture: picture || existing?.picture || '',
    role: shouldBeAdmin ? 'admin' : 'teacher',
    plan: existing?.plan || (shouldBeAdmin ? 'pro' : 'free'),
    status: existing?.status || 'active',
    expiresAt: existing?.expiresAt ?? null,
    createdAt: existing?.createdAt || now,
    lastLoginAt: now,
  });

  db.users[cleanEmail] = next;
  saveDb(db);
  return next;
}

export function getUserByEmail(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return null;
  const db = loadDb();
  const raw = db.users[cleanEmail];
  if (!raw) return null;
  const norm = normalizeUserRecord(raw);
  if (norm.plan !== raw.plan || norm.expiresAt !== raw.expiresAt) {
    db.users[cleanEmail] = norm;
    saveDb(db);
  }
  return norm;
}

export function listAllUsers() {
  const db = loadDb();
  let changed = false;
  const result = [];
  for (const [email, raw] of Object.entries(db.users)) {
    const norm = normalizeUserRecord(raw);
    if (norm.plan !== raw.plan || norm.expiresAt !== raw.expiresAt) {
      db.users[email] = norm;
      changed = true;
    }
    result.push(norm);
  }
  if (changed) saveDb(db);
  return result.sort((a, b) => (b.lastLoginAt || b.createdAt || 0) - (a.lastLoginAt || a.createdAt || 0));
}

export function adminUpdateUser({
  email,
  name,
  plan,
  status,
  addDays,
  expiresAt,
  role,
  notes,
}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Format email tidak valid.');
  }

  const db = loadDb();
  const existing = db.users[cleanEmail] || {
    email: cleanEmail,
    name: cleanEmail.split('@')[0],
    picture: '',
    role: 'teacher',
    plan: 'free',
    status: 'active',
    expiresAt: null,
    notes: '',
    createdAt: Date.now(),
    lastLoginAt: null,
  };

  let nextPlan = plan === 'pro' || plan === 'free' ? plan : existing.plan;
  let nextExpiresAt = existing.expiresAt;

  if (typeof addDays === 'number' && addDays > 0) {
    const base =
      existing.plan === 'pro' && existing.expiresAt && existing.expiresAt > Date.now()
        ? existing.expiresAt
        : Date.now();
    nextPlan = 'pro';
    nextExpiresAt = base + addDays * 24 * 60 * 60 * 1000;
  } else if (expiresAt !== undefined) {
    nextExpiresAt = expiresAt ? Number(expiresAt) : null;
  } else if (nextPlan === 'free') {
    nextExpiresAt = null;
  }

  const next = normalizeUserRecord({
    ...existing,
    ...(name ? { name: String(name).trim() } : {}),
    plan: nextPlan,
    status: status === 'suspended' || status === 'active' ? status : existing.status,
    expiresAt: nextExpiresAt,
    role: role === 'admin' || role === 'teacher' ? role : existing.role,
    ...(notes !== undefined ? { notes: String(notes).slice(0, 300) } : {}),
  });

  db.users[cleanEmail] = next;
  saveDb(db);
  return next;
}
