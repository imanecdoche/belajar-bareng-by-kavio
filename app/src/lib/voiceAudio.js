const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
  iceCandidatePoolSize: 0,
};

function tuneAudioSender(sender) {
  if (!sender?.getParameters || !sender?.setParameters) return;
  try {
    const params = sender.getParameters();
    if (!Array.isArray(params.encodings) || params.encodings.length === 0) {
      params.encodings = [{}];
    }
    params.encodings = params.encodings.map((encoding) => ({
      ...encoding,
      maxBitrate: 64_000,
      priority: 'high',
    }));
    sender.setParameters(params).catch(() => {});
  } catch {
    // Older WebViews may expose getParameters but reject tuning.
  }
}

/**
 * Audio-Only WebRTC P2P manager. Strictly never requests camera/video.
 */
export class VoiceAudioManager {
  constructor(
    realtimeClient,
    { onStatus, onRemoteAudioLevel, onLocalAudioLevel, shouldTrackRemoteAudioLevel } = {}
  ) {
    this.rt = realtimeClient;
    this.onStatus = onStatus || (() => {});
    this.onRemoteAudioLevel = onRemoteAudioLevel || (() => {});
    this.onLocalAudioLevel = onLocalAudioLevel || (() => {});
    this.shouldTrackRemoteAudioLevel = shouldTrackRemoteAudioLevel || (() => true);
    this.localStream = null;
    this.peers = new Map();
    this.selfId = null;
    this.muted = true;
    this.audioCtx = null;
    this.localMeterTimer = null;
    this.micRequest = null;
    this.micAvailable = false;
    this.micNotice = '';
    this.unlockPlayback = this.unlockPlayback.bind(this);
  }

  // Called from the join gesture, before fullscreen or the permission prompt.
  enablePlayback() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx && !this.audioCtx) {
      try { this.audioCtx = new AudioCtx(); } catch { /* use the audio elements */ }
    }
    window.addEventListener('click', this.unlockPlayback, true);
    window.addEventListener('keydown', this.unlockPlayback, true);
    this.unlockPlayback();
  }

  unlockPlayback() {
    if (['suspended', 'interrupted'].includes(this.audioCtx?.state)) {
      this.audioCtx.resume().catch(() => {});
    }
    for (const { audio } of this.peers.values()) {
      if (audio?.paused && !audio.muted) audio.play().catch(() => {});
    }
  }

  async initMicrophone({ startMuted = false } = {}) {
    if (this.localStream) {
      this.setMuted(startMuted);
      return true;
    }
    this.muted = startMuted;
    if (this.micRequest) return this.micRequest.promise;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.micNotice =
        'Mikrofon browser butuh HTTPS/APK native (pada HTTP LAN hanya mode dengar & mirroring papan).';
      this.setMuted(true);
      return false;
    }

    const request = {};
    this.micRequest = request;
    request.promise = this.acquireMicrophone(request);
    try {
      return await request.promise;
    } finally {
      if (this.micRequest === request) this.micRequest = null;
    }
  }

  async acquireMicrophone(request) {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 48000,
          sampleSize: 16,
        },
        video: false,
      });
    } catch (err) {
      if (this.micRequest !== request) return false;
      this.micNotice = err?.name === 'NotAllowedError'
        ? 'Izin mikrofon ditolak browser. Papan mirroring tetap aktif.'
        : 'Mikrofon tidak terdeteksi. Papan mirroring tetap aktif.';
      this.setMuted(true);
      return false;
    }
    if (this.micRequest !== request) {
      stream.getTracks().forEach(track => track.stop());
      return false;
    }
    this.localStream = stream;
    this.micAvailable = true;
    this.micNotice = '';
    this.setMuted(this.muted);
    this.startLocalMeter(stream);
    const [track] = stream.getAudioTracks();
    track.onended = () => {
      if (this.localStream !== stream) return;
      clearInterval(this.localMeterTimer);
      this.localMeterTimer = null;
      this.onLocalAudioLevel(0);
      this.localStream = null;
      this.micAvailable = false;
      this.setMuted(true);
    };
    // A mic may arrive before, during, or long after offer/answer. It never
    // starts a second negotiation or changes who initiates the connection.
    await Promise.all([...this.peers.values()].map(link =>
      this.enqueue(link, () => this.attachMic(link))
    ));
    return this.localStream === stream;
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = !this.muted;
      }
    }
    const muted = this.muted || !this.micAvailable;
    if (this.selfId) this.rt.send({ type: 'mic:status', muted });
    this.onStatus({
      micAvailable: this.micAvailable,
      muted,
      notice: this.micNotice,
    });
  }

  startLocalMeter(stream) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.audioCtx = this.audioCtx || new AudioCtx();
      const src = this.audioCtx.createMediaStreamSource(stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);

      if (this.localMeterTimer) clearInterval(this.localMeterTimer);
      this.localMeterTimer = setInterval(() => {
        if (this.muted) {
          this.onLocalAudioLevel(0);
          return;
        }
        analyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i += 1) sum += buf[i];
        const avg = sum / buf.length;
        this.onLocalAudioLevel(Math.min(1, avg / 55));
      }, 90);
    } catch {
      // ignore AudioContext restriction errors
    }
  }

  joinRoom({ peerId, role, peers }) {
    if (this.selfId !== peerId) {
      for (const id of this.peers.keys()) this.removePeer(id);
    }
    this.selfId = peerId;
    this.role = role;
    this.syncRoster(peers || []);
  }

  syncRoster(roster) {
    const present = new Set(roster.map(p => p.peerId));
    for (const id of this.peers.keys()) {
      if (!present.has(id)) this.removePeer(id);
    }
    for (const participant of roster) this.addParticipant(participant);
  }

  addParticipant({ peerId, role }) {
    if (!this.selfId || !peerId || peerId === this.selfId || this.peers.has(peerId)) return;
    // One offerer per pair, compatible with older students calling the teacher.
    const initiator = this.role === 'client' && (role === 'server' || this.selfId < peerId);
    let pc;
    try {
      pc = new RTCPeerConnection(RTC_CONFIG);
      // Reserve both directions even if microphone access is still pending.
      // replaceTrack cannot upgrade a recvonly offer.
      if (initiator) pc.addTransceiver('audio', { direction: 'sendrecv' });
    } catch (error) {
      pc?.close();
      console.warn('Gagal membuka koneksi audio', error.name);
      return;
    }
    const link = {
      id: peerId, pc, initiator, pendingIce: [], signals: Promise.resolve(),
      retries: 0, timer: null, audio: null, meter: null,
    };
    this.peers.set(peerId, link);

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.send(link, { type: 'rtc:ice', candidate });
    };
    pc.ontrack = ({ track }) => {
      if (track.kind === 'audio' && this.isCurrent(link)) this.playTrack(link, track);
    };
    pc.onconnectionstatechange = pc.oniceconnectionstatechange = () => this.updateConnection(link);
    if (initiator) this.enqueue(link, () => this.offer(link));
  }

  updateConnection(link) {
    if (!this.isCurrent(link)) return;
    const { pc } = link;
    const states = [pc.iceConnectionState, pc.connectionState];
    if (states.includes('disconnected') || states.includes('failed')) {
      this.retry(link, 1800);
      return;
    }
    const connected = pc.connectionState === 'connected' ||
      (!pc.connectionState && ['connected', 'completed'].includes(pc.iceConnectionState));
    if (pc.signalingState === 'stable' && connected) {
      clearTimeout(link.timer);
      link.retries = 0;
    }
  }

  isCurrent(link) {
    return this.peers.get(link.id) === link;
  }

  send(link, message) {
    if (this.isCurrent(link)) this.rt.send({ ...message, targetPeerId: link.id });
  }

  // Serialize SDP changes and trickled ICE for this pair only.
  enqueue(link, task) {
    link.signals = link.signals.then(() => {
      if (this.isCurrent(link)) return task();
    }).catch(error => {
      if (!this.isCurrent(link)) return;
      console.warn('Negosiasi audio gagal', error.name);
      this.retry(link, 1800);
    });
    return link.signals;
  }

  async attachMic(link) {
    const track = this.localStream?.getAudioTracks()[0];
    const sender = link.pc.getTransceivers().find(t => t.receiver.track.kind === 'audio')?.sender;
    if (!sender || !track || sender.track === track) return;
    try {
      await sender.replaceTrack(track);
      tuneAudioSender(sender);
    } catch (error) {
      if (this.isCurrent(link)) console.warn('Gagal memasang mikrofon', error.name);
    }
  }

  async offer(link, restart = false) {
    const { pc } = link;
    if (pc.signalingState === 'stable') {
      await this.attachMic(link);
      const offer = await pc.createOffer({ iceRestart: restart });
      await pc.setLocalDescription(offer);
    } else if (pc.signalingState !== 'have-local-offer') {
      return;
    }
    // With a missing answer, resend the same offer (including gathered ICE).
    // Rolling it back can invalidate the transport already accepted remotely.
    this.send(link, { type: 'rtc:offer', sdp: pc.localDescription });
    // Also recover a lost answer or a connection stuck in "new".
    this.retry(link, Math.min(30000, 8000 * (1 + link.retries)));
  }

  retry(link, delay) {
    if (!link.initiator || !this.isCurrent(link)) return;
    clearTimeout(link.timer);
    link.timer = setTimeout(() => {
      this.enqueue(link, () => {
        link.retries += 1;
        return this.offer(link, true);
      });
    }, delay);
  }

  handleSignal(msg) {
    const link = this.peers.get(msg.fromPeerId);
    if (!link) return Promise.resolve();
    return this.enqueue(link, async () => {
      const { pc } = link;
      if (msg.type === 'rtc:ice' && msg.candidate) {
        if (!pc.remoteDescription || pc.signalingState === 'have-local-offer') {
          link.pendingIce.push(msg.candidate);
        } else {
          await pc.addIceCandidate(msg.candidate).catch(() => {});
        }
        return;
      }
      if (msg.type === 'rtc:offer') {
        if (pc.signalingState !== 'stable') return;
        await pc.setRemoteDescription(msg.sdp);
        const audio = pc.getTransceivers().find(t => t.receiver.track.kind === 'audio');
        if (!audio) return;
        audio.direction = 'sendrecv';
        await this.attachMic(link);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.send(link, { type: 'rtc:answer', sdp: pc.localDescription });
      } else if (msg.type === 'rtc:answer' && pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription(msg.sdp);
        // An ICE restart may keep the previous transport connected without
        // firing another state change. Cancel its watchdog once stable.
        this.updateConnection(link);
      } else {
        return;
      }
      for (const candidate of link.pendingIce.splice(0)) {
        await pc.addIceCandidate(candidate).catch(() => {});
      }
    });
  }

  playTrack(link, track) {
    if (link.track === track) return;
    this.stopPlayback(link);
    const stream = new MediaStream([track]);
    const audio = document.createElement('audio');
    audio.autoplay = true;
    audio.setAttribute('playsinline', '');
    document.body.appendChild(audio);
    audio.srcObject = stream;
    link.audio = audio;
    link.track = track;
    const play = () => audio.play().catch(error => {
      // Some browsers block elements created after the join gesture even
      // though that gesture unlocked Web Audio. Use exactly one output.
      if (error.name !== 'NotAllowedError' || this.audioCtx?.state !== 'running' ||
          !this.isCurrent(link) || link.audio !== audio || link.output || !audio.paused) return;
      try {
        const output = this.audioCtx.createMediaStreamSource(stream);
        output.connect(this.audioCtx.destination);
        audio.muted = true;
        link.output = output;
      } catch {
        // unlockPlayback retries the element on the next click or keypress.
      }
    });
    track.onunmute = play;
    play();

    if (!this.audioCtx || !this.shouldTrackRemoteAudioLevel(link.id)) return;
    try {
      const source = this.audioCtx.createMediaStreamSource(stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      link.source = source;
      const buf = new Uint8Array(analyser.frequencyBinCount);
      link.meter = setInterval(() => {
        analyser.getByteFrequencyData(buf);
        let sum = 0;
        for (const level of buf) sum += level;
        this.onRemoteAudioLevel(link.id, Math.min(1, sum / buf.length / 55));
      }, 100);
    } catch {
      // A level meter is optional. Playback must continue without it.
    }
  }

  stopPlayback(link) {
    link.output?.disconnect();
    link.output = null;
    if (link.meter) {
      clearInterval(link.meter);
      link.meter = null;
      link.source.disconnect();
      this.onRemoteAudioLevel(link.id, 0);
    }
    if (link.audio) {
      link.track.onunmute = null;
      link.audio.srcObject = null;
      link.audio.remove();
    }
  }

  getAllAudioStreams() {
    return [this.localStream, ...Array.from(this.peers.values(), link => link.audio?.srcObject)]
      .filter(Boolean);
  }

  removePeer(id) {
    const link = this.peers.get(id);
    if (!link) return;
    this.peers.delete(id);
    clearTimeout(link.timer);
    this.stopPlayback(link);
    link.pc.close();
  }

  destroy() {
    window.removeEventListener('click', this.unlockPlayback, true);
    window.removeEventListener('keydown', this.unlockPlayback, true);
    this.selfId = null;
    this.micRequest = null;
    this.micAvailable = false;
    this.muted = true;
    if (this.localMeterTimer) {
      clearInterval(this.localMeterTimer);
      this.localMeterTimer = null;
    }
    for (const id of this.peers.keys()) this.removePeer(id);
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) track.stop();
      this.localStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
