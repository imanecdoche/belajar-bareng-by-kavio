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
  const base = await resolveApiBaseUrl();
  const headers = { 'Content-Type': 'application/json' };
  const authToken = token || getStoredToken();
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Permintaan gagal (${res.status}).`);
  }
  return data;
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
    if (data?.user) {
      saveAuthSession(token, data.user);
      return data.user;
    }
    return null;
  } catch {
    clearAuthSession();
    return null;
  }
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
