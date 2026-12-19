import { useState, useEffect, useRef } from 'react';
import {
  MicIcon,
  MicOffIcon,
  HandIcon,
  PointerFingerIcon,
  MaximizeIcon,
  MinimizeIcon,
  LogOutIcon,
  VolumeIcon,
  ZoomInIcon,
  MenuIcon,
  XIcon,
  DownloadIcon,
  MessageSquareIcon,
  UsersIcon,
} from './icons';
import BoardStage from './BoardStage';
import ChatPanel from './ChatPanel';
import { StudentPollCard } from './QuickPollPanel';
import { createEmptySlide } from '../lib/boardModel';
import { formatDuration } from '../lib/soundEffects';
import { exportBoardSlideToPng, exportAllSlidesToPdf } from '../lib/boardExport';
import {
  isMobileViewport,
  isPortraitMobileViewport,
  isFullscreenActive,
  requestMobileLandscape,
  releaseMobileLandscape,
} from '../lib/mobileOrientation';

export default function ClientWorkspace({
  roomCode,
  accountMenu,
  studentName,
  startedAt,
  classEndedModal,
  onConfirmClassEnded,
  showMicPermissionModal = false,
  onDismissMicModal,
  onRequestMicPermission,
  wsConnected,
  hostConnected,
  peers = [],
  studentNotice = '',
  latencyMs,
  snapshot,
  laserPoint,
  studentPointers = [],
  studentPointerColor = '#0052FF',
  magnifierState = null,
  micMuted,
  micAvailable,
  micNotice,
  teacherSpeakingLevel,
  handRaised,
  onToggleMic,
  onToggleHand,
  onStudentPoint,
  onLeaveRoom,
  blankStates = {},
  selfPeerId = null,
  onBlankLock,
  onBlankUpdate,
  chatMessages = [],
  onSendChat,
  activePoll = null,
  onVotePoll,
  isRecording = false,
  roomSettings = {},
}) {
  const [zoomMode, setZoomMode] = useState('fit');
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [isPortraitMobile, setIsPortraitMobile] = useState(() => isPortraitMobileViewport());
  const [now, setNow] = useState(() => Date.now());
  const [panelOpen, setPanelOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [dismissedPollId, setDismissedPollId] = useState(null);
  const [lastReadChatCount, setLastReadChatCount] = useState(0);
  const [pointMode, setPointMode] = useState(false);
  const [localPoint, setLocalPoint] = useState(null);
  const [activeBlank, setActiveBlank] = useState(null);
  const [lockedToast, setLockedToast] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState(null);
  const [chatToast, setChatToast] = useState(null);
  const [participantsOpen, setParticipantsOpen] = useState(false);

  const userExitedFullscreenRef = useRef(false);
  const lastPointSentRef = useRef(0);
  const clearPointTimerRef = useRef(null);
  const blankInputRef = useRef(null);
  const activeBlankRef = useRef(null);
  const lockedToastTimerRef = useRef(null);
  const prevBlankStatusesRef = useRef({});
  const feedbackBannerTimerRef = useRef(null);
  const chatToastTimerRef = useRef(null);
  const lastChatToastIdRef = useRef('');
  const chatToastReadyRef = useRef(false);
  activeBlankRef.current = activeBlank;

  const slides = snapshot.slides || [];
  const activeSlideIndex = Math.min(snapshot.activeSlideIndex || 0, Math.max(0, slides.length - 1));
  const currentSlide = slides[activeSlideIndex] || createEmptySlide(1);
  const boardTheme = snapshot.boardTheme || 'light';
  const showGrid = snapshot.showGrid !== false;
  const participantCount = peers.filter((peer) => peer?.role === 'client').length;
  const unreadChatCount = chatOpen
    ? 0
    : Math.max(
        0,
        chatMessages.filter((m, idx) => idx >= lastReadChatCount && m.peerId !== selfPeerId).length
      );

  useEffect(() => {
    if (chatOpen) {
      setLastReadChatCount(chatMessages.length);
    }
  }, [chatOpen, chatMessages.length]);

  useEffect(() => {
    const latest = chatMessages[chatMessages.length - 1];
    if (!latest) return;
    if (!chatToastReadyRef.current) {
      chatToastReadyRef.current = true;
      lastChatToastIdRef.current = latest.id;
      return;
    }
    if (latest.id === lastChatToastIdRef.current) return;
    lastChatToastIdRef.current = latest.id;
    if (latest.peerId === selfPeerId || chatOpen) return;
    if (chatToastTimerRef.current) clearTimeout(chatToastTimerRef.current);
    setChatToast({ name: latest.name || 'Peserta', text: latest.text || '' });
    chatToastTimerRef.current = setTimeout(() => setChatToast(null), 3600);
  }, [chatMessages, selfPeerId, chatOpen]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (activeBlankRef.current) {
      onBlankLock?.(activeBlankRef.current.blankId, false);
      setActiveBlank(null);
    }
  }, [currentSlide.id, onBlankLock]);

  useEffect(() => {
    if (activeBlank && blankInputRef.current) {
      blankInputRef.current.focus();
    }
  }, [activeBlank]);

  useEffect(() => {
    const prevMap = prevBlankStatusesRef.current || {};
    const nextMap = {};
    for (const [blankId, st] of Object.entries(blankStates || {})) {
      const status = st?.status || 'idle';
      nextMap[blankId] = status;
      const prevStatus = prevMap[blankId];
      if (
        (status === 'correct' || status === 'retry') &&
        prevStatus !== status &&
        (!selfPeerId || st?.updatedByPeerId === selfPeerId)
      ) {
        setFeedbackBanner({
          blankId,
          status,
          value: st?.value || '',
          reason: st?.reason || '',
        });
        if (feedbackBannerTimerRef.current) {
          clearTimeout(feedbackBannerTimerRef.current);
        }
        feedbackBannerTimerRef.current = setTimeout(() => {
          setFeedbackBanner(null);
        }, 5000);
      }
    }
    prevBlankStatusesRef.current = nextMap;
  }, [blankStates, selfPeerId]);

  useEffect(() => {
    return () => {
      if (activeBlankRef.current) {
        onBlankLock?.(activeBlankRef.current.blankId, false);
      }
      if (lockedToastTimerRef.current) {
        clearTimeout(lockedToastTimerRef.current);
      }
      if (feedbackBannerTimerRef.current) {
        clearTimeout(feedbackBannerTimerRef.current);
      }
    };
  }, [onBlankLock]);

  const closeActiveBlank = () => {
    if (!activeBlank) return;
    onBlankLock?.(activeBlank.blankId, false);
    setActiveBlank(null);
  };

  const handleStudentTapBlank = ({ blankId, isError = false, wrongWord = '', sentenceContext = '' }) => {
    const st = blankStates?.[blankId];
    if (st?.lockedByPeerId && st.lockedByPeerId !== selfPeerId) {
      setLockedToast(`Sedang diisi oleh ${st.lockedByName || 'siswa lain'}...`);
      if (lockedToastTimerRef.current) clearTimeout(lockedToastTimerRef.current);
      lockedToastTimerRef.current = setTimeout(() => setLockedToast(''), 2200);
      return;
    }
    if (activeBlank && activeBlank.blankId !== blankId) {
      onBlankLock?.(activeBlank.blankId, false);
    }
    setFeedbackBanner(null);
    setActiveBlank({ blankId, isError, wrongWord, sentenceContext });
    onBlankLock?.(blankId, true);
  };

  const handleStudentTapNonError = () => {
    setLockedToast('Kata ini sudah benar, coba cek kata lain!');
    if (lockedToastTimerRef.current) clearTimeout(lockedToastTimerRef.current);
    lockedToastTimerRef.current = setTimeout(() => setLockedToast(''), 2000);
  };

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(isFullscreenActive());
    const syncOrientation = () => {
      setIsPortraitMobile(isPortraitMobileViewport());
      if (isMobileViewport() && !isFullscreenActive() && !userExitedFullscreenRef.current) {
        requestMobileLandscape();
      }
    };

    if (isMobileViewport() && !isFullscreenActive() && !userExitedFullscreenRef.current) {
      requestMobileLandscape();
    }

    const handleFirstTap = () => {
      if (isMobileViewport() && !isFullscreenActive() && !userExitedFullscreenRef.current) {
        requestMobileLandscape();
      }
    };

    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    window.addEventListener('pointerdown', handleFirstTap, { capture: true });

    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      window.removeEventListener('pointerdown', handleFirstTap, { capture: true });
      if (clearPointTimerRef.current) clearTimeout(clearPointTimerRef.current);
      onStudentPoint?.(null);
      releaseMobileLandscape();
    };
  }, [onStudentPoint]);

  useEffect(() => {
    let wakeLock = null;
    let active = true;

    const requestWakeLock = async () => {
      try {
        if (!active || !('wakeLock' in navigator)) return;
        if (wakeLock && !wakeLock.released) return;
        wakeLock = await navigator.wakeLock.request('screen');
      } catch {
        // Ignore on insecure origins or unsupported browsers
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };

    requestWakeLock();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLock && !wakeLock.released) {
        wakeLock.release().catch(() => {});
      }
    };
  }, []);

  const handleStudentPoint = (pt) => {
    setLocalPoint(pt);
    const t = Date.now();
    if (t - lastPointSentRef.current >= 35) {
      lastPointSentRef.current = t;
      onStudentPoint?.(pt);
    }
    if (clearPointTimerRef.current) clearTimeout(clearPointTimerRef.current);
    clearPointTimerRef.current = setTimeout(() => {
      setLocalPoint(null);
      onStudentPoint?.(null);
    }, 2500);
  };

  const handleTogglePointMode = (e) => {
    e.stopPropagation();
    setPointMode((prev) => {
      const next = !prev;
      if (!next) {
        if (clearPointTimerRef.current) clearTimeout(clearPointTimerRef.current);
        setLocalPoint(null);
        onStudentPoint?.(null);
      }
      return next;
    });
  };

  const toggleFullscreen = async () => {
    try {
      if (!isFullscreenActive()) {
        userExitedFullscreenRef.current = false;
        await requestMobileLandscape();
        if (!isFullscreenActive() && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        }
        setIsFullscreen(isFullscreenActive());
      } else {
        userExitedFullscreenRef.current = true;
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        }
        setIsFullscreen(false);
      }
    } catch {
      // ignore on iOS/unsupported browsers
    }
  };

  return (
    <div
      onClick={() => {
        if (panelOpen) setPanelOpen(false);
        if (chatOpen) setChatOpen(false);
        if (downloadMenuOpen) setDownloadMenuOpen(false);
        if (participantsOpen) setParticipantsOpen(false);
      }}
      onPointerDown={() => {
        if (panelOpen) setPanelOpen(false);
        if (chatOpen) setChatOpen(false);
        if (downloadMenuOpen) setDownloadMenuOpen(false);
        if (participantsOpen) setParticipantsOpen(false);
      }}
      style={{ backgroundColor: boardTheme === 'dark' ? '#0c1018' : 'var(--bb-bg-app)' }}
      className={
        isPortraitMobile
          ? 'fixed top-1/2 left-1/2 w-[100dvh] h-[100dvw] -translate-x-1/2 -translate-y-1/2 rotate-90 overflow-hidden'
          : 'h-screen w-screen relative overflow-hidden'
      }
    >
      {/* Full-Bleed 16:9 Mirroring Board */}
      <main className="w-full h-full relative">
        <div className="absolute right-3 top-3 z-40">{accountMenu}</div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setParticipantsOpen((open) => !open);
            setPanelOpen(false);
            setChatOpen(false);
          }}
          aria-expanded={participantsOpen}
          aria-label="Lihat daftar peserta"
          className="absolute top-3 left-3 z-40 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#121824] shadow-[0_6px_20px_rgba(18,24,36,0.14)] cursor-pointer hover:bg-white transition"
        >
          <UsersIcon size={13} />
          <span>{participantCount} peserta</span>
        </button>
        {participantsOpen && (
          <div
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            className="absolute top-12 left-3 z-50 w-[min(290px,calc(100vw-24px))] max-h-[min(60vh,360px)] overflow-y-auto rounded-2xl bg-white p-3 shadow-[0_14px_40px_rgba(18,24,36,0.20)]"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--bb-border)]">
              <strong className="text-[13px] text-[#121824]">Peserta ({participantCount})</strong>
              <span className="text-[11px] text-[#64748B]">Status mic</span>
            </div>
            <div className="mt-2 space-y-1.5">
              {peers.map((peer) => {
                const teacher = peer.role === 'server';
                return (
                  <div key={peer.peerId} className="flex items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-2.5 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-[#121824]">{peer.name || (teacher ? 'Guru' : 'Peserta')}</p>
                      <p className="text-[10.5px] text-[#64748B]">{teacher ? 'Pengajar' : 'Peserta'}</p>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold ${peer.micMuted ? 'text-[#64748B]' : 'text-[#059669]'}`}>
                      {peer.micMuted ? <MicOffIcon size={13} /> : <MicIcon size={13} />}
                      {peer.micMuted ? 'Mati' : 'Aktif'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <BoardStage
          slide={currentSlide}
          boardTheme={boardTheme}
          showGrid={showGrid}
          readOnly={true}
          laserPoint={laserPoint}
          magnifierState={magnifierState}
          zoomMode={zoomMode}
          edgeToEdge={true}
          rotated90={isPortraitMobile}
          studentPointMode={pointMode}
          onStudentPoint={handleStudentPoint}
          studentPointers={[
            ...studentPointers,
            ...(localPoint ? [{ peerId: 'self', name: studentName, color: studentPointerColor, ...localPoint }] : []),
          ]}
          blankStates={blankStates}
          selfPeerId={selfPeerId}
          onStudentTapBlank={handleStudentTapBlank}
          onStudentTapNonError={handleStudentTapNonError}
          hideErrorsForStudent={Boolean(snapshot.hideErrorsForStudent)}
        />

        {/* Floating Top Input Bar for Mobile/Desktop Fill-in-the-Blank */}
        {activeBlank && (() => {
          const st = blankStates?.[activeBlank.blankId] || {};
          return (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,520px)] bg-white shadow-[0_12px_36px_rgba(18,24,36,0.22)] rounded-2xl p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#526075] truncate">
                  {activeBlank.isError && activeBlank.wrongWord
                    ? `Perbaiki kata "${activeBlank.wrongWord}"`
                    : 'Isi bagian kosong'}
                </span>
                {st.status === 'retry' && (
                  <span className="text-[11px] font-bold text-[#DC2626] shrink-0">
                    Coba lagi
                  </span>
                )}
                {st.status === 'correct' && (
                  <span className="text-[11px] font-bold text-[#059669] shrink-0">
                    Benar!
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={blankInputRef}
                  type="text"
                  value={st.value === '__DELETE__' ? '' : (st.value || '')}
                  onChange={(e) => onBlankUpdate?.(activeBlank.blankId, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') {
                      e.preventDefault();
                      closeActiveBlank();
                    }
                  }}
                  placeholder="Ketik jawaban kamu..."
                  className="bb-input flex-1 h-10 px-3 text-[14px] font-semibold"
                />
                {activeBlank.isError && (
                  <button
                    type="button"
                    onClick={() => {
                      onBlankUpdate?.(activeBlank.blankId, '__DELETE__');
                      onBlankLock?.(activeBlank.blankId, false);
                      setActiveBlank(null);
                    }}
                    className="h-10 px-3 rounded-xl bg-red-500/12 text-[#B91C1C] hover:bg-red-500/20 text-[12px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    Hapus Kata
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeActiveBlank}
                  className="bb-btn-primary h-10 px-4 text-[13px] shrink-0"
                >
                  Selesai
                </button>
              </div>
              {st.reason && (st.status === 'correct' || st.status === 'retry') && (
                <p
                  className={`text-[11px] font-medium leading-snug ${
                    st.status === 'correct' ? 'text-[#047857]' : 'text-[#B91C1C]'
                  }`}
                >
                  {st.reason}
                </p>
              )}
            </div>
          );
        })()}

        {feedbackBanner && !activeBlank && (
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,500px)] bg-white shadow-[0_12px_36px_rgba(18,24,36,0.20)] rounded-2xl px-4 py-3 flex items-start justify-between gap-3"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[13px] font-bold ${
                    feedbackBanner.status === 'correct' ? 'text-[#047857]' : 'text-[#B91C1C]'
                  }`}
                >
                  {feedbackBanner.status === 'correct' ? 'Benar!' : 'Belum tepat'}
                </span>
                {feedbackBanner.value && (
                  <span className="text-[12px] font-semibold text-[#121824] truncate">
                    {feedbackBanner.value === '__DELETE__'
                      ? '(kata dihapus)'
                      : `“${feedbackBanner.value}”`}
                  </span>
                )}
              </div>
              {feedbackBanner.reason && (
                <p className="text-[11.5px] text-[#526075] leading-snug">
                  {feedbackBanner.reason}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {feedbackBanner.status === 'retry' && (
                <button
                  type="button"
                  onClick={() =>
                    handleStudentTapBlank({
                      blankId: feedbackBanner.blankId,
                      sentenceContext: '',
                    })
                  }
                  className="h-8 px-3 rounded-xl bg-[#0052FF] text-white text-[12px] font-semibold cursor-pointer"
                >
                  Revisi
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer"
              >
                <XIcon size={15} />
              </button>
            </div>
          </div>
        )}

        {lockedToast && (
          <div className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-50 bg-[#121824] text-white text-[12px] font-semibold px-3.5 py-2 rounded-xl shadow-lg">
            {lockedToast}
          </div>
        )}

        {/* Student presence and speaker toasts */}
        {(studentNotice || chatToast || teacherSpeakingLevel > 0.08) && (
          <div className="pointer-events-none absolute bottom-4 left-3 z-40 flex max-w-[min(82vw,300px)] flex-col items-start gap-2">
            {chatToast && (
              <div className="inline-flex max-w-full items-start gap-1.5 rounded-2xl bg-white/95 px-2.5 py-1.5 text-[11px] text-[#121824] shadow-[0_6px_20px_rgba(18,24,36,0.14)]">
                <MessageSquareIcon size={13} className="mt-0.5 shrink-0 text-[#0052FF]" />
                <span className="min-w-0"><strong>{chatToast.name}:</strong> <span className="[overflow-wrap:anywhere]">{chatToast.text}</span></span>
              </div>
            )}
            {studentNotice && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#121824] shadow-[0_6px_20px_rgba(18,24,36,0.14)]">
                <UsersIcon size={13} />
                <span>{studentNotice}</span>
              </div>
            )}
            {teacherSpeakingLevel > 0.08 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#121824]/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-[0_6px_20px_rgba(18,24,36,0.18)]">
                <VolumeIcon size={14} active className="animate-pulse" />
                <span>{peers.find((peer) => peer?.role === 'server')?.name || 'Guru'} sedang berbicara</span>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Always-Visible Floating Corner Controls Stack (Download, Point, Hand, Mic above Hamburger) */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-4 right-4 z-30 flex flex-col items-center gap-2"
      >
        {roomSettings.allowBoardDownload !== false && (
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (slides.length > 1) {
                  setDownloadMenuOpen((v) => !v);
                  setPanelOpen(false);
                  setChatOpen(false);
                } else {
                  exportBoardSlideToPng({
                    slide: currentSlide,
                    boardTheme,
                    roomCode,
                    slideIndex: activeSlideIndex,
                  });
                }
              }}
              title="Simpan Papan (PNG / PDF)"
              aria-label="Simpan Papan"
              className={`w-11 h-11 rounded-full shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center transition cursor-pointer ${
                downloadMenuOpen
                  ? 'bg-[var(--bb-primary)] text-white'
                  : 'bg-white text-[var(--bb-text-primary)] hover:bg-[var(--bb-bg-well)]'
              }`}
            >
              <DownloadIcon size={18} />
            </button>
            {downloadMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute right-[54px] top-0 w-[184px] bg-white rounded-2xl p-1.5 shadow-[0_14px_36px_rgba(18,24,36,0.20)] space-y-1"
              >
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    exportBoardSlideToPng({
                      slide: currentSlide,
                      boardTheme,
                      roomCode,
                      slideIndex: activeSlideIndex,
                    });
                  }}
                  className="w-full h-9 px-3 rounded-xl text-left text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
                >
                  Halaman Ini (PNG)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    exportAllSlidesToPdf({
                      slides,
                      boardTheme,
                      roomCode,
                    });
                  }}
                  className="w-full h-9 px-3 rounded-xl text-left text-[12.5px] font-semibold text-[#0052FF] hover:bg-[#EEF4FF] cursor-pointer"
                >
                  Semua Halaman (PDF)
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleTogglePointMode}
          title={pointMode ? 'Matikan Mode Tunjuk' : 'Tunjuk Area di Papan'}
          aria-label="Tunjuk Papan"
          className={`w-11 h-11 rounded-full shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center transition cursor-pointer ${
            pointMode
              ? 'bg-[var(--bb-primary)] text-white'
              : 'bg-white text-[var(--bb-text-primary)] hover:bg-[var(--bb-bg-well)]'
          }`}
        >
          <PointerFingerIcon size={18} active={pointMode} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleHand();
          }}
          title={handRaised ? 'Turunkan Tangan' : 'Angkat Tangan'}
          aria-label={handRaised ? 'Turunkan Tangan' : 'Angkat Tangan'}
          className={`w-11 h-11 rounded-full shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center transition cursor-pointer ${
            handRaised
              ? 'bg-amber-500 text-slate-950'
              : 'bg-white text-[var(--bb-text-primary)] hover:bg-[var(--bb-bg-well)]'
          }`}
        >
          <HandIcon size={18} active={handRaised} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMic();
          }}
          title={!micMuted && micAvailable ? 'Matikan Mic' : 'Nyalakan Mic'}
          aria-label={!micMuted && micAvailable ? 'Matikan Mic' : 'Nyalakan Mic'}
          className={`w-11 h-11 rounded-full shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center transition cursor-pointer ${
            !micMuted && micAvailable
              ? 'bg-[var(--bb-live)] text-white'
              : 'bg-white text-[var(--bb-text-primary)] hover:bg-[var(--bb-bg-well)]'
          }`}
        >
          {!micMuted && micAvailable ? <MicIcon size={18} active /> : <MicOffIcon size={18} />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setChatOpen((v) => {
              const next = !v;
              if (next) setPanelOpen(false);
              return next;
            });
          }}
          title="Chat Kelas"
          aria-label="Chat Kelas"
          className={`relative w-11 h-11 rounded-full shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center transition cursor-pointer ${
            chatOpen
              ? 'bg-[var(--bb-primary)] text-white'
              : 'bg-white text-[var(--bb-text-primary)] hover:bg-[var(--bb-bg-well)]'
          }`}
        >
          <MessageSquareIcon size={18} />
          {unreadChatCount > 0 && (
            <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#FF2D2D] ring-2 ring-white" />
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPanelOpen((v) => {
              const next = !v;
              if (next) setChatOpen(false);
              return next;
            });
          }}
          aria-label={panelOpen ? 'Tutup Panel' : 'Buka Panel'}
          className="w-11 h-11 rounded-full bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] flex items-center justify-center text-[var(--bb-text-primary)] hover:bg-[var(--bb-bg-well)] cursor-pointer transition"
        >
          {panelOpen ? <XIcon size={18} /> : <MenuIcon size={18} />}
        </button>
      </div>

      {/* Subtle Recording Indicator for Student */}
      {isRecording && (
        <div className="pointer-events-none absolute top-12 left-3 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-bold tracking-wide">
          <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" />
          <span>REC</span>
        </div>
      )}

      {/* Student Live Quick Poll Card */}
      {activePoll && activePoll.id !== dismissedPollId && (
        <StudentPollCard
          activePoll={activePoll}
          selfPeerId={selfPeerId}
          onVote={onVotePoll}
          onDismiss={() => setDismissedPollId(activePoll.id)}
        />
      )}

      {/* Floating Chat Panel */}
      {chatOpen && (
        <ChatPanel
          messages={chatMessages}
          selfPeerId={selfPeerId}
          isTeacher={false}
          chatDisabled={Boolean(roomSettings.chatDisabled)}
          onSendMessage={onSendChat}
          onClose={() => setChatOpen(false)}
          className="absolute bottom-4 right-[68px] z-30"
        />
      )}

      {/* Floating Panel (opened via Hamburger button) */}
      {panelOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-4 right-[68px] z-30 w-[256px] bg-white border border-[var(--bb-border)] rounded-2xl p-3.5 shadow-xl space-y-3"
        >
          {/* Compact Status Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--bb-border)]">
            <div className="flex items-center gap-2 min-w-0">
              <img src="/logomark.svg" alt="Belajar Bareng" className="w-6 h-6 object-contain shrink-0" />
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold leading-none truncate text-[var(--bb-text-primary)]">
                  {studentName}
                </p>
                <p className="text-[10.5px] text-[var(--bb-text-muted)] font-mono mt-1 truncate">
                  {roomCode} • Hal {activeSlideIndex + 1}/{Math.max(1, slides.length)}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--bb-text-primary)]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    wsConnected && hostConnected
                      ? 'bg-[var(--bb-live)] animate-pulse'
                      : 'bg-[var(--bb-warning)]'
                  }`}
                />
                <span>{!wsConnected ? 'Sync' : hostConnected ? 'LIVE' : 'Wait'}</span>
              </div>
              <p className="font-mono text-[10.5px] text-[var(--bb-text-secondary)] tabular-nums mt-0.5">
                {formatDuration(startedAt, now)}
                {latencyMs !== null && wsConnected ? ` • ${latencyMs}ms` : ''}
              </p>
            </div>
          </div>

          {/* Display Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setZoomMode((z) => (z === 'fit' ? 'fill' : 'fit'))}
              className="bb-btn-secondary h-9 px-2.5 text-[12px]"
            >
              <ZoomInIcon size={15} />
              <span>{zoomMode === 'fit' ? 'Isi Layar' : 'Pas Layar'}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="bb-btn-secondary h-9 px-2.5 text-[12px]"
            >
              {isFullscreen ? <MinimizeIcon size={15} /> : <MaximizeIcon size={15} />}
              <span>{isFullscreen ? 'Normal' : 'Fullscreen'}</span>
            </button>
          </div>

          {micNotice && (
            <p className="text-[10.5px] text-[var(--bb-text-muted)] text-center leading-snug">
              {micNotice}
            </p>
          )}

          <button
            type="button"
            onClick={onLeaveRoom}
            className="w-full h-9 px-3 rounded-xl bg-red-500/12 text-[var(--bb-danger)] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-red-500/20 whitespace-nowrap"
          >
            <LogOutIcon size={15} />
            <span>Keluar Kelas</span>
          </button>
        </div>
      )}

      {/* Mic Permission Dialog (when entering class without mic access) */}
      {showMicPermissionModal && !classEndedModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[var(--bb-border)] rounded-2xl w-full max-w-[360px] p-6 space-y-4 shadow-xl">
            <div className="space-y-1.5">
              <h2 className="text-[17px] font-bold text-[var(--bb-text-primary)]">
                Izinkan Akses Microphone
              </h2>
              <p className="text-[13px] text-[var(--bb-text-secondary)] leading-relaxed">
                Agar suara kamu bisa terdengar oleh pengajar saat bertanya, izinkan akses microphone terlebih dahulu.
              </p>
              {micNotice && (
                <p className="text-[11.5px] text-[var(--bb-text-muted)] leading-snug pt-1">
                  {micNotice}
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onDismissMicModal}
                className="bb-btn-secondary h-10 px-4 text-[13px]"
              >
                Nanti Saja
              </button>
              <button
                type="button"
                onClick={() => onRequestMicPermission?.()}
                className="bb-btn-primary h-10 px-4 text-[13px] whitespace-nowrap"
              >
                Izinkan Akses Microphone
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Class Ended / Kicked Dialog */}
      {classEndedModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[var(--bb-border)] rounded-2xl w-full max-w-[360px] p-6 space-y-4 shadow-xl">
            <div className="space-y-1.5">
              <h2 className="text-[17px] font-bold text-[var(--bb-text-primary)]">
                {classEndedModal.title || 'Kelas Berakhir'}
              </h2>
              <p className="text-[13px] text-[var(--bb-text-secondary)] leading-relaxed">
                {classEndedModal.message || 'Sesi belajar telah diakhiri oleh pengajar.'}
              </p>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onConfirmClassEnded}
                className="bb-btn-primary h-10 px-4 text-[13px] whitespace-nowrap"
              >
                Keluar Kelas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
