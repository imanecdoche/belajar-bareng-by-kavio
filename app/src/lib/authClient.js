import { resolveApiBaseUrl } from './realtimeClient';

const TOKEN_KEY = 'bb_auth_token';
const USER_KEY = 'bb_auth_user';

export function getStoredToken() {
  try {
    return window.localStorage?.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getStoredUser() {
  try {
    const raw = window.localStorage?.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token, user) {
  try {
    if (token) window.localStorage?.setItem(TOKEN_KEY, token);
    if (user) window.localStorage?.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSession() {
  try {
    window.localStorage?.removeItem(TOKEN_KEY);
    window.localStorage?.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const authToken = token || getStoredToken();
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  // Only retry session checks and sign-in, never changes to admin data.
  const attempts = path.startsWith('/api/auth/') ? 2 : 1;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const base = await resolveApiBaseUrl();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        const res = await fetch(`${base}${path}`, {
          method, headers, signal: controller.signal, redirect: 'error',
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        });
        if (res.status >= 500 || res.status === 408) throw new Error();
        const data = await res.json();
        if (!res.ok) {
          throw Object.assign(new Error(data?.error || `Permintaan gagal (${res.status}).`), { status: res.status });
        }
        if (path.startsWith('/api/auth/') && (!data?.user || (method === 'POST' && path !== '/api/auth/profile' && !data.token))) {
          throw new Error();
        }
        return data;
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      if (err.status) throw err;
      if (attempt === attempts) {
        throw new Error('Server belum bisa dihubungi. Periksa koneksi internet dan coba lagi sebentar.');
      }
      await new Promise(resolve => setTimeout(resolve, 1200));
    }
  }
}

export async function loginWithGoogleCredential(credential) {
  const data = await apiRequest('/api/auth/google', {
    method: 'POST',
    body: { credential },
  });
  saveAuthSession(data.token, data.user);
  return data;
}

export async function loginWithPassword({ email, password }) {
  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  saveAuthSession(data.token, data.user);
  return data;
}

export async function fetchCurrentUser() {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const data = await apiRequest('/api/auth/me', { token });
    if (getStoredToken() !== token) return getStoredUser();
    saveAuthSession(token, data.user);
    return data.user;
  } catch (err) {
    if (getStoredToken() !== token) return getStoredUser();
    if (err.status === 401 || err.status === 403) {
      clearAuthSession();
      return null;
    }
    return getStoredUser();
  }
}

export async function saveProfileName(name) {
  const token = getStoredToken();
  if (!token) throw Object.assign(new Error('Sesi berakhir.'), { status: 401 });
  const data = await apiRequest('/api/auth/profile', { method: 'POST', body: { name }, token });
  if (getStoredToken() !== token) throw Object.assign(new Error('Akun berubah.'), { status: 401 });
  saveAuthSession(null, data.user);
  return data.user;
}

export async function fetchAdminOverview() {
  return apiRequest('/api/admin/overview');
}

export async function updateAdminUser(payload) {
  return apiRequest('/api/admin/user', {
    method: 'POST',
    body: payload,
  });
}
