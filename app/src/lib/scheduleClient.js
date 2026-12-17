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
  const res = await fetch(`${base}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Permintaan gagal (${res.status})`);
  }
  return data;
}

export async function fetchTeacherSchedules() {
  const data = await apiFetch('/api/schedules', { method: 'GET' });
  return data.schedules || [];
}

export async function createScheduledClass(payload) {
  const data = await apiFetch('/api/schedules', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.schedule;
}

export async function fetchScheduleDetail(id) {
  const data = await apiFetch(`/api/schedules/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
  return data.schedule;
}

export async function updateScheduledClass(id, patch) {
  const data = await apiFetch(`/api/schedules/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return data.schedule;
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
