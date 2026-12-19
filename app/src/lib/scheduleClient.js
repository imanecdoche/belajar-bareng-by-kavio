import { resolveApiBaseUrl } from './realtimeClient';
import { getStoredToken } from './authClient';

async function apiFetch(path, options = {}) {
  const base = await resolveApiBaseUrl();
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
    cache: options.method?.toUpperCase() === 'GET' ? 'no-store' : options.cache,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error('Permintaan jadwal gagal.'), { status: res.status });
  }
  return data;
}

export async function fetchTeacherSchedules() {
  const data = await apiFetch('/api/schedules', { method: 'GET' });
  if (!Array.isArray(data?.schedules)) throw new Error('Daftar jadwal tidak valid.');
  return data.schedules;
}

export async function fetchPublicSchedules() {
  const data = await apiFetch('/api/schedules/public', { method: 'GET' });
  if (!Array.isArray(data?.schedules)) throw new Error('Daftar jadwal tidak valid.');
  return data.schedules;
}

export async function createScheduledClass(payload) {
  const data = await apiFetch('/api/schedules', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.schedule;
}

let viewerId;
function commentHeaders() {
  if (!viewerId) {
    try { viewerId = localStorage.getItem('bb_comment_viewer'); } catch {}
    if (!/^[a-f0-9]{32}$/.test(viewerId || '')) {
      viewerId = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      try { localStorage.setItem('bb_comment_viewer', viewerId); } catch {}
    }
  }
  return { 'X-Comment-Viewer': viewerId };
}

export function setCommentLike(id, commentId, liked) {
  return apiFetch(`/api/schedules/${encodeURIComponent(id)}/comments/${encodeURIComponent(commentId)}/like`, {
    method: 'POST', headers: commentHeaders(), body: JSON.stringify({ liked }),
  });
}

export async function fetchScheduleDetail(id) {
  const data = await apiFetch(`/api/schedules/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: commentHeaders(),
  });
  if (!data?.schedule || typeof data.schedule !== 'object' || !data.schedule.id) {
    throw new Error('Detail jadwal tidak valid.');
  }
  return data.schedule;
}

export async function updateScheduledClass(id, patch) {
  const data = await apiFetch(`/api/schedules/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return data.schedule;
}

export function submitScheduleFeedback(roomCode, payload) {
  return apiFetch('/api/schedules/feedback', {
    method: 'POST',
    body: JSON.stringify({ roomCode, ...payload }),
  });
}

export function sendScheduleDiscordAnnouncement(id) {
  return apiFetch(`/api/schedules/${encodeURIComponent(id)}/discord-announcement`, {
    method: 'POST',
  });
}

export async function deleteScheduledClass(id) {
  return apiFetch(`/api/schedules/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function registerScheduleInterest(id, payload) {
  return apiFetch(`/api/schedules/${encodeURIComponent(id)}/interest`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function postScheduleComment(id, payload) {
  const data = await apiFetch(`/api/schedules/${encodeURIComponent(id)}/comments`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.comment;
}

export async function deleteScheduleComment(id, commentId) {
  return apiFetch(
    `/api/schedules/${encodeURIComponent(id)}/comments/${encodeURIComponent(commentId)}`,
    { method: 'DELETE' }
  );
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToPushNotifications() {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    return null;
  }
  const permission = Notification.permission === 'default'
    ? await Notification.requestPermission()
    : Notification.permission;
  if (permission !== 'granted') return null;

  await navigator.serviceWorker.register(import.meta.env.DEV ? '/sw.js?pushOnly' : '/sw.js');
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await apiFetch('/api/push/vapid-public-key', { method: 'GET' });
  if (!publicKey) return null;

  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing.toJSON();

  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  });
  return sub.toJSON();
}

export async function enableScheduleAlerts() {
  const subscription = await subscribeToPushNotifications();
  if (!subscription) return false;
  const data = await apiFetch('/api/push/new-schedules', {
    method: 'POST', body: JSON.stringify({ subscription }),
  });
  return data.ok === true;
}

export function registerScheduleReminder(id, subscription) {
  return apiFetch(`/api/schedules/${encodeURIComponent(id)}/reminders`, {
    method: 'POST',
    body: JSON.stringify({ subscription }),
  });
}

export function formatScheduleDateTime(ts) {
  if (!ts) return '-';
  const d = new Date(ts);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}
