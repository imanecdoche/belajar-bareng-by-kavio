const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
  iceCandidatePoolSize: 8,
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
    {
      onStatus,
      onRemoteAudioLevel,
      onLocalAudioLevel,
      shouldTrackRemoteAudioLevel,
      shouldForwardRemoteAudio,
    } = {}
  ) {
    this.rt = realtimeClient;
    this.onStatus = onStatus || (() => {});
    this.onRemoteAudioLevel = onRemoteAudioLevel || (() => {});
    this.onLocalAudioLevel = onLocalAudioLevel || (() => {});
    this.shouldTrackRemoteAudioLevel = shouldTrackRemoteAudioLevel || (() => true);
    this.shouldForwardRemoteAudio = shouldForwardRemoteAudio || (() => false);
    this.localStream = null;
    this.peers = new Map(); // remotePeerId -> RTCPeerConnection
    this.initiatedPeers = new Set();
    this.iceRestartTimers = new Map();
    this.audioEls = new Map(); // remotePeerId -> HTMLAudioElement
    this.playbackStreams = new Map(); // remotePeerId -> mixed MediaStream
    this.remoteMeterTimers = new Map();
    this.remoteSourceStreams = new Map(); // sourcePeerId -> MediaStream, used by teacher relay
    this.forwardedTracks = new Map(); // targetPeerId -> sourcePeerId -> trackId -> RTCRtpSender
    this.pendingIce = new Map(); // remotePeerId -> RTCIceCandidateInit[]
    this.muted = true;
    this.audioCtx = null;
    this.localMeterTimer = null;
    this.micAvailable = false;
    this.micNotice = '';
    this.unlockBound = null;
  }

  attachUnlockListeners() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = () => {
      this.unlockPlayback();
    };
    window.addEventListener('pointerdown', this.unlockBound, { passive: true });
    window.addEventListener('keydown', this.unlockBound, { passive: true });
  }

  detachUnlockListeners() {
    if (!this.unlockBound || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', this.unlockBound);
    window.removeEventListener('keydown', this.unlockBound);
    this.unlockBound = null;
  }

  unlockPlayback() {
    try {
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
    for (const audioEl of this.audioEls.values()) {
      if (audioEl && audioEl.paused) {
        audioEl.play().catch(() => {});
      }
    }
  }

  async initMicrophone({ startMuted = false } = {}) {
    if (this.localStream) {
      this.setMuted(startMuted);
      return true;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.micAvailable = false;
      this.muted = true;
      this.micNotice =
        'Mikrofon browser butuh HTTPS/APK native (pada HTTP LAN hanya mode dengar & mirroring papan).';
      this.onStatus({ micAvailable: false, muted: true, notice: this.micNotice });
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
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
      this.localStream = stream;
      this.micAvailable = true;
      this.micNotice = '';
      this.setMuted(startMuted);
      this.startLocalMeter(stream);

      // Attach or upgrade audio tracks on any existing peer connections and renegotiate
      const audioTracks = stream.getAudioTracks();
      for (const [remotePeerId, pc] of this.peers.entries()) {
        let attached = false;
        const transceivers = pc.getTransceivers ? pc.getTransceivers() : [];
        const audioTransceiver = transceivers.find(
          (t) => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio'
        );

        if (audioTransceiver && audioTracks[0]) {
          if (audioTransceiver.direction === 'recvonly') {
            audioTransceiver.direction = 'sendrecv';
          }
          await audioTransceiver.sender.replaceTrack(audioTracks[0]).catch(() => {});
          tuneAudioSender(audioTransceiver.sender);
          attached = true;
        }

        if (!attached) {
          const senders = pc.getSenders();
          for (const track of audioTracks) {
            if (!senders.some((s) => s.track && s.track.id === track.id)) {
              const sender = pc.addTrack(track, stream);
              tuneAudioSender(sender);
            }
          }
        }

        // Renegotiate so the remote peer receives the newly added audio track
        this.callPeer(remotePeerId).catch(() => {});
      }
      return true;
    } catch (err) {
      this.micAvailable = false;
      this.muted = true;
      this.micNotice =
        err?.name === 'NotAllowedError'
          ? 'Izin mikrofon ditolak browser. Papan mirroring tetap aktif.'
          : 'Mikrofon tidak terdeteksi. Papan mirroring tetap aktif.';
      this.onStatus({ micAvailable: false, muted: true, notice: this.micNotice });
      return false;
    }
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = !this.muted;
      }
    }
    this.rt.send({ type: 'mic:status', muted: this.muted });
    this.onStatus({
      micAvailable: this.micAvailable,
      muted: this.muted,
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

  async flushPendingIce(remotePeerId, pc) {
    const queue = this.pendingIce.get(remotePeerId);
    if (!queue || queue.length === 0) return;
    this.pendingIce.delete(remotePeerId);
    for (const candidate of queue) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    }
  }

  hasPeer(remotePeerId) {
    const pc = this.peers.get(remotePeerId);
    if (!pc) return false;
    return ['new', 'connecting', 'connected'].includes(pc.connectionState);
  }

  ensurePeerConnection(remotePeerId, { isAnswerer = false } = {}) {
    if (this.peers.has(remotePeerId)) {
      return this.peers.get(remotePeerId);
    }

    const pc = new RTCPeerConnection(RTC_CONFIG);

    if (!isAnswerer) {
      if (this.localStream) {
        for (const track of this.localStream.getAudioTracks()) {
          const sender = pc.addTrack(track, this.localStream);
          tuneAudioSender(sender);
        }
      } else {
        // Allow receiving remote audio even when local mic is not yet initialized
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        this.rt.send({
          type: 'rtc:ice',
          targetPeerId: remotePeerId,
          candidate: e.candidate,
        });
      }
    };

    pc.ontrack = (e) => {
      const remoteStream =
        e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]);

      if (this.shouldForwardRemoteAudio()) {
        this.remoteSourceStreams.set(remotePeerId, remoteStream);
        this.forwardRemoteAudio(remotePeerId, remoteStream);
      }

      let audioEl = this.audioEls.get(remotePeerId);
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.autoplay = true;
        audioEl.playsInline = true;
        audioEl.setAttribute('autoplay', '');
        audioEl.setAttribute('playsinline', '');
        audioEl.muted = false;
        audioEl.volume = 1;
        document.body.appendChild(audioEl);
        this.audioEls.set(remotePeerId, audioEl);
      }
      let playbackStream = this.playbackStreams.get(remotePeerId);
      if (!playbackStream) {
        playbackStream = new MediaStream();
        this.playbackStreams.set(remotePeerId, playbackStream);
      }
      if (!playbackStream.getTracks().some((track) => track.id === e.track.id)) {
        playbackStream.addTrack(e.track);
      }
      audioEl.srcObject = playbackStream;
      this.attachUnlockListeners();
      audioEl.play().catch(() => {});

      try {
        if (!this.shouldTrackRemoteAudioLevel()) return;
        if (this.remoteMeterTimers.has(remotePeerId)) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.audioCtx = this.audioCtx || new AudioCtx();
          const src = this.audioCtx.createMediaStreamSource(playbackStream);
          const analyser = this.audioCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const buf = new Uint8Array(analyser.frequencyBinCount);
          const timer = setInterval(() => {
            if (!this.peers.has(remotePeerId)) {
              clearInterval(timer);
              return;
            }
            analyser.getByteFrequencyData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i += 1) sum += buf[i];
            this.onRemoteAudioLevel(remotePeerId, Math.min(1, sum / buf.length / 55));
          }, 100);
          this.remoteMeterTimers.set(remotePeerId, timer);
        }
      } catch {
        // ignore
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
        this.clearIceRestart(remotePeerId);
        return;
      }
      if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
        this.scheduleIceRestart(remotePeerId, pc);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.clearIceRestart(remotePeerId);
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        this.scheduleIceRestart(remotePeerId, pc);
      } else if (pc.connectionState === 'closed') {
        this.removePeer(remotePeerId);
      }
    };

    this.peers.set(remotePeerId, pc);
    return pc;
  }

  addForwardedTracks(targetPeerId, sourcePeerId, stream) {
    if (!stream?.getAudioTracks || targetPeerId === sourcePeerId) return false;
    const pc = this.peers.get(targetPeerId);
    if (!pc || pc.connectionState === 'closed') return false;
    let targetSources = this.forwardedTracks.get(targetPeerId);
    if (!targetSources) {
      targetSources = new Map();
      this.forwardedTracks.set(targetPeerId, targetSources);
    }
    let sourceTracks = targetSources.get(sourcePeerId);
    if (!sourceTracks) {
      sourceTracks = new Map();
      targetSources.set(sourcePeerId, sourceTracks);
    }
    let changed = false;
    for (const track of stream.getAudioTracks()) {
      if (sourceTracks.has(track.id)) continue;
      const sender = pc.addTrack(track, stream);
      tuneAudioSender(sender);
      sourceTracks.set(track.id, sender);
      changed = true;
    }
    return changed;
  }

  attachForwardedStreams(targetPeerId) {
    if (!this.shouldForwardRemoteAudio()) return false;
    let changed = false;
    for (const [sourcePeerId, stream] of this.remoteSourceStreams.entries()) {
      if (this.addForwardedTracks(targetPeerId, sourcePeerId, stream)) changed = true;
    }
    return changed;
  }

  forwardRemoteAudio(sourcePeerId, stream) {
    if (!this.shouldForwardRemoteAudio()) return;
    for (const [targetPeerId] of this.peers.entries()) {
      if (targetPeerId === sourcePeerId) continue;
      if (this.addForwardedTracks(targetPeerId, sourcePeerId, stream)) {
        this.callPeer(targetPeerId).catch(() => {});
      }
    }
  }

  async callPeer(remotePeerId) {
    const existing = this.peers.get(remotePeerId);
    if (existing && ['failed', 'disconnected', 'closed'].includes(existing.connectionState)) {
      this.removePeer(remotePeerId);
    }
    const pc = this.ensurePeerConnection(remotePeerId);
    if (pc.signalingState !== 'stable') return;
    this.initiatedPeers.add(remotePeerId);
    const offer = await pc.createOffer({ iceRestart: false });
    await pc.setLocalDescription(offer);
    this.rt.send({
      type: 'rtc:offer',
      targetPeerId: remotePeerId,
      sdp: offer,
    });
  }

  clearIceRestart(remotePeerId) {
    const timer = this.iceRestartTimers.get(remotePeerId);
    if (timer) clearTimeout(timer);
    this.iceRestartTimers.delete(remotePeerId);
  }

  scheduleIceRestart(remotePeerId, pc) {
    if (!this.initiatedPeers.has(remotePeerId) || this.iceRestartTimers.has(remotePeerId)) return;
    const timer = setTimeout(async () => {
      this.iceRestartTimers.delete(remotePeerId);
      if (!this.peers.has(remotePeerId) || pc.connectionState === 'closed') return;
      if (pc.signalingState !== 'stable') return;
      try {
        pc.restartIce?.();
        const offer = await pc.createOffer({ iceRestart: true });
        await pc.setLocalDescription(offer);
        this.rt.send({
          type: 'rtc:offer',
          targetPeerId: remotePeerId,
          sdp: offer,
        });
      } catch {
        // The next roster or connection-state event can retry safely.
      }
    }, 1200);
    this.iceRestartTimers.set(remotePeerId, timer);
  }

  async handleSignal(msg) {
    const fromId = msg.fromPeerId;
    if (!fromId) return;

    if (msg.type === 'rtc:offer') {
      const pc = this.ensurePeerConnection(fromId, { isAnswerer: true });
      if (pc.signalingState !== 'stable') {
        await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
      }
      await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));

      // Attach local audio track AFTER setRemoteDescription so Unified Plan matches the incoming audio transceiver cleanly
      if (this.localStream) {
        const audioTracks = this.localStream.getAudioTracks();
        const transceivers = pc.getTransceivers ? pc.getTransceivers() : [];
        const audioTransceiver = transceivers.find(
          (t) => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio'
        );
        if (audioTransceiver && audioTracks[0]) {
          if (audioTransceiver.direction === 'recvonly') {
            audioTransceiver.direction = 'sendrecv';
          }
          if (audioTransceiver.sender.track !== audioTracks[0]) {
            await audioTransceiver.sender.replaceTrack(audioTracks[0]).catch(() => {});
          }
          tuneAudioSender(audioTransceiver.sender);
        } else if (audioTracks[0]) {
          const senders = pc.getSenders();
          if (!senders.some((s) => s.track && s.track.id === audioTracks[0].id)) {
            const sender = pc.addTrack(audioTracks[0], this.localStream);
            tuneAudioSender(sender);
          }
        }
      }

      // A teacher relays already-connected student tracks to this newly
      // connected participant before sending the answer.
      this.attachForwardedStreams(fromId);

      await this.flushPendingIce(fromId, pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.rt.send({
        type: 'rtc:answer',
        targetPeerId: fromId,
        sdp: answer,
      });
    } else if (msg.type === 'rtc:answer') {
      const pc = this.peers.get(fromId);
      if (pc && pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        await this.flushPendingIce(fromId, pc);
      }
    } else if (msg.type === 'rtc:ice' && msg.candidate) {
      const pc = this.peers.get(fromId);
      if (!pc || !pc.remoteDescription) {
        const q = this.pendingIce.get(fromId) || [];
        q.push(msg.candidate);
        this.pendingIce.set(fromId, q);
      } else {
        await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
      }
    }
  }

  getAllAudioStreams() {
    const streams = [];
    if (this.localStream && this.localStream.getAudioTracks().length > 0) {
      streams.push(this.localStream);
    }
    for (const audioEl of this.audioEls.values()) {
      const s = audioEl?.srcObject;
      if (s && typeof s.getAudioTracks === 'function' && s.getAudioTracks().length > 0) {
        streams.push(s);
      }
    }
    return streams;
  }

  removePeer(remotePeerId) {
    this.remoteSourceStreams.delete(remotePeerId);
    this.pendingIce.delete(remotePeerId);
    this.clearIceRestart(remotePeerId);
    this.initiatedPeers.delete(remotePeerId);
    const pc = this.peers.get(remotePeerId);
    if (pc) {
      pc.close();
      this.peers.delete(remotePeerId);
    }
    const meterTimer = this.remoteMeterTimers.get(remotePeerId);
    if (meterTimer) clearInterval(meterTimer);
    this.remoteMeterTimers.delete(remotePeerId);
    const playbackStream = this.playbackStreams.get(remotePeerId);
    if (playbackStream) {
      for (const track of playbackStream.getTracks()) playbackStream.removeTrack(track);
    }
    this.playbackStreams.delete(remotePeerId);

    for (const [targetPeerId, sourceTracks] of this.forwardedTracks.entries()) {
      const source = sourceTracks.get(remotePeerId);
      if (!source) continue;
      const targetPc = this.peers.get(targetPeerId);
      let changed = false;
      for (const sender of source.values()) {
        try {
          targetPc?.removeTrack(sender);
          changed = true;
        } catch {
          // The target connection may already be closed.
        }
      }
      sourceTracks.delete(remotePeerId);
      if (sourceTracks.size === 0) this.forwardedTracks.delete(targetPeerId);
      if (changed && targetPc?.signalingState === 'stable') {
        this.callPeer(targetPeerId).catch(() => {});
      }
    }
    this.forwardedTracks.delete(remotePeerId);
    const audioEl = this.audioEls.get(remotePeerId);
    if (audioEl) {
      audioEl.srcObject = null;
      audioEl.remove();
      this.audioEls.delete(remotePeerId);
    }
  }

  destroy() {
    this.detachUnlockListeners();
    this.pendingIce.clear();
    this.remoteSourceStreams.clear();
    this.forwardedTracks.clear();
    this.remoteMeterTimers.clear();
    this.playbackStreams.clear();
    if (this.localMeterTimer) {
      clearInterval(this.localMeterTimer);
      this.localMeterTimer = null;
    }
    for (const id of [...this.peers.keys()]) {
      this.removePeer(id);
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        track.stop();
      }
      this.localStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
