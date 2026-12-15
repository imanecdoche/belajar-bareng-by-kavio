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

async function resolveWsUrlAsync() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const qp = normalizeWsScheme(params.get('ws') || '');
    if (qp) return resolveWsUrl();
    try {
      const saved = normalizeWsScheme(window.localStorage?.getItem('bb_ws_url') || '');
      if (saved) return saved;
    } catch {
      // ignore
    }

    // In local dev (vite proxy /ws), prefer local ws unless remote config is needed
    const isLocalDev =
      window.location.hostname === 'localhost' &&
      window.location.protocol === 'http:' &&
      window.location.port !== '';
    if (!isLocalDev) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        const configUrl =
          window.location.hostname === 'bbkavio.vercel.app'
            ? '/ws-config.json'
            : REMOTE_WS_CONFIG_URL;
        const res = await fetch(`${configUrl}?t=${Date.now()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          const remoteUrl = normalizeWsScheme(data?.wsUrl || '');
          if (remoteUrl) return remoteUrl;
        }
      } catch {
        // fall back to static VITE_WS_URL / host
      }
    }
  }
  return resolveWsUrl();
}

export async function resolveApiBaseUrl() {
  if (typeof window !== 'undefined') {
    const isLocalDev =
      window.location.hostname === 'localhost' &&
      window.location.protocol === 'http:' &&
      window.location.port !== '';
    if (isLocalDev) return '';
  }
  const wsUrl = await resolveWsUrlAsync();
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
    if (this.manualClose) return;
    let opened = false;
    const connectTimer = setTimeout(() => {
      if (!opened && ws.readyState !== WebSocket.OPEN) {
        this.manualClose = true;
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
      opened = true;
      clearTimeout(connectTimer);
      this.connected = true;
      this.emit({ type: 'ws:status', connected: true });
      if (this.lastConnectPayload) {
        this.send(this.lastConnectPayload);
      }
      this.startPing();
    };

    ws.onmessage = (e) => {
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
      this.connected = false;
      this.stopPing();
      this.emit({ type: 'ws:status', connected: false });
      if (!this.manualClose && this.lastConnectPayload) {
        this.reconnectTimer = setTimeout(() => {
          this.connectAndJoin(this.lastConnectPayload);
        }, 1800);
      }
    };

    ws.onerror = () => {
      this.emit({ type: 'ws:error' });
    };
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
      this.ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }

  disconnect() {
    this.manualClose = true;
    this.lastConnectPayload = null;
    this.roomCode = null;
    this.stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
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
