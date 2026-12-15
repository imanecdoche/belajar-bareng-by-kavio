function resolveWsUrl() {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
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

  connectAndJoin(joinMessage) {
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

    const url = resolveWsUrl();
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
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
