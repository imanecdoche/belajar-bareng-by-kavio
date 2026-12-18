import PageTransition from './components/PageTransition';
import { useState, useEffect, useRef, useCallback } from 'react';
import LandingScreen from './components/LandingScreen';
import BrandLandingPage from './components/BrandLandingPage';
import DownloadPage from './components/DownloadPage';
import ServerWorkspace from './components/ServerWorkspace';
import ClientWorkspace from './components/ClientWorkspace';
import AdminDashboard from './components/AdminDashboard';
import ScheduledClassesPage from './components/ScheduledClassesPage';
import ScheduleDetailPage from './components/ScheduleDetailPage';
import EndClassPromPage from './components/EndClassPromPage';
import {
  getStoredToken,
  getStoredUser,
  clearAuthSession,
  fetchCurrentUser,
} from './lib/authClient';
import { applyBoardItemsPatch, createInitialSnapshot } from './lib/boardModel';
import { RealtimeClient } from './lib/realtimeClient';
import { VoiceAudioManager } from './lib/voiceAudio';
import {
  playJoinSound,
  playLeaveSound,
  playHandRaiseSound,
  playCorrectSound,
  playRetrySound,
  playChatSound,
} from './lib/soundEffects';
import { requestMobileLandscape, releaseMobileLandscape } from './lib/mobileOrientation';

function parseAppRoute() {
  if (typeof window === 'undefined') return { mode: 'home', room: '' };
  const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const room = (params.get('room') || '').trim().toUpperCase();

  if (
    rawPath === '/kelas/server' ||
    rawPath.startsWith('/kelas/server/') ||
    rawPath === '/bbserver' ||
    rawPath.startsWith('/bbserver/')
  ) {
    return { mode: 'server', room };
  }
  if (
    rawPath === '/kelas/client' ||
    rawPath.startsWith('/kelas/client/') ||
    rawPath === '/bbclient' ||
    rawPath.startsWith('/bbclient/')
  ) {
    return { mode: 'client', room };
  }
  if (rawPath === '/kelas' || rawPath.startsWith('/kelas/')) {
    return { mode: 'portal', room };
  }
  if (
    rawPath === '/unduh' ||
    rawPath.startsWith('/unduh/') ||
    rawPath === '/download' ||
    rawPath.startsWith('/download/')
  ) {
    return { mode: 'download', room: '' };
  }
  if (rawPath === '/admin' || rawPath.startsWith('/admin/')) {
    return { mode: 'admin', room: '' };
  }
  if (rawPath === '/endclassprom' || rawPath.startsWith('/endclassprom/')) {
    return { mode: 'endclassprom', room };
  }
  if (rawPath === '/jadwal') {
    return { mode: 'schedules', room: '', scheduleId: '' };
  }
  if (rawPath.startsWith('/jadwal/')) {
    const seg = rawPath.slice('/jadwal/'.length).split('/')[0] || '';
    if (seg) return { mode: 'schedule-detail', room: '', scheduleId: seg };
    return { mode: 'schedules', room: '', scheduleId: '' };
  }
  if (rawPath === '/' && room) {
    window.history.replaceState({}, '', `/kelas/client?room=${encodeURIComponent(room)}`);
    return { mode: 'client', room };
  }
  return { mode: 'home', room: '' };
}

export default function App() {
  const [route, setRoute] = useState(() => parseAppRoute());
  const [uiTheme] = useState('light');
  const [authUser, setAuthUser] = useState(() => getStoredUser());
  const [session, setSession] = useState(null); // { role: 'server' | 'client', roomCode, name, startedAt }
  const [connecting, setConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [roomNotFoundModal, setRoomNotFoundModal] = useState(null);
  const [classEndedModal, setClassEndedModal] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [allStudentsMuted, setAllStudentsMuted] = useState(false);
  const [micPermissionGranted, setMicPermissionGranted] = useState(false);
  const [showMicPermissionModal, setShowMicPermissionModal] = useState(false);
  const [studentPointers, setStudentPointers] = useState({});
  const [studentPointerColor, setStudentPointerColor] = useState('#0052FF');
  const [studentNotice, setStudentNotice] = useState('');
  const [blankStates, setBlankStates] = useState({});
  const [selfPeerId, setSelfPeerId] = useState(null);

  const [wsConnected, setWsConnected] = useState(false);
  const [hostConnected, setHostConnected] = useState(false);
  const [latencyMs, setLatencyMs] = useState(null);
  const [peers, setPeers] = useState([]);
  const [snapshot, setSnapshot] = useState(() => createInitialSnapshot());
  const [laserPoint, setLaserPoint] = useState(null);
  const [magnifierState, setMagnifierState] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [activePoll, setActivePoll] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [roomSettings, setRoomSettings] = useState({
    pinEnabled: false,
    pin: '',
    requireApproval: false,
    maxParticipants: 0,
    chatDisabled: false,
    allowBoardDownload: true,
    locked: false,
  });
  const [pendingRequests, setPendingRequests] = useState([]);
  const [pinPrompt, setPinPrompt] = useState(null);
  const [waitingApproval, setWaitingApproval] = useState(null);
  const [roomAccessModal, setRoomAccessModal] = useState(null);
  const pendingJoinPayloadRef = useRef(null);

  const [micMuted, setMicMuted] = useState(true);
  const [micAvailable, setMicAvailable] = useState(false);
  const [micNotice, setMicNotice] = useState('');
  const [localAudioLevel, setLocalAudioLevel] = useState(0);
  const [teacherSpeakingLevel, setTeacherSpeakingLevel] = useState(0);
  const [handRaised, setHandRaised] = useState(false);

  const realtimeRef = useRef(null);
  const voiceRef = useRef(null);
  const sessionRef = useRef(null);
  const wsHandlerRef = useRef(null);
  const handRaisedRef = useRef(false);
  const hostPeerIdRef = useRef(null);
  const snapshotRef = useRef(snapshot);
  const pendingBoardSnapshotRef = useRef(null);
  const boardFlushRafRef = useRef(0);
  const studentNoticeTimerRef = useRef(null);
  snapshotRef.current = snapshot;
  sessionRef.current = session;
  handRaisedRef.current = handRaised;

  const applyIncomingSnapshot = useCallback((nextSnapshot) => {
    if (!nextSnapshot) return;
    pendingBoardSnapshotRef.current = null;
    snapshotRef.current = nextSnapshot;
    setSnapshot(nextSnapshot);
  }, []);

  const enqueueIncomingBoardUpdate = useCallback((update) => {
    const base = pendingBoardSnapshotRef.current || snapshotRef.current;
    const next = update(base);
    pendingBoardSnapshotRef.current = next;
    snapshotRef.current = next;
    if (boardFlushRafRef.current) return;
    const flush = () => {
      boardFlushRafRef.current = 0;
      const queued = pendingBoardSnapshotRef.current;
      pendingBoardSnapshotRef.current = null;
      if (queued) setSnapshot(queued);
    };
    boardFlushRafRef.current = requestAnimationFrame(flush);
  }, []);

  useEffect(() => () => {
    if (boardFlushRafRef.current) cancelAnimationFrame(boardFlushRafRef.current);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', uiTheme);
  }, [uiTheme]);

  useEffect(() => {
    fetchCurrentUser().then((u) => {
      setAuthUser(u || getStoredUser());
    });
  }, []);

  const handleAuthChange = useCallback((user, errMsg) => {
    if (errMsg) {
      setErrorMessage(errMsg);
      return;
    }
    setErrorMessage('');
    setAuthUser(user || null);
  }, []);

  const handleLogoutAuth = useCallback(() => {
    clearAuthSession();
    setAuthUser(null);
  }, []);

  useEffect(() => {
    if (!session) {
      releaseMobileLandscape();
    }
  }, [session]);

  useEffect(() => {
    if (route.mode === 'server') {
      document.title = 'Belajar Bareng Server — Guru | Kavio Academy';
    } else if (route.mode === 'client') {
      document.title = 'Belajar Bareng Client — Siswa | Kavio Academy';
    } else if (route.mode === 'portal') {
      document.title = 'Portal Kelas — Belajar Bareng by Kavio Academy';
    } else if (route.mode === 'download') {
      document.title = 'Unduh Aplikasi — Belajar Bareng by Kavio Academy';
    } else if (route.mode === 'admin') {
      document.title = 'Admin Langganan — Belajar Bareng by Kavio Academy';
    } else if (route.mode === 'schedules') {
      document.title = 'Kelas Terjadwal — Belajar Bareng by Kavio Academy';
    } else if (route.mode === 'schedule-detail') {
      document.title = 'Detail Kelas Terjadwal — Belajar Bareng by Kavio Academy';
    } else if (route.mode === 'endclassprom') {
      document.title = 'Umpan Balik Kelas — Belajar Bareng by Kavio Academy';
    } else {
      document.title = 'Belajar Bareng by Kavio Academy';
    }
  }, [route.mode]);

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = parseAppRoute();
      setRoute(nextRoute);
      setErrorMessage('');
      if (sessionRef.current && sessionRef.current.role !== nextRoute.mode) {
        voiceRef.current?.destroy();
        realtimeRef.current?.disconnect();
        releaseMobileLandscape();
        setSession(null);
        setPeers([]);
        setLaserPoint(null);
        setMagnifierState(null);
        setHandRaised(false);
        setHostConnected(false);
        setLatencyMs(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((path) => {
    window.history.pushState({}, '', path);
    setErrorMessage('');
    setRoute(parseAppRoute());
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let statusObj = null;
    let active = true;
    (async () => {
      try {
        if (!navigator.permissions?.query) return;
        statusObj = await navigator.permissions.query({ name: 'microphone' });
        if (!active) return;
        setMicPermissionGranted(statusObj.state === 'granted');
        statusObj.onchange = () => {
          if (!active) return;
          setMicPermissionGranted(statusObj.state === 'granted');
        };
      } catch {
        // Unsupported on Safari/Firefox
      }
    })();
    return () => {
      active = false;
      if (statusObj) statusObj.onchange = null;
    };
  }, []);

  useEffect(() => {
    const rt = new RealtimeClient();
    const voice = new VoiceAudioManager(rt, {
      onStatus: ({ micAvailable: avail, muted, notice }) => {
        setMicAvailable(avail);
        setMicMuted(muted);
        setMicNotice(notice || '');
        if (avail) {
          setMicPermissionGranted(true);
          setShowMicPermissionModal(false);
        }
        if (sessionRef.current?.role === 'client') {
          rt.send({ type: 'mic:status', muted: Boolean(muted) });
        }
      },
      onLocalAudioLevel: (lvl) => setLocalAudioLevel(lvl),
      onRemoteAudioLevel: (peerId, lvl) => {
        if (sessionRef.current?.role === 'client' && peerId === hostPeerIdRef.current) {
          setTeacherSpeakingLevel(lvl);
        }
      },
      shouldTrackRemoteAudioLevel: () => sessionRef.current?.role === 'client',
      // Student audio is sent directly between student browsers. The teacher
      // link remains available for speaking indicators and fallback status.
      shouldForwardRemoteAudio: () => false,
    });

    realtimeRef.current = rt;
    voiceRef.current = voice;

    const shouldInitiateStudentAudio = (remotePeerId) => {
      const localPeerId = rt.peerId;
      return Boolean(localPeerId && remotePeerId && String(localPeerId) < String(remotePeerId));
    };

    wsHandlerRef.current = (msg) => {
      if (msg.type === 'ws:status') {
        setWsConnected(msg.connected);
      } else if (msg.type === 'ws:timeout') {
        setConnecting(false);
        setErrorMessage(
          'Server realtime belum terhubung. Pastikan server WebSocket aktif dan VITE_WS_URL sudah dikonfigurasi.'
        );
      } else if (msg.type === 'latency') {
        setLatencyMs(msg.ms);
      } else if (msg.type === 'room:error') {
        setConnecting(false);
        setPinPrompt(null);
        setWaitingApproval(null);
        releaseMobileLandscape();
        if (msg.code === 'ROOM_NOT_FOUND') {
          setErrorMessage('');
          setRoomNotFoundModal({ roomCode: msg.roomCode || '' });
        } else if (msg.code === 'ROOM_FULL') {
          setErrorMessage('');
          setRoomAccessModal({
            title: 'Ruang Kelas Penuh',
            message: msg.message || 'Maaf, ruang kelas sudah mencapai batas maksimal peserta.',
          });
        } else if (msg.code === 'ROOM_LOCKED') {
          setErrorMessage('');
          setRoomAccessModal({
            title: 'Ruang Kelas Dikunci',
            message: msg.message || 'Ruang kelas sedang dikunci oleh guru.',
          });
        } else if (msg.code === 'ROOM_IN_USE') {
          setErrorMessage('');
          setRoomAccessModal({
            title: 'Kode Kelas Sedang Digunakan',
            message:
              msg.message ||
              'Kode kelas ini sedang digunakan pengajar lain. Silakan gunakan kode lain.',
          });
        } else {
          setErrorMessage(msg.message || 'Gagal masuk ke kelas.');
        }
        rt.disconnect();
      } else if (msg.type === 'room:pin_required') {
        setConnecting(false);
        releaseMobileLandscape();
        setPinPrompt({ roomCode: msg.roomCode || '', error: '', attempt: Date.now() });
      } else if (msg.type === 'room:pin_invalid') {
        setConnecting(false);
        releaseMobileLandscape();
        setPinPrompt({
          roomCode: msg.roomCode || '',
          error: msg.message || 'PIN 6 digit salah. Silakan coba lagi.',
          attempt: Date.now(),
        });
      } else if (msg.type === 'room:waiting_approval') {
        setConnecting(false);
        releaseMobileLandscape();
        setPinPrompt(null);
        setWaitingApproval({ roomCode: msg.roomCode || '' });
      } else if (msg.type === 'room:join_rejected') {
        setConnecting(false);
        setWaitingApproval(null);
        setPinPrompt(null);
        setRoomAccessModal({
          title: 'Permintaan Ditolak',
          message: msg.message || 'Permintaan masuk kelas ditolak oleh guru.',
        });
        rt.disconnect();
      } else if (msg.type === 'room:settings' && msg.settings) {
        setRoomSettings(msg.settings);
      } else if (msg.type === 'room:pending_requests') {
        setPendingRequests(Array.isArray(msg.pendingRequests) ? msg.pendingRequests : []);
        if (msg.newRequest) {
          playHandRaiseSound();
        }
      } else if (msg.type === 'room:paused') {
        if (sessionRef.current?.role === 'client') {
          voice.destroy();
          rt.disconnect();
          if (msg.showPromo) {
            releaseMobileLandscape();
            setSession(null);
            navigateTo(`/endclassprom?room=${encodeURIComponent(msg.roomCode || sessionRef.current?.roomCode || '')}`);
            return;
          }
          setClassEndedModal({
            title: 'Sesi Ditutup Sementara',
            message: msg.message || 'Sesi ditutup sementara oleh pengajar. Jadwal tetap tersedia untuk masuk kembali.',
          });
        }
      } else if (msg.type === 'room:ended') {
        if (sessionRef.current?.role === 'client') {
          voice.destroy();
          rt.disconnect();
          if (msg.showPromo) {
            releaseMobileLandscape();
            setSession(null);
            navigateTo(`/endclassprom?room=${encodeURIComponent(msg.roomCode || sessionRef.current?.roomCode || '')}`);
            return;
          }
          setClassEndedModal({
            title: 'Kelas Berakhir',
            message: msg.message || 'Sesi belajar telah diakhiri oleh pengajar.',
          });
        }
      } else if (msg.type === 'room:kicked') {
        if (sessionRef.current?.role === 'client') {
          voice.destroy();
          rt.disconnect();
          setClassEndedModal({
            title: 'Dikeluarkan dari Kelas',
            message: msg.message || 'Kamu telah dikeluarkan dari kelas oleh pengajar.',
          });
        }
      } else if (msg.type === 'mic:force') {
        if (sessionRef.current?.role === 'client') {
          if (msg.muted) {
            voice.setMuted(true);
            setMicNotice('Mic dimatikan oleh pengajar.');
          } else {
            if (voice.micAvailable) {
              voice.setMuted(false);
            } else {
              voice.initMicrophone({ startMuted: false }).catch(() => {});
            }
            setMicNotice('Mic diizinkan oleh pengajar.');
          }
        }
      } else if (msg.type === 'room:joined') {
        setConnecting(false);
        setErrorMessage('');
        setRoomNotFoundModal(null);
        setRoomAccessModal(null);
        setPinPrompt(null);
        setWaitingApproval(null);
        setClassEndedModal(null);
        setPeers(msg.peers || []);
        setAllStudentsMuted(Boolean(msg.allStudentsMuted));
        if (msg.settings) {
          setRoomSettings(msg.settings);
        }
        setPendingRequests(Array.isArray(msg.pendingRequests) ? msg.pendingRequests : []);
        setSelfPeerId(msg.peerId || null);
        setStudentPointerColor(msg.pointerColor || '#0052FF');
        setBlankStates(msg.blankStates || {});
        setChatMessages(Array.isArray(msg.messages) ? msg.messages : []);
        setActivePoll(msg.activePoll || null);
        setIsRecording(Boolean(msg.isRecording));
        if (msg.snapshot) applyIncomingSnapshot(msg.snapshot);
        setSession({
          role: msg.role,
          roomCode: msg.roomCode,
          scheduleId: msg.scheduleId || null,
          isDirect: Boolean(msg.isDirect),
          startedAt: msg.startedAt || Date.now(),
          hostPlan: msg.hostPlan || 'free',
          name: sessionRef.current?.pendingName || (msg.role === 'server' ? 'Kak Fatih' : 'Siswa'),
        });

        // Keep the teacher link for speaking indicators, then connect each
        // student pair directly. Only the lexicographically smaller peer ID
        // creates the offer, preventing offer glare.
        if (msg.role === 'client') {
          requestMobileLandscape();
          hostPeerIdRef.current = msg.hostPeerId || null;
          setHostConnected(Boolean(msg.hostPeerId));
          voice.initMicrophone({ startMuted: true }).then((ok) => {
            if (ok) {
              setMicPermissionGranted(true);
              setShowMicPermissionModal(false);
            } else {
              setShowMicPermissionModal(true);
            }
            if (msg.hostPeerId && msg.hostPeerId !== msg.peerId) {
              voice.callPeer(msg.hostPeerId).catch(() => {});
            }
            for (const participant of msg.peers || []) {
              if (
                participant?.role === 'client' &&
                participant.peerId !== msg.peerId &&
                shouldInitiateStudentAudio(participant.peerId)
              ) {
                voice.callPeer(participant.peerId).catch(() => {});
              }
            }
          });
        } else if (msg.role === 'server') {
          requestMobileLandscape();
          hostPeerIdRef.current = msg.peerId || null;
          setHostConnected(true);
          voice.initMicrophone({ startMuted: false }).catch(() => {});
        }
      } else if (msg.type === 'room:roster') {
        const roster = msg.peers || [];
        setPeers(roster);
        if (typeof msg.hostConnected === 'boolean') {
          setHostConnected(msg.hostConnected);
        }
        if (typeof msg.allStudentsMuted === 'boolean') {
          setAllStudentsMuted(msg.allStudentsMuted);
        }
        // Heal the teacher link and every direct student-to-student link from
        // the latest roster. Failed links are removed before retrying.
        if (sessionRef.current?.role === 'client') {
          const host = roster.find((p) => p?.role === 'server');
          const desiredPeers = new Set();
          if (host?.peerId) {
            hostPeerIdRef.current = host.peerId;
            desiredPeers.add(host.peerId);
          }
          for (const participant of roster) {
            if (participant?.role === 'client' && participant.peerId !== rt.peerId) {
              desiredPeers.add(participant.peerId);
            }
          }
          for (const peerId of voice.peers.keys()) {
            if (!desiredPeers.has(peerId)) voice.removePeer(peerId);
          }
          for (const peerId of desiredPeers) {
            if (peerId === rt.peerId || voice.hasPeer(peerId)) continue;
            if (peerId === host?.peerId || shouldInitiateStudentAudio(peerId)) {
              voice.callPeer(peerId).catch(() => {});
            }
          }
        }
      } else if (msg.type === 'peer:joined') {
        // Teacher receives notification + chime; Student initiates WebRTC offer (zero glare)
        if (sessionRef.current?.role === 'server' && msg.role === 'client') {
          const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          setNotifications((prev) => [
            ...prev.slice(-3),
            { id, kind: 'join', text: `${msg.name || 'Siswa'} masuk ke kelas` },
          ]);
          playJoinSound();
          setTimeout(() => {
            setNotifications((prev) => prev.filter((n) => n.id !== id));
          }, 4000);
        } else if (sessionRef.current?.role === 'client' && msg.role === 'client') {
          if (studentNoticeTimerRef.current) clearTimeout(studentNoticeTimerRef.current);
          setStudentNotice(`${msg.name || 'Peserta'} masuk ke kelas`);
          studentNoticeTimerRef.current = setTimeout(() => setStudentNotice(''), 3200);
          if (msg.peerId && shouldInitiateStudentAudio(msg.peerId)) {
            voice.callPeer(msg.peerId).catch(() => {});
          }
        } else if (sessionRef.current?.role === 'client' && msg.role === 'server' && msg.peerId) {
          hostPeerIdRef.current = msg.peerId;
          voice.callPeer(msg.peerId).catch(() => {});
        }
      } else if (msg.type === 'peer:left') {
        if (msg.peerId) {
          voice.removePeer(msg.peerId);
          setStudentPointers((prev) => {
            if (!prev[msg.peerId]) return prev;
            const next = { ...prev };
            delete next[msg.peerId];
            return next;
          });
        }
        if (sessionRef.current?.role === 'server' && msg.role === 'client') {
          const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          setNotifications((prev) => [
            ...prev.slice(-3),
            { id, kind: 'leave', text: `${msg.name || 'Siswa'} keluar dari kelas` },
          ]);
          playLeaveSound();
          setTimeout(() => {
            setNotifications((prev) => prev.filter((n) => n.id !== id));
          }, 4000);
        } else if (sessionRef.current?.role === 'client' && msg.role === 'client') {
          if (studentNoticeTimerRef.current) clearTimeout(studentNoticeTimerRef.current);
          setStudentNotice(`${msg.name || 'Peserta'} keluar dari kelas`);
          studentNoticeTimerRef.current = setTimeout(() => setStudentNotice(''), 3200);
        }
      } else if (msg.type === 'board:sync' && msg.snapshot) {
        if (sessionRef.current?.role === 'client') {
          applyIncomingSnapshot(msg.snapshot);
        }
      } else if (msg.type === 'board:patch' && msg.patch) {
        if (sessionRef.current?.role === 'client') {
          enqueueIncomingBoardUpdate((prev) => applyBoardItemsPatch(prev, msg.patch));
        }
      } else if (msg.type === 'slide:change' && typeof msg.activeSlideIndex === 'number') {
        if (sessionRef.current?.role === 'client') {
          enqueueIncomingBoardUpdate((prev) => ({ ...prev, activeSlideIndex: msg.activeSlideIndex }));
        }
      } else if (msg.type === 'theme:sync') {
        if (sessionRef.current?.role === 'client') {
          enqueueIncomingBoardUpdate((prev) => ({
            ...prev,
            boardTheme: msg.boardTheme || prev.boardTheme,
            showGrid: typeof msg.showGrid === 'boolean' ? msg.showGrid : prev.showGrid,
          }));
        }
      } else if (msg.type === 'student:hand') {
        if (sessionRef.current?.role === 'server' && msg.raised) {
          const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          setNotifications((prev) => [
            ...prev.slice(-3),
            { id, kind: 'hand', text: `${msg.name || 'Siswa'} mengangkat tangan` },
          ]);
          playHandRaiseSound();
          setTimeout(() => {
            setNotifications((prev) => prev.filter((n) => n.id !== id));
          }, 5000);
        }
      } else if (msg.type === 'student:point') {
        if (msg.peerId) {
          setStudentPointers((prev) => {
            const next = { ...prev };
            if (msg.point) {
              next[msg.peerId] = {
                peerId: msg.peerId,
                name: msg.name || 'Siswa',
                x: msg.point.x,
                y: msg.point.y,
                color: msg.color || prev[msg.peerId]?.color || '#0052FF',
              };
            } else {
              delete next[msg.peerId];
            }
            return next;
          });
        }
      } else if (msg.type === 'laser:move') {
        if (sessionRef.current?.role === 'client') {
          setLaserPoint(msg.point || null);
        }
      } else if (msg.type === 'magnifier:move') {
        if (sessionRef.current?.role === 'client') {
          setMagnifierState(msg.state || null);
        }
      } else if (msg.type === 'poll:state') {
        setActivePoll(msg.poll || null);
      } else if (msg.type === 'recording:state') {
        setIsRecording(Boolean(msg.recording));
      } else if (msg.type === 'chat:message' && msg.message) {
        setChatMessages((prev) => {
          if (prev.some((m) => m.id === msg.message.id)) return prev;
          return [...prev.slice(-199), msg.message];
        });
        if (msg.message.peerId !== rt.peerId) {
          playChatSound();
        }
      } else if (msg.type === 'blank:state' && msg.blankId) {
        setBlankStates((prev) => ({ ...prev, [msg.blankId]: msg.state }));
        if (msg.feedbackEvent === 'correct') playCorrectSound();
        else if (msg.feedbackEvent === 'retry') playRetrySound();
      } else if (msg.type === 'rtc:offer' || msg.type === 'rtc:answer' || msg.type === 'rtc:ice') {
        voice.handleSignal(msg).catch(() => {});
      }
    };

    const unsub = rt.subscribe((msg) => {
      wsHandlerRef.current?.(msg);
    });

    return () => {
      unsub();
      voice.destroy();
      rt.disconnect();
    };
  }, []);

  const handleStartServer = useCallback(
    ({ name, roomCode, className = '', templateSnapshot = null, settings, allStudentsMuted: initMuted }) => {
      requestMobileLandscape();
      setConnecting(true);
      setErrorMessage('');
      let initialSnap = templateSnapshot ? templateSnapshot : createInitialSnapshot();
      const trimmedClass = String(className || '').trim();
      if (!templateSnapshot && trimmedClass && initialSnap.slides?.[0]) {
        const escaped = trimmedClass
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        initialSnap = {
          ...initialSnap,
          slides: initialSnap.slides.map((s, idx) =>
            idx === 0
              ? {
                  ...s,
                  title: trimmedClass,
                  items: [
                    ...(s.items || []),
                    {
                      id: `title-${Date.now()}`,
                      type: 'text',
                      x: 360,
                      y: 480,
                      boxWidth: 1200,
                      resizeMode: 'auto-height',
                      textAlign: 'center',
                      fontFamily: 'sans',
                      fontSize: 64,
                      fontWeight: 800,
                      color: '#121824',
                      role: 'neutral',
                      text: trimmedClass,
                      html: `<p>${escaped}</p>`,
                    },
                  ],
                }
              : s
          ),
        };
      }
      applyIncomingSnapshot(initialSnap);
      sessionRef.current = { pendingName: name };
      realtimeRef.current?.connectAndJoin({
        type: 'room:create',
        name,
        roomCode: roomCode || '',
        className: trimmedClass,
        authToken: getStoredToken(),
        settings: settings || {},
        allStudentsMuted: Boolean(initMuted),
        initialSnapshot: initialSnap,
      });
    },
    []
  );

  const handleJoinClient = useCallback(({ name, roomCode, pin }) => {
    requestMobileLandscape();
    setConnecting(true);
    setErrorMessage('');
    pendingJoinPayloadRef.current = { name, roomCode };
    sessionRef.current = { pendingName: name };
    realtimeRef.current?.connectAndJoin({
      type: 'room:join',
      name,
      roomCode,
      ...(pin ? { pin } : {}),
    });
  }, []);

  const handleSubmitPin = useCallback((pin) => {
    const base = pendingJoinPayloadRef.current;
    if (!base) return;
    requestMobileLandscape();
    setConnecting(true);
    if (realtimeRef.current?.connected) {
      realtimeRef.current.send({
        type: 'room:join',
        name: base.name,
        roomCode: base.roomCode,
        pin,
      });
    } else {
      realtimeRef.current?.connectAndJoin({
        type: 'room:join',
        name: base.name,
        roomCode: base.roomCode,
        pin,
      });
    }
  }, []);

  const handleCancelPin = useCallback(() => {
    setPinPrompt(null);
    setConnecting(false);
    realtimeRef.current?.disconnect();
  }, []);

  const handleCancelWaiting = useCallback(() => {
    realtimeRef.current?.send({ type: 'room:cancel_request' });
    setWaitingApproval(null);
    setConnecting(false);
    realtimeRef.current?.disconnect();
  }, []);

  const handleUpdateRoomSettings = useCallback((nextSettings, nextAllMuted) => {
    setRoomSettings(nextSettings);
    realtimeRef.current?.send({
      type: 'room:update_settings',
      settings: nextSettings,
      ...(typeof nextAllMuted === 'boolean' ? { allStudentsMuted: nextAllMuted } : {}),
    });
  }, []);

  const handleApproveJoin = useCallback((targetPeerId) => {
    realtimeRef.current?.send({ type: 'room:approve_join', targetPeerId });
  }, []);

  const handleRejectJoin = useCallback((targetPeerId) => {
    realtimeRef.current?.send({ type: 'room:reject_join', targetPeerId });
  }, []);

  const handleRequestMicPermission = useCallback(async () => {
    const voice = voiceRef.current;
    if (!voice) return false;
    const ok = await voice.initMicrophone({ startMuted: true });
    if (ok) {
      setMicPermissionGranted(true);
      setShowMicPermissionModal(false);
    }
    return Boolean(ok);
  }, []);

  const handleToggleMic = useCallback(async () => {
    const voice = voiceRef.current;
    if (!voice) return;
    if (!voice.micAvailable) {
      await voice.initMicrophone({ startMuted: false });
      return;
    }
    voice.setMuted(!voice.muted);
  }, []);

  const handleToggleHand = useCallback(() => {
    const next = !handRaisedRef.current;
    setHandRaised(next);
    realtimeRef.current?.send({ type: 'student:hand', raised: next });
  }, []);

  const handleStudentPoint = useCallback((point) => {
    realtimeRef.current?.send({ type: 'student:point', point: point || null });
  }, []);

  const handleKickStudent = useCallback((targetPeerId) => {
    realtimeRef.current?.send({ type: 'host:kick', targetPeerId });
  }, []);

  const handleMuteStudent = useCallback((targetPeerId, muted) => {
    realtimeRef.current?.send({ type: 'host:mute-peer', targetPeerId, muted });
  }, []);

  const handleToggleMuteAllStudents = useCallback(() => {
    realtimeRef.current?.send({ type: 'host:mute-all', muted: !allStudentsMuted });
  }, [allStudentsMuted]);

  const handleBlankLock = useCallback((blankId, locked) => {
    realtimeRef.current?.send({ type: 'blank:lock', blankId, locked });
  }, []);

  const handleBlankUpdate = useCallback(
    (blankId, value) => {
      setBlankStates((prev) => ({
        ...prev,
        [blankId]: {
          ...(prev[blankId] || {}),
          value,
          status: 'idle',
          updatedByPeerId: selfPeerId,
          updatedByName: sessionRef.current?.name || 'Siswa',
          lockedByPeerId: selfPeerId,
          lockedByName: sessionRef.current?.name || 'Siswa',
        },
      }));
      realtimeRef.current?.send({ type: 'blank:update', blankId, value });
    },
    [selfPeerId]
  );

  const handleBlankFeedback = useCallback((blankId, status, reason = '') => {
    realtimeRef.current?.send({ type: 'blank:feedback', blankId, status, reason });
  }, []);

  const handleLeaveOrEnd = useCallback(({ endRoom = true, showPromo = false } = {}) => {
    const isServer = sessionRef.current?.role === 'server';
    const endedScheduleId = isServer && endRoom ? sessionRef.current?.scheduleId : null;
    if (isServer && endRoom) {
      realtimeRef.current?.send({ type: 'room:pause', showPromo: Boolean(showPromo) });
    }
    voiceRef.current?.destroy();
    const finishDisconnect = () => {
      realtimeRef.current?.disconnect();
    };
    releaseMobileLandscape();
    if (isServer && endRoom) {
      setTimeout(finishDisconnect, 60);
    } else {
      finishDisconnect();
    }
    setSession(null);
    setPeers([]);
    setLaserPoint(null);
    setMagnifierState(null);
    setHandRaised(false);
    setHostConnected(false);
    setLatencyMs(null);
    setClassEndedModal(null);
    setShowMicPermissionModal(false);
    setNotifications([]);
    setAllStudentsMuted(false);
    setStudentPointers({});
    setStudentPointerColor('#0052FF');
    setStudentNotice('');
    if (studentNoticeTimerRef.current) clearTimeout(studentNoticeTimerRef.current);
    setBlankStates({});
    setChatMessages([]);
    setActivePoll(null);
    setIsRecording(false);
    setPendingRequests([]);
    setPinPrompt(null);
    setWaitingApproval(null);
    setSelfPeerId(null);
    if (endedScheduleId) {
      window.setTimeout(() => {
        navigateTo(`/jadwal/${encodeURIComponent(endedScheduleId)}`);
      }, 180);
    }
  }, [navigateTo]);

  const handleSendChat = useCallback((text) => {
    realtimeRef.current?.send({ type: 'chat:send', text });
  }, []);

  const handleStartPoll = useCallback(({ question, options }) => {
    realtimeRef.current?.send({ type: 'poll:start', question, options });
  }, []);

  const handleClosePoll = useCallback(() => {
    realtimeRef.current?.send({ type: 'poll:close' });
  }, []);

  const handleClearPoll = useCallback(() => {
    realtimeRef.current?.send({ type: 'poll:clear' });
  }, []);

  const handleVotePoll = useCallback((optionId) => {
    realtimeRef.current?.send({ type: 'poll:vote', optionId });
  }, []);

  const handleRecordingStateChange = useCallback((recording) => {
    setIsRecording(Boolean(recording));
    realtimeRef.current?.send({ type: 'recording:state', recording: Boolean(recording) });
  }, []);

  const pageKey = session
    ? `workspace-${session.role}-${session.roomCode}`
    : `${route.mode}-${route.scheduleId || route.room}-${['server', 'admin'].includes(route.mode) && !!authUser}`;
  const transition = (page) => (
    <PageTransition key={pageKey} mode={session ? 'workspace' : route.mode}>
      {page}
    </PageTransition>
  );

  if (!session && route.mode === 'admin') {
    return transition(
      <AdminDashboard
        authUser={authUser}
        onAuthChange={handleAuthChange}
        onLogout={handleLogoutAuth}
        onNavigate={navigateTo}
      />
    );
  }

  if (!session && route.mode === 'home') {
    return transition(<BrandLandingPage onNavigate={navigateTo} />);
  }

  if (!session && route.mode === 'download') {
    return transition(<DownloadPage onNavigate={navigateTo} />);
  }

  if (!session && route.mode === 'schedules') {
    return transition(
      <ScheduledClassesPage
        authUser={authUser}
        onNavigate={navigateTo}
        onStartScheduledClass={handleStartServer}
      />
    );
  }

  if (!session && route.mode === 'schedule-detail') {
    return transition(
      <ScheduleDetailPage
        scheduleId={route.scheduleId}
        onNavigate={navigateTo}
      />
    );
  }

  if (!session && route.mode === 'endclassprom') {
    return transition(<EndClassPromPage roomCode={route.room} onNavigate={navigateTo} />);
  }

  if (!session) {
    return transition(
      <LandingScreen
        mode={route.mode}
        initialRoomCode={route.room}
        onNavigate={navigateTo}
        onStartServer={handleStartServer}
        onJoinClient={handleJoinClient}
        authUser={authUser}
        onAuthChange={handleAuthChange}
        onLogout={handleLogoutAuth}
        errorMessage={errorMessage}
        roomNotFoundModal={roomNotFoundModal}
        onDismissRoomNotFound={() => setRoomNotFoundModal(null)}
        roomAccessModal={roomAccessModal}
        onDismissRoomAccessModal={() => setRoomAccessModal(null)}
        pinPrompt={pinPrompt}
        onSubmitPin={handleSubmitPin}
        onCancelPin={handleCancelPin}
        waitingApproval={waitingApproval}
        onCancelWaiting={handleCancelWaiting}
        micPermissionGranted={micPermissionGranted}
        onRequestMicPermission={handleRequestMicPermission}
        connecting={connecting}
      />
    );
  }

  if (session.role === 'server') {
    return transition(
      <ServerWorkspace
        roomCode={session.roomCode}
        teacherName={session.name}
        startedAt={session.startedAt}
        hostPlan={session.hostPlan || authUser?.plan || 'free'}
        isAdmin={authUser?.role === 'admin'}
        notifications={notifications}
        studentPointers={Object.values(studentPointers)}
        allStudentsMuted={allStudentsMuted}
        onKickStudent={handleKickStudent}
        onMuteStudent={handleMuteStudent}
        onToggleMuteAllStudents={handleToggleMuteAllStudents}
        wsConnected={wsConnected}
        latencyMs={latencyMs}
        peers={peers}
        snapshot={snapshot}
        setSnapshot={setSnapshot}
        realtime={realtimeRef.current}
        voice={voiceRef.current}
        isRecording={isRecording}
        onRecordingStateChange={handleRecordingStateChange}
        micMuted={micMuted}
        micAvailable={micAvailable}
        micNotice={micNotice}
        localAudioLevel={localAudioLevel}
        onToggleMic={handleToggleMic}
        onEndSession={(opts) => handleLeaveOrEnd({ endRoom: true, showPromo: Boolean(opts?.showPromo) })}
        onLeaveSession={() => handleLeaveOrEnd({ endRoom: false })}
        blankStates={blankStates}
        selfPeerId={selfPeerId}
        onBlankFeedback={handleBlankFeedback}
        chatMessages={chatMessages}
        onSendChat={handleSendChat}
        activePoll={activePoll}
        onStartPoll={handleStartPoll}
        onClosePoll={handleClosePoll}
        onClearPoll={handleClearPoll}
        roomSettings={roomSettings}
        onUpdateRoomSettings={handleUpdateRoomSettings}
        pendingRequests={pendingRequests}
        onApproveJoin={handleApproveJoin}
        onRejectJoin={handleRejectJoin}
      />
    );
  }

  return transition(
    <ClientWorkspace
      roomCode={session.roomCode}
      studentName={session.name}
      startedAt={session.startedAt}
      classEndedModal={classEndedModal}
      onConfirmClassEnded={handleLeaveOrEnd}
      showMicPermissionModal={showMicPermissionModal}
      onDismissMicModal={() => setShowMicPermissionModal(false)}
      onRequestMicPermission={handleRequestMicPermission}
      wsConnected={wsConnected}
      hostConnected={hostConnected}
      peers={peers}
      studentNotice={studentNotice}
      latencyMs={latencyMs}
      snapshot={snapshot}
      laserPoint={laserPoint}
      studentPointers={Object.values(studentPointers)}
      studentPointerColor={studentPointerColor}
      magnifierState={magnifierState}
      micMuted={micMuted}
      micAvailable={micAvailable}
      micNotice={micNotice}
      teacherSpeakingLevel={teacherSpeakingLevel}
      handRaised={handRaised}
      onToggleMic={handleToggleMic}
      onToggleHand={handleToggleHand}
      onStudentPoint={handleStudentPoint}
      onLeaveRoom={handleLeaveOrEnd}
      blankStates={blankStates}
      selfPeerId={selfPeerId}
      onBlankLock={handleBlankLock}
      onBlankUpdate={handleBlankUpdate}
      chatMessages={chatMessages}
      onSendChat={handleSendChat}
      activePoll={activePoll}
      onVotePoll={handleVotePoll}
      isRecording={isRecording}
      roomSettings={roomSettings}
    />
  );
}
