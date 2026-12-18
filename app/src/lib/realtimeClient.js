function normalizeWsScheme(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('https://')) return `wss://${s.slice(8)}`;
  if (s.startsWith('http://')) return `ws://${s.slice(7)}`;
  return s;
}

export function resolveWsUrl() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const qp = normalizeWsScheme(params.get('ws') || '');
    if (qp) {
      try {
        window.localStorage?.setItem('bb_ws_url', qp);
      } catch {
        // ignore storage errors
      }
      return qp;
    }
    try {
      const saved = normalizeWsScheme(window.localStorage?.getItem('bb_ws_url') || '');
      if (saved) return saved;
    } catch {
      // ignore
    }
  }
  if (import.meta.env.VITE_WS_URL) {
    return normalizeWsScheme(import.meta.env.VITE_WS_URL);
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

const REMOTE_WS_CONFIG_URL = 'https://bbkavio.vercel.app/ws-config.json';

function usesLocalProxy() {
  const { protocol, hostname, port } = window.location;
  return protocol === 'http:' && !!port &&
    (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || import.meta.env.DEV);
}

async function resolveWsUrlAsync() {
  if (typeof window !== 'undefined') {
    if (usesLocalProxy()) return resolveWsUrl();
    // Public clients must follow the current deployment, not a saved tunnel address.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const configUrl =
        window.location.hostname === 'bbkavio.vercel.app'
          ? '/ws-config.json'
          : REMOTE_WS_CONFIG_URL;
      const res = await fetch(`${configUrl}?t=${Date.now()}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        const remoteUrl = normalizeWsScheme(data?.wsUrl || '');
        if (remoteUrl.startsWith('wss://')) return remoteUrl;
      }
    } catch {
      // Use only a configured build-time endpoint if discovery fails.
    } finally {
      clearTimeout(timer);
    }
    return normalizeWsScheme(import.meta.env.VITE_WS_URL) || '';
  }
  return resolveWsUrl();
}

export async function resolveApiBaseUrl() {
  if (usesLocalProxy()) return '';
  const wsUrl = await resolveWsUrlAsync();
  if (!wsUrl) throw new Error('Alamat server belum tersedia. Coba lagi sebentar.');
  if (wsUrl.startsWith('wss://')) return `https://${wsUrl.slice(6)}`.replace(/\/$/, '');
  if (wsUrl.startsWith('ws://')) return `http://${wsUrl.slice(5)}`.replace(/\/$/, '');
  return '';
}

export class RealtimeClient {
  constructor() {
    this.ws = null;
    this.listeners = new Set();
    this.peerId = null;
    this.roomCode = null;
    this.role = null;
    this.latencyMs = null;
    this.pingTimer = null;
    this.reconnectTimer = null;
    this.reconnectAttempt = 0;
    this.connectionGeneration = 0;
    this.manualClose = false;
    this.lastConnectPayload = null;
    this.connected = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(event) {
    for (const fn of this.listeners) {
      try {
        fn(event);
      } catch (err) {
        console.error('Realtime listener error:', err);
      }
    }
  }

  async connectAndJoin(joinMessage) {
    this.manualClose = false;
    this.lastConnectPayload = joinMessage;
    const generation = ++this.connectionGeneration;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
    }

    const url = await resolveWsUrlAsync();
    if (this.manualClose || generation !== this.connectionGeneration) return;
    if (!url) {
      this.emit({ type: 'ws:timeout', url });
      this.scheduleReconnect();
      return;
    }
    let opened = false;
    const connectTimer = setTimeout(() => {
      if (!opened && ws.readyState !== WebSocket.OPEN) {
        try {
          ws.close();
        } catch {
          // ignore
        }
        this.emit({ type: 'ws:timeout', url });
      }
    }, 6500);

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (generation !== this.connectionGeneration) {
        try { ws.close(); } catch {}
        return;
      }
      opened = true;
      clearTimeout(connectTimer);
      this.connected = true;
      this.reconnectAttempt = 0;
      this.emit({ type: 'ws:status', connected: true });
      if (this.lastConnectPayload) {
        this.send(this.lastConnectPayload);
      }
      this.startPing();
    };

    ws.onmessage = (e) => {
      if (generation !== this.connectionGeneration) return;
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg.type === 'welcome') {
        this.peerId = msg.peerId;
      } else if (msg.type === 'pong') {
        const rtt = Math.max(1, Date.now() - Number(msg.ts || Date.now()));
        this.latencyMs = rtt;
        this.emit({ type: 'latency', ms: rtt });
        return;
      } else if (msg.type === 'room:joined') {
        this.roomCode = msg.roomCode;
        this.role = msg.role;
        this.peerId = msg.peerId;
      }
      this.emit(msg);
    };

    ws.onclose = () => {
      clearTimeout(connectTimer);
      if (generation !== this.connectionGeneration) return;
      this.connected = false;
      this.stopPing();
      this.emit({ type: 'ws:status', connected: false });
      this.scheduleReconnect();
    };

    ws.onerror = () => {
      if (generation !== this.connectionGeneration) return;
      this.emit({ type: 'ws:error' });
    };
  }

  scheduleReconnect() {
    if (this.manualClose || !this.lastConnectPayload || this.reconnectTimer) return;
    const attempt = this.reconnectAttempt++;
    const delay = Math.min(10_000, 1200 * (2 ** Math.min(attempt, 3))) + Math.round(Math.random() * 350);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connectAndJoin(this.lastConnectPayload);
    }, delay);
  }

  startPing() {
    this.stopPing();
    this.send({ type: 'ping', ts: Date.now() });
    this.pingTimer = setInterval(() => {
      this.send({ type: 'ping', ts: Date.now() });
    }, 3500);
  }

  stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      // Live board deltas are disposable. Avoid building a queue on a slow
      // uplink; the next delta and the final board:sync will catch it up.
      if (payload?.type === 'board:patch' && this.ws.bufferedAmount > 256 * 1024) {
        return false;
      }
      this.ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }

  disconnect() {
    this.manualClose = true;
    this.connectionGeneration += 1;
    this.lastConnectPayload = null;
    this.roomCode = null;
    this.stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.reconnectAttempt = 0;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
