import { VoiceAudioManager } from '../src/lib/voiceAudio.js';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function until(check, label, timeout = 6000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeout) throw new Error(label);
    await delay(100);
  }
}

// Measure the signal actually received by each playback element. A connected
// peer, an audio track or rising packet counters alone can all mean silence.
async function checkTones(ctx, people, log) {
  const checks = [];
  for (const listener of people) {
    if (listener.voice.peers.size !== people.length - 1) throw new Error('Unexpected peer count');
    for (const speaker of people) {
      if (listener === speaker) continue;
      const { pc, audio } = listener.voice.peers.get(speaker.peerId);
      const path = speaker.peerId + ' → ' + listener.peerId;
      if (pc.getTransceivers()[0].currentDirection !== 'sendrecv') throw new Error(path + ' one-way');
      if (!audio || audio.paused || audio.muted || !audio.srcObject) throw new Error(path + ' no playback');
      const source = ctx.createMediaStreamSource(audio.srcObject);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);
      const bins = new Float32Array(analyser.frequencyBinCount);
      checks.push(() => {
        analyser.getFloatFrequencyData(bins);
        source.disconnect();
        const peak = Math.max(...bins);
        const hz = Math.round(bins.indexOf(peak) * ctx.sampleRate / analyser.fftSize);
        log(path + ' ' + (peak < -65 ? 'muted' : hz + ' Hz'));
        if (speaker.voice.muted ? peak >= -65 : peak < -65 || Math.abs(hz - speaker.hz) > 18) {
          throw new Error(path + ' unexpected tone');
        }
      });
    }
  }
  await delay(750);
  for (const check of checks) check();
}

// Run on the isolated test page. No service account, live room or real mic.
export async function testVoiceMesh(log = console.log) {
  const ctx = new AudioContext();
  const devices = navigator.mediaDevices;
  const getMic = devices.getUserMedia;
  const NativePeer = window.RTCPeerConnection;
  const people = [
    { peerId: 'guru', role: 'server', hz: 440 },
    { peerId: 'siswa-a', role: 'client', hz: 660 },
    { peerId: 'siswa-b', role: 'client', hz: 880 },
  ];
  const [teacher, first, second] = people;
  const roster = () => people.map(({ peerId, role }) => ({ peerId, role }));
  const ready = () => people.every(({ voice }) => voice.peers.size === 2 &&
    [...voice.peers.values()].every(link => link.pc.connectionState === 'connected' && link.audio && !link.audio.paused));
  let dropAnswer = false;
  let dropped = false;
  try {
    await ctx.resume();
    window.RTCPeerConnection = class extends NativePeer {
      constructor(config) { super({ ...config, iceServers: [] }); }
    };
    for (const person of people) {
      person.voice = new VoiceAudioManager({
        send(msg) {
          if (!msg.type.startsWith('rtc:')) return;
          if (dropAnswer && msg.type === 'rtc:answer' && person === teacher && !dropped) {
            dropped = true;
            return;
          }
          const signal = JSON.parse(JSON.stringify({ ...msg, fromPeerId: person.peerId }));
          const target = people.find(p => p.peerId === msg.targetPeerId);
          setTimeout(() => target?.voice.handleSignal(signal), msg.type === 'rtc:answer' ? 350 : 5);
        },
      });
      person.voice.enablePlayback();
    }
    for (const person of people) {
      person.voice.joinRoom({ ...person, peers: roster() });
      devices.getUserMedia = async () => {
        if (person === second) await delay(1100);
        if (person === first) await delay(75);
        const osc = ctx.createOscillator();
        osc.frequency.value = person.hz;
        const volume = ctx.createGain();
        volume.gain.value = 0.035;
        const output = ctx.createMediaStreamDestination();
        osc.connect(volume).connect(output);
        osc.start();
        return output.stream;
      };
      person.mic = person.voice.initMicrophone({ startMuted: person !== teacher });
    }
    for (const person of people) person.voice.syncRoster(roster());
    await Promise.all(people.map(person => person.mic));
    first.voice.setMuted(false);
    second.voice.setMuted(false);
    await until(ready, 'Initial connections');
    log('All microphones enabled');
    await checkTones(ctx, people, log);
    teacher.voice.setMuted(true);
    log('Teacher muted, both students still audible');
    await checkTones(ctx, people, log);
    teacher.voice.setMuted(false);
    dropAnswer = true;
    teacher.peerId = 'guru-baru';
    teacher.voice.joinRoom({ ...teacher, peers: roster() });
    for (const student of [first, second]) student.voice.syncRoster(roster());
    await until(() => dropped && ready(), 'Recovery after a lost answer', 16000);
    log('Teacher reconnected, first answer lost');
    await checkTones(ctx, people, log);
  } finally {
    for (const person of people) person.voice?.destroy();
    devices.getUserMedia = getMic;
    window.RTCPeerConnection = NativePeer;
    await ctx.close();
  }
}
