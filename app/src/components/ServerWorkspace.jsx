import SlideManager from './SlideManager';
import { copyItems, insertSlide, moveSlide } from '../lib/slideOrder';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  MousePointerIcon,
  TypeIcon,
  BlocksIcon,
  SparklesIcon,
  PenToolIcon,
  HighlighterIcon,
  ArrowUpRightIcon,
  SquareIcon,
  EraserIcon,
  UndoIcon,
  RedoIcon,
  TrashIcon,
  PlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MicIcon,
  MicOffIcon,
  CopyIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
  GridIcon,
  UsersIcon,
  HandIcon,
  LogOutIcon,
  DownloadIcon,
  XIcon,
  MagnetIcon,
  TextAutoWidthIcon,
  TextAutoHeightIcon,
  TextFixedSizeIcon,
  TextAlignLeftIcon,
  TextAlignCenterIcon,
  TextAlignRightIcon,
  TextAlignJustifyIcon,
  CircleIcon,
  TriangleIcon,
  StarIcon,
  LineIcon,
  ChevronDownIcon,
  SlidersIcon,
  MessageSquareIcon,
  MenuIcon,
  MaximizeIcon,
  MinimizeIcon,
  BarChartIcon,
  UploadIcon,
  RecordCircleIcon,
  StopSquareIcon,
  LockIcon,
} from './icons';
import BoardStage from './BoardStage';
import ShapePropertiesPanel from './ShapePropertiesPanel';
import ChatPanel from './ChatPanel';
import RoomSettingsForm from './RoomSettingsForm';
import ColorWheelPopover from './ColorWheelPopover';
import { TeacherPollPanel } from './QuickPollPanel';
import ProUpgradeModal from './ProUpgradeModal';
import {
  isMobileViewport,
  isPortraitMobileViewport,
  isFullscreenActive,
  requestMobileLandscape,
  releaseMobileLandscape,
} from '../lib/mobileOrientation';
import {
  GRAMMAR_ROLES,
  BOARD_WIDTH,
  BOARD_HEIGHT,
  createEmptySlide,
  createBoardItemsPatch,
  compressImageFileToDataUrl,
  makeItemId,
  getRoleTheme,
  pointsToSmoothSvgPath,
} from '../lib/boardModel';
import { formatDuration } from '../lib/soundEffects';
import {
  exportBoardSlideToPng,
  exportAllSlidesToPdf,
  exportBoardTemplate,
  parseBoardTemplateFile,
} from '../lib/boardExport';
import { ClassRecorder } from '../lib/classRecorder';
import {
  TEXT_PRESETS,
  FONT_FAMILIES,
  FONT_WEIGHTS,
  resolveFontCss,
  findBlankContextInItems,
} from '../lib/richTextEditor';
import { analyzeBlankContext, evaluateBlankAnswer } from '../lib/grammarEngine';
import {
  translateItem,
  renderItemsToPngItem,
  getTrianglePoints,
  getStarPoints,
  getArrowHeadPath,
  mapBlendMode,
  reconcileConnectedLines,
  getConnectorCurve,
  alignItems,
  alignSelectionToCanvas,
  distributeItems,
} from '../lib/boardGeometry';

const SHAPE_TOOLS = [
  { id: 'rect', label: 'Rectangle', key: 'R', Icon: SquareIcon },
  { id: 'ellipse', label: 'Ellipse', key: 'O', Icon: CircleIcon },
  { id: 'line', label: 'Line', key: 'Shift+L', Icon: LineIcon },
  { id: 'arrow', label: 'Arrow', key: 'A', Icon: ArrowUpRightIcon },
  { id: 'triangle', label: 'Polygon', key: '', Icon: TriangleIcon },
  { id: 'star', label: 'Star', key: '', Icon: StarIcon },
];

const TOOLS = [
  { id: 'select', label: 'Pilih', key: 'V', Icon: MousePointerIcon },
  { id: 'text', label: 'Teks', key: 'T', Icon: TypeIcon },
  { id: 'laser', label: 'Laser', key: 'L', Icon: SparklesIcon },
  { id: 'pen', label: 'Pena', key: 'P', Icon: PenToolIcon },
  { id: 'highlighter', label: 'Stabilo', key: 'H', Icon: HighlighterIcon },
  { id: 'eraser', label: 'Hapus', key: 'E', Icon: EraserIcon },
];

export default function ServerWorkspace({
  roomCode,
  teacherName,
  startedAt,
  hostPlan = 'free',
  isAdmin = false,
  notifications = [],
  studentPointers = [],
  allStudentsMuted = false,
  onKickStudent,
  onMuteStudent,
  onToggleMuteAllStudents,
  wsConnected,
  latencyMs,
  peers = [],
  snapshot,
  setSnapshot,
  realtime,
  voice = null,
  isRecording = false,
  onRecordingStateChange,
  micMuted,
  micAvailable,
  micNotice,
  localAudioLevel,
  onToggleMic,
  onEndSession,
  onLeaveSession,
  blankStates = {},
  selfPeerId = null,
  onBlankFeedback,
  chatMessages = [],
  onSendChat,
  activePoll = null,
  onStartPoll,
  onClosePoll,
  onClearPoll,
  roomSettings = {},
  onUpdateRoomSettings,
  pendingRequests = [],
  onApproveJoin,
  onRejectJoin,
}) {
  const [tool, setTool] = useState('select');
  const [lastShapeTool, setLastShapeTool] = useState('rect');
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const [colorWheelOpen, setColorWheelOpen] = useState(false);
  const [activeRole, setActiveRole] = useState('subject');
  const [customColor, setCustomColor] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [laserPoint, setLaserPoint] = useState(null);
  const [copiedMode, setCopiedMode] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [showPromo, setShowPromo] = useState(false);
  const openEndConfirm = () => {
    setShowPromo(false);
    setShowEndConfirm(true);
  };
  const [chatOpen, setChatOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [proModalFeature, setProModalFeature] = useState('');
  const [recordingStartedAt, setRecordingStartedAt] = useState(null);
  const isPro = hostPlan === 'pro';
  const templateInputRef = useRef(null);
  const recorderRef = useRef(null);
  const latestRecordStateRef = useRef({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileInfoExpanded, setMobileInfoExpanded] = useState(false);
  const [zenLaserMode, setZenLaserMode] = useState(false);
  const prevToolBeforeZenRef = useRef('select');
  const mobileInfoTimerRef = useRef(null);
  const chatToastTimerRef = useRef(null);
  const lastChatToastIdRef = useRef('');
  const chatToastReadyRef = useRef(false);
  const [isMobile, setIsMobile] = useState(() => isMobileViewport());
  const [isPortraitMobile, setIsPortraitMobile] = useState(() => isPortraitMobileViewport());
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [lastReadChatCount, setLastReadChatCount] = useState(0);
  const [showStudentsPanel, setShowStudentsPanel] = useState(false);
  const [chatToast, setChatToast] = useState(null);
  const [isEditingItem, setIsEditingItem] = useState(false);
  const [textStyle, setTextStyle] = useState({
    preset: 'H3',
    fontFamily: 'sans',
    fontWeight: 600,
    fontSize: 36,
    resizeMode: 'auto-width',
    textAlign: 'left',
  });
  const [shapeStyle, setShapeStyle] = useState({
    opacity: 1,
    blendMode: 'normal',
    borderRadius: 16,
    fillEnabled: true,
    fillColor: '',
    fillOpacity: 1,
    strokeEnabled: true,
    strokeColor: '',
    strokeOpacity: 1,
    strokeWidth: 4,
    lineStrokeWidth: 5,
    dashed: false,
    curved: false,
    arrowSize: 22,
  });
  const [now, setNow] = useState(() => Date.now());
  const [autoCheckBlanks, setAutoCheckBlanks] = useState(true);
  const prevBlankStatesRef = useRef({});
  const [inspectorSide, setInspectorSide] = useState('right');
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const [isCanvasInteracting, setIsCanvasInteracting] = useState(false);
  const boardDomMapRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const isEditingItemRef = useRef(false);
  isEditingItemRef.current = isEditingItem;
  const prevToolBeforeRightClickRef = useRef(null);
  const clipboardItemsRef = useRef([]);
  const pasteCountRef = useRef(0);
  const lastLiveBroadcastRef = useRef(0);
  const lastLaserBroadcastRef = useRef(0);
  const lastMagnifierBroadcastRef = useRef(0);
  const prevToolBeforeSpaceRef = useRef(null);

  const slides = snapshot.slides || [];
  const activeSlideIndex = Math.min(snapshot.activeSlideIndex || 0, Math.max(0, slides.length - 1));
  const currentSlide = slides[activeSlideIndex] || createEmptySlide(1);

  useEffect(() => {
    const prevAll = prevBlankStatesRef.current || {};
    if (autoCheckBlanks && onBlankFeedback) {
      for (const [blankId, st] of Object.entries(blankStates || {})) {
        const prev = prevAll[blankId];
        const justFinished =
          prev?.lockedByPeerId &&
          !st?.lockedByPeerId &&
          st?.value?.trim() &&
          st?.status === 'idle';
        if (justFinished) {
          const ctx = findBlankContextInItems(currentSlide.items || [], blankId);
          if (ctx) {
            const analysis = analyzeBlankContext(ctx.sentence, ctx.hint);
            const reasonText = ctx.isError && ctx.reason ? ctx.reason : analysis.reason;
            const result = evaluateBlankAnswer(st.value, analysis);
            if (result.isCorrect !== null) {
              onBlankFeedback(blankId, result.isCorrect ? 'correct' : 'retry', reasonText);
            }
          }
        }
      }
    }
    prevBlankStatesRef.current = blankStates || {};
  }, [blankStates, autoCheckBlanks, currentSlide.items, onBlankFeedback]);
  const boardTheme = snapshot.boardTheme || 'light';
  const showGrid = snapshot.showGrid !== false;
  const hideErrorsForStudent = Boolean(snapshot.hideErrorsForStudent);
  latestRecordStateRef.current = {
    slide: currentSlide,
    boardTheme,
    showGrid,
    laserPoint,
    studentPointers,
  };

  const studentPeers = peers.filter((p) => p.role === 'client');
  const selectedItem =
    selectedIds.length === 1
      ? currentSlide.items.find((it) => it.id === selectedIds[0]) || null
      : null;
  const activeTextStyle =
    selectedItem?.type === 'text'
      ? {
          fontFamily: selectedItem.fontFamily || textStyle.fontFamily,
          fontWeight: selectedItem.fontWeight || textStyle.fontWeight,
          fontSize: selectedItem.fontSize || textStyle.fontSize,
          resizeMode: selectedItem.resizeMode || 'auto-width',
          textAlign: selectedItem.textAlign || textStyle.textAlign || 'left',
          preset:
            TEXT_PRESETS.find(
              (p) =>
                p.fontSize === (selectedItem.fontSize || textStyle.fontSize) &&
                p.fontWeight === (selectedItem.fontWeight || textStyle.fontWeight)
            )?.id || '',
        }
      : textStyle;

  const applyTextStyle = (patch) => {
    setTextStyle((prev) => ({ ...prev, ...patch }));
    if (selectedItem?.type === 'text') {
      const nextItems = currentSlide.items.map((it) => {
        if (it.id !== selectedItem.id) return it;
        const next = {
          ...it,
          ...(patch.fontFamily !== undefined ? { fontFamily: patch.fontFamily } : {}),
          ...(patch.fontWeight !== undefined ? { fontWeight: patch.fontWeight } : {}),
          ...(patch.fontSize !== undefined ? { fontSize: patch.fontSize } : {}),
          ...(patch.resizeMode !== undefined ? { resizeMode: patch.resizeMode } : {}),
          ...(patch.textAlign !== undefined ? { textAlign: patch.textAlign } : {}),
        };
        if (patch.resizeMode === 'auto-width') {
          delete next.boxWidth;
          delete next.boxHeight;
        } else if (patch.resizeMode === 'auto-height') {
          next.boxWidth = it.boxWidth || 360;
          delete next.boxHeight;
        } else if (patch.resizeMode === 'fixed') {
          next.boxWidth = it.boxWidth || 360;
          next.boxHeight = it.boxHeight || 160;
        }
        return next;
      });
      handleCommitItems(nextItems);
    }
  };

  const SHAPE_INSPECTOR_TYPES = ['rect', 'ellipse', 'triangle', 'star', 'line', 'arrow'];
  const selectedItems = currentSlide.items.filter((it) => selectedIds.includes(it.id));
  const inspectorMode =
    selectedItems.length > 1
      ? 'multi'
      : selectedItem?.type === 'text'
      ? 'text'
      : selectedItem?.type === 'image'
      ? 'image'
      : SHAPE_INSPECTOR_TYPES.includes(selectedItem?.type)
      ? selectedItem.type === 'line' || selectedItem.type === 'arrow'
        ? 'line'
        : 'shape'
      : SHAPE_INSPECTOR_TYPES.includes(tool)
      ? tool === 'line' || tool === 'arrow'
        ? 'line'
        : 'shape'
      : null;
  const inspectorType =
    selectedItems.length > 1
      ? 'multi'
      : selectedItem?.type === 'text' || selectedItem?.type === 'image'
      ? selectedItem.type
      : SHAPE_INSPECTOR_TYPES.includes(selectedItem?.type)
      ? selectedItem.type
      : SHAPE_INSPECTOR_TYPES.includes(tool)
      ? tool
      : null;
  const showShapeInspector = Boolean(inspectorMode);
  const selectedIsLineLike = selectedItem?.type === 'line' || selectedItem?.type === 'arrow';
  const activeShapeValues =
    selectedItems.length > 1
      ? {
          ...shapeStyle,
          opacity: selectedItems[0]?.opacity ?? 1,
          blendMode: selectedItems[0]?.blendMode || 'normal',
        }
      : selectedItem?.type === 'text'
      ? {
          ...shapeStyle,
          ...activeTextStyle,
          x: selectedItem.x,
          y: selectedItem.y,
          opacity: selectedItem.opacity ?? 1,
          blendMode: selectedItem.blendMode || 'normal',
          textColor: selectedItem.color || '#121824',
        }
      : selectedItem?.type === 'image'
      ? {
          ...shapeStyle,
          x: selectedItem.x,
          y: selectedItem.y,
          w: selectedItem.width || 300,
          h: selectedItem.height || 200,
          opacity: selectedItem.opacity ?? 1,
          blendMode: selectedItem.blendMode || 'normal',
          borderRadius: selectedItem.borderRadius ?? 0,
        }
      : selectedItem && SHAPE_INSPECTOR_TYPES.includes(selectedItem.type)
      ? {
          x: selectedItem.x,
          y: selectedItem.y,
          w: selectedItem.w,
          h: selectedItem.h,
          opacity: selectedItem.opacity ?? 1,
          blendMode: selectedItem.blendMode || 'normal',
          borderRadius: selectedItem.borderRadius ?? 16,
          fillEnabled: selectedItem.fillEnabled !== false,
          fillColor: selectedItem.bg || shapeStyle.fillColor,
          fillOpacity: selectedItem.fillOpacity ?? 1,
          strokeEnabled: selectedItem.strokeEnabled !== false,
          strokeColor: selectedItem.color || shapeStyle.strokeColor,
          strokeOpacity: selectedItem.strokeOpacity ?? 1,
          strokeWidth: selectedIsLineLike ? shapeStyle.strokeWidth : selectedItem.strokeWidth ?? 4,
          lineStrokeWidth: selectedIsLineLike
            ? selectedItem.strokeWidth ?? 5
            : shapeStyle.lineStrokeWidth,
          dashed: Boolean(selectedItem.dashed),
          curved: Boolean(selectedItem.curved),
          arrowSize: selectedItem.arrowSize ?? 22,
        }
      : shapeStyle;

  const applyShapeStyle = (patch) => {
    setShapeStyle((prev) => ({ ...prev, ...patch }));
    if (selectedItems.length > 1) {
      const selSet = new Set(selectedIds);
      const nextItems = currentSlide.items.map((it) =>
        selSet.has(it.id)
          ? {
              ...it,
              ...(patch.opacity !== undefined ? { opacity: patch.opacity } : {}),
              ...(patch.blendMode !== undefined ? { blendMode: patch.blendMode } : {}),
            }
          : it
      );
      handleCommitItems(nextItems);
      return;
    }
    if (!selectedItem) return;
    const isLineLike = selectedItem.type === 'line' || selectedItem.type === 'arrow';
    const posChanged =
      patch.x !== undefined ||
      patch.y !== undefined ||
      patch.w !== undefined ||
      patch.h !== undefined;
    const nextItems = currentSlide.items.map((it) => {
      if (it.id !== selectedItem.id) return it;
      if (it.type === 'text') {
        return {
          ...it,
          ...(patch.x !== undefined ? { x: patch.x } : {}),
          ...(patch.y !== undefined ? { y: patch.y } : {}),
          ...(patch.opacity !== undefined ? { opacity: patch.opacity } : {}),
          ...(patch.blendMode !== undefined ? { blendMode: patch.blendMode } : {}),
          ...(patch.textColor !== undefined ? { color: patch.textColor } : {}),
        };
      }
      if (it.type === 'image') {
        return {
          ...it,
          ...(patch.x !== undefined ? { x: patch.x } : {}),
          ...(patch.y !== undefined ? { y: patch.y } : {}),
          ...(patch.w !== undefined ? { width: patch.w } : {}),
          ...(patch.h !== undefined ? { height: patch.h } : {}),
          ...(patch.opacity !== undefined ? { opacity: patch.opacity } : {}),
          ...(patch.blendMode !== undefined ? { blendMode: patch.blendMode } : {}),
          ...(patch.borderRadius !== undefined ? { borderRadius: patch.borderRadius } : {}),
        };
      }
      if (SHAPE_INSPECTOR_TYPES.includes(it.type)) {
        return {
          ...it,
          ...(!isLineLike && patch.x !== undefined ? { x: patch.x } : {}),
          ...(!isLineLike && patch.y !== undefined ? { y: patch.y } : {}),
          ...(!isLineLike && patch.w !== undefined ? { w: patch.w } : {}),
          ...(!isLineLike && patch.h !== undefined ? { h: patch.h } : {}),
          ...(patch.opacity !== undefined ? { opacity: patch.opacity } : {}),
          ...(patch.blendMode !== undefined ? { blendMode: patch.blendMode } : {}),
          ...(patch.borderRadius !== undefined && it.type === 'rect'
            ? { borderRadius: patch.borderRadius }
            : {}),
          ...(patch.fillEnabled !== undefined ? { fillEnabled: patch.fillEnabled } : {}),
          ...(patch.fillColor !== undefined ? { bg: patch.fillColor } : {}),
          ...(patch.fillOpacity !== undefined ? { fillOpacity: patch.fillOpacity } : {}),
          ...(patch.strokeEnabled !== undefined ? { strokeEnabled: patch.strokeEnabled } : {}),
          ...(patch.strokeColor !== undefined ? { color: patch.strokeColor } : {}),
          ...(patch.strokeOpacity !== undefined ? { strokeOpacity: patch.strokeOpacity } : {}),
          ...(patch.dashed !== undefined ? { dashed: patch.dashed } : {}),
          ...(patch.curved !== undefined && isLineLike ? { curved: patch.curved } : {}),
          ...(patch.arrowSize !== undefined && it.type === 'arrow'
            ? { arrowSize: patch.arrowSize }
            : {}),
          ...(!isLineLike && patch.strokeWidth !== undefined
            ? { strokeWidth: patch.strokeWidth }
            : {}),
          ...(isLineLike && patch.lineStrokeWidth !== undefined
            ? { strokeWidth: patch.lineStrokeWidth }
            : {}),
        };
      }
      return it;
    });
    handleCommitItems(
      posChanged ? reconcileConnectedLines(nextItems, boardDomMapRef.current) : nextItems
    );
  };

  const reorderSelectedLayers = (direction) => {
    if (selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const itemsList = [...currentSlide.items];
    if (direction === 'back') {
      const selectedInOrder = itemsList.filter((it) => selectedSet.has(it.id));
      const unselected = itemsList.filter((it) => !selectedSet.has(it.id));
      handleCommitItems([...selectedInOrder, ...unselected]);
      return;
    }
    if (direction === 'front') {
      const selectedInOrder = itemsList.filter((it) => selectedSet.has(it.id));
      const unselected = itemsList.filter((it) => !selectedSet.has(it.id));
      handleCommitItems([...unselected, ...selectedInOrder]);
      return;
    }
    if (direction === 'backward') {
      for (let i = 1; i < itemsList.length; i += 1) {
        if (selectedSet.has(itemsList[i].id) && !selectedSet.has(itemsList[i - 1].id)) {
          [itemsList[i - 1], itemsList[i]] = [itemsList[i], itemsList[i - 1]];
        }
      }
      handleCommitItems(itemsList);
      return;
    }
    if (direction === 'forward') {
      for (let i = itemsList.length - 2; i >= 0; i -= 1) {
        if (selectedSet.has(itemsList[i].id) && !selectedSet.has(itemsList[i + 1].id)) {
          [itemsList[i + 1], itemsList[i]] = [itemsList[i], itemsList[i + 1]];
        }
      }
      handleCommitItems(itemsList);
    }
  };

  const pushBoardSync = useCallback(
    (nextSnapshot) => {
      snapshotRef.current = nextSnapshot;
      setSnapshot(nextSnapshot);
      realtime.send({ type: 'board:sync', snapshot: nextSnapshot });
    },
    [setSnapshot, realtime]
  );

  const handleCommitItems = useCallback(
    (nextItems) => {
      const prevSnap = snapshotRef.current;
      setUndoStack((u) => [...u.slice(-29), prevSnap]);
      setRedoStack([]);
      const nextSlides = prevSnap.slides.map((s, idx) =>
        idx === activeSlideIndex ? { ...s, items: nextItems } : s
      );
      pushBoardSync({ ...prevSnap, slides: nextSlides });
    },
    [activeSlideIndex, pushBoardSync]
  );

  // Throttled live sync while dragging blocks/text so student phone sees smooth movement
  const handleLiveItemsChange = useCallback(
    (nextItems) => {
      const prevSnap = snapshotRef.current;
      const nextSlides = prevSnap.slides.map((s, idx) =>
        idx === activeSlideIndex ? { ...s, items: nextItems } : s
      );
      const nextSnap = { ...prevSnap, slides: nextSlides };
      const patch = createBoardItemsPatch(
        prevSnap.slides?.[activeSlideIndex]?.items || [],
        nextItems,
        activeSlideIndex
      );
      snapshotRef.current = nextSnap;
      setSnapshot(nextSnap);

      const now = Date.now();
      if (now - lastLiveBroadcastRef.current >= 28) {
        lastLiveBroadcastRef.current = now;
        if (patch.upserts.length || patch.removedIds.length) {
          realtime.send({ type: 'board:patch', patch });
        }
      }
    },
    [activeSlideIndex, setSnapshot, realtime]
  );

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

  const handlePinChatToBoard = useCallback(
    (text) => {
      const clean = String(text || '').trim();
      if (!clean) return;
      const newText = {
        id: makeItemId('text'),
        type: 'text',
        role: 'neutral',
        x: 240,
        y: 220 + ((currentSlide.items.length % 5) * 48),
        fontSize: textStyle.fontSize || 36,
        fontFamily: textStyle.fontFamily || 'sans',
        fontWeight: textStyle.fontWeight || 600,
        textAlign: textStyle.textAlign || 'left',
        resizeMode: 'auto-height',
        boxWidth: 680,
        color: '',
        text: clean,
        html: '',
      };
      handleCommitItems([...currentSlide.items, newText]);
      setSelectedIds([newText.id]);
    },
    [currentSlide.items, textStyle, handleCommitItems]
  );

  const handleLaserMove = useCallback(
    (pt) => {
      setLaserPoint(pt);
      const now = Date.now();
      if (!pt || now - lastLaserBroadcastRef.current >= 24) {
        lastLaserBroadcastRef.current = now;
        realtime.send({ type: 'laser:move', point: pt });
      }
    },
    [realtime]
  );

  const handleMagnifierChange = useCallback(
    (state) => {
      const now = Date.now();
      if (!state || now - lastMagnifierBroadcastRef.current >= 24) {
        lastMagnifierBroadcastRef.current = now;
        realtime.send({ type: 'magnifier:move', state: state || null });
      }
    },
    [realtime]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setRedoStack((r) => [...r, snapshotRef.current]);
      pushBoardSync(previous);
      return u.slice(0, -1);
    });
  }, [pushBoardSync]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u, snapshotRef.current]);
      pushBoardSync(next);
      return r.slice(0, -1);
    });
  }, [pushBoardSync]);

  const handleClearSlide = () => {
    if (currentSlide.items.length === 0) return;
    handleCommitItems([]);
    setSelectedIds([]);
  };

  const changeSlides = (nextSnapshot) => {
    setUndoStack(history => [...history.slice(-29), snapshotRef.current]);
    setRedoStack([]);
    setSelectedIds([]);
    pushBoardSync(nextSnapshot);
  };

  const handleAddSlide = () => changeSlides(insertSlide(snapshotRef.current, false));
  const handleDuplicateSlide = () => changeSlides(insertSlide(snapshotRef.current, true));
  const handleMoveSlide = (from, to) => changeSlides(moveSlide(snapshotRef.current, from, to));

  const handleSwitchSlide = (nextIdx) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, nextIdx));
    const nextSnap = { ...snapshotRef.current, activeSlideIndex: clamped };
    setSnapshot(nextSnap);
    setSelectedIds([]);
    realtime.send({ type: 'slide:change', activeSlideIndex: clamped });
  };

  const handleToggleBoardTheme = () => {
    const nextTheme = boardTheme === 'dark' ? 'light' : 'dark';
    const nextSnap = { ...snapshotRef.current, boardTheme: nextTheme };
    setSnapshot(nextSnap);
    realtime.send({ type: 'theme:sync', boardTheme: nextTheme, showGrid });
  };

  const handleToggleGrid = () => {
    const nextGrid = !showGrid;
    const nextSnap = { ...snapshotRef.current, showGrid: nextGrid };
    setSnapshot(nextSnap);
    realtime.send({ type: 'theme:sync', boardTheme, showGrid: nextGrid });
  };

  const handleRoleColorClick = useCallback((roleId) => {
    setActiveRole(roleId);
    setCustomColor('');
    if (selectedIds.length > 0) {
      const selectedSet = new Set(selectedIds);
      const nextItems = currentSlide.items.map((it) =>
        selectedSet.has(it.id) ? { ...it, role: roleId, color: '' } : it
      );
      handleCommitItems(nextItems);
    }
  }, [selectedIds, currentSlide.items, handleCommitItems]);

  const handleCustomColorSelect = useCallback((hex) => {
    setCustomColor(hex);
    if (selectedIds.length > 0) {
      const selectedSet = new Set(selectedIds);
      const nextItems = currentSlide.items.map((it) =>
        selectedSet.has(it.id) ? { ...it, color: hex } : it
      );
      handleCommitItems(nextItems);
    }
  }, [selectedIds, currentSlide.items, handleCommitItems]);

  const closeAllOverlays = useCallback(() => {
    setShapeMenuOpen(false);
    setColorWheelOpen(false);
    setChatOpen(false);
    setSettingsOpen(false);
    setPollOpen(false);
    setExportMenuOpen(false);
    setShowStudentsPanel(false);
    setMobileMenuOpen(false);
    setMobileInfoExpanded(false);
  }, []);

  const bumpMobileInfoExpand = useCallback(() => {
    setMobileInfoExpanded(true);
    if (mobileInfoTimerRef.current) clearTimeout(mobileInfoTimerRef.current);
    mobileInfoTimerRef.current = setTimeout(() => {
      setMobileInfoExpanded(false);
    }, 5000);
  }, []);

  const handleToggleZenLaserMode = useCallback(() => {
    setZenLaserMode((prev) => {
      if (!prev) {
        prevToolBeforeZenRef.current = tool === 'laser' ? 'select' : tool;
        closeAllOverlays();
        setSelectedIds([]);
        setTool('laser');
        return true;
      }
      setTool(prevToolBeforeZenRef.current || 'select');
      handleLaserMove(null);
      return false;
    });
  }, [tool, closeAllOverlays, handleLaserMove]);

  const hideChrome = isCanvasInteracting || zenLaserMode;
  const hideForMobileInspector = isMobile && Boolean(showShapeInspector && !inspectorCollapsed);

  useEffect(() => {
    const onEscZen = (e) => {
      if (e.key === 'Escape' && zenLaserMode) {
        setZenLaserMode(false);
        setTool(prevToolBeforeZenRef.current || 'select');
        handleLaserMove(null);
      }
    };
    window.addEventListener('keydown', onEscZen);
    return () => window.removeEventListener('keydown', onEscZen);
  }, [zenLaserMode, handleLaserMove]);

  // Disable built-in desktop browser shortcuts (Save, Print, Find, Reload, Zoom, History, etc.)
  useEffect(() => {
    if (isMobile) return;
    const isInputEl = (target) => {
      const tag = target?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable;
    };
    const EDITABLE_CTRL_KEYS = new Set(['c', 'v', 'x', 'a', 'z', 'y', 'b', 'i', 'u']);
    const BLOCKED_FN_KEYS = new Set(['F1', 'F3', 'F5', 'F6', 'F7', 'F12']);
    const BLOCKED_BROWSER_CTRL_KEYS = new Set([
      's', 'p', 'f', 'h', 'j', 'k', 'l', 'o', 'r', 'e', 'd', 'g', 'u',
      '=', '+', '-', '_', '0',
    ]);

    const onKeyDownBlockBrowser = (e) => {
      if (BLOCKED_FN_KEYS.has(e.key)) {
        e.preventDefault();
        return;
      }
      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        const editing = isInputEl(e.target) || isEditingItemRef.current;
        if (editing && EDITABLE_CTRL_KEYS.has(k)) {
          return;
        }
        if (BLOCKED_BROWSER_CTRL_KEYS.has(k)) {
          e.preventDefault();
        }
      }
    };

    const onWheelBlockZoom = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('keydown', onKeyDownBlockBrowser);
    window.addEventListener('wheel', onWheelBlockZoom, { passive: false });
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('keydown', onKeyDownBlockBrowser);
      window.removeEventListener('wheel', onWheelBlockZoom);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      if (mobileInfoTimerRef.current) clearTimeout(mobileInfoTimerRef.current);
    };
  }, []);

  const handleCopyInviteLink = async (mode = 'link') => {
    const joinUrl = `${window.location.origin}/kelas/client?room=${encodeURIComponent(roomCode)}`;
    const hasPin = Boolean(roomSettings?.pinEnabled && roomSettings?.pin);
    const text =
      mode === 'code'
        ? hasPin
          ? `${roomCode} (PIN: ${roomSettings.pin})`
          : roomCode
        : hasPin
        ? `${joinUrl}\nPIN: ${roomSettings.pin}`
        : joinUrl;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleExportPng = () => {
    exportBoardSlideToPng({
      slide: currentSlide,
      boardTheme,
      roomCode,
      slideIndex: activeSlideIndex,
    });
  };

  const handleExportPdf = () => {
    if (!isPro) {
      setProModalFeature('Export Semua Halaman ke PDF');
      return;
    }
    exportAllSlidesToPdf({
      slides,
      boardTheme,
      roomCode,
    });
  };

  const handleToggleRecording = async () => {
    if (!isPro) {
      setProModalFeature('Rekam Kelas (Papan + Suara)');
      return;
    }
    if (recorderRef.current?.recording) {
      await recorderRef.current.stop();
      recorderRef.current = null;
      setRecordingStartedAt(null);
      onRecordingStateChange?.(false);
      return;
    }
    try {
      const rec = new ClassRecorder({
        getState: () => latestRecordStateRef.current,
        getAudioStreams: () => voice?.getAllAudioStreams?.() || [],
        roomCode,
        isMobile,
      });
      await rec.start();
      recorderRef.current = rec;
      setRecordingStartedAt(Date.now());
      onRecordingStateChange?.(true);
    } catch {
      onRecordingStateChange?.(false);
    }
  };

  useEffect(() => {
    return () => {
      if (recorderRef.current?.recording) {
        recorderRef.current.stop();
        recorderRef.current = null;
      }
    };
  }, []);

  const handleSaveTemplate = () => {
    if (!isPro) {
      setProModalFeature('Simpan Materi (.kavio)');
      return;
    }
    exportBoardTemplate({
      snapshot: snapshotRef.current,
      roomCode,
    });
  };

  const openTemplatePicker = () => {
    setMobileMenuOpen(false);
    if (!isPro) {
      setProModalFeature('Import Template (.kavio)');
      return;
    }
    templateInputRef.current?.click();
  };

  const handleImportTemplateFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const loaded = await parseBoardTemplateFile(file);
      // Fresh IDs keep previous answers and locks out of a reimported lesson.
      const slides = loaded.slides.map(slide => ({
        ...slide,
        id: makeItemId('slide'),
        items: copyItems(slide.items),
      }));
      changeSlides({ ...snapshotRef.current, ...loaded, slides, hideErrorsForStudent: false });
    } catch {
      window.alert('Template tidak bisa dibaca. Pilih file .kavio atau .kavio.json yang valid.');
    }
  };

  // Keyboard shortcuts for fast PC teaching without touchscreen
  useEffect(() => {
    const isTypingTarget = (e) => {
      if (isEditingItemRef.current) return true;
      const targetTag = e.target?.tagName;
      const activeTag = document.activeElement?.tagName;
      return (
        targetTag === 'INPUT' ||
        targetTag === 'TEXTAREA' ||
        targetTag === 'SELECT' ||
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        activeTag === 'SELECT' ||
        Boolean(e.target?.isContentEditable) ||
        Boolean(document.activeElement?.isContentEditable)
      );
    };

    const onKeyDown = (e) => {
      if (isTypingTarget(e)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedIds([]);
        setShapeMenuOpen(false);
        setTool('select');
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === '\\' || e.code === 'Backslash')) {
        e.preventDefault();
        setInspectorCollapsed((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'a' || e.code === 'KeyA')) {
        e.preventDefault();
        setTool('select');
        setSelectedIds(currentSlide.items.map((it) => it.id));
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'd' || e.code === 'KeyD')) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          const selectedSet = new Set(selectedIds);
          const groupMap = new Map();
          const clones = currentSlide.items
            .filter((it) => selectedSet.has(it.id))
            .map((it) => {
              let nextGroupId;
              if (it.groupId) {
                if (!groupMap.has(it.groupId)) groupMap.set(it.groupId, makeItemId('grp'));
                nextGroupId = groupMap.get(it.groupId);
              }
              const shifted = translateItem(it, 32, 32);
              return {
                ...shifted,
                id: makeItemId(it.type),
                ...(nextGroupId ? { groupId: nextGroupId } : {}),
              };
            });
          handleCommitItems([...currentSlide.items, ...clones]);
          setTool('select');
          setSelectedIds(clones.map((c) => c.id));
        }
        return;
      }

      if (
        selectedIds.length > 0 &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const selectedSet = new Set(selectedIds);
        handleCommitItems(
          currentSlide.items.map((it) => (selectedSet.has(it.id) ? translateItem(it, dx, dy) : it))
        );
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === '[' || e.code === 'BracketLeft')) {
        e.preventDefault();
        if (selectedIds.length > 0) {
          reorderSelectedLayers(e.altKey ? 'backward' : 'back');
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === ']' || e.code === 'BracketRight')) {
        e.preventDefault();
        if (selectedIds.length > 0) {
          reorderSelectedLayers(e.altKey ? 'forward' : 'front');
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'g' || e.code === 'KeyG')) {
        e.preventDefault();
        if (selectedIds.length === 0) return;
        const selectedSet = new Set(selectedIds);
        if (e.shiftKey) {
          handleCommitItems(
            currentSlide.items.map((it) => {
              if (!selectedSet.has(it.id)) return it;
              const { groupId: _removed, ...rest } = it;
              return rest;
            })
          );
          setSelectedIds([]);
        } else if (selectedIds.length >= 2) {
          const newGroupId = makeItemId('grp');
          handleCommitItems(
            currentSlide.items.map((it) =>
              selectedSet.has(it.id) ? { ...it, groupId: newGroupId } : it
            )
          );
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          const selectedSet = new Set(selectedIds);
          clipboardItemsRef.current = currentSlide.items
            .filter((it) => selectedSet.has(it.id))
            .map((it) => structuredClone(it));
          pasteCountRef.current = 0;
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        if (e.shiftKey) {
          e.preventDefault();
          if (clipboardItemsRef.current.length > 0) {
            renderItemsToPngItem(clipboardItemsRef.current, boardTheme).then((pngItem) => {
              if (!pngItem) return;
              handleCommitItems([...currentSlide.items, pngItem]);
              setTool('select');
              setSelectedIds([pngItem.id]);
            });
          }
          return;
        }
        if (clipboardItemsRef.current.length > 0) {
          e.preventDefault();
          pasteCountRef.current += 1;
          const offset = 32 * pasteCountRef.current;
          const groupMap = new Map();
          const clones = clipboardItemsRef.current.map((it) => {
            let nextGroupId;
            if (it.groupId) {
              if (!groupMap.has(it.groupId)) groupMap.set(it.groupId, makeItemId('grp'));
              nextGroupId = groupMap.get(it.groupId);
            }
            const shifted = translateItem(it, offset, offset);
            return {
              ...shifted,
              id: makeItemId(it.type),
              ...(nextGroupId ? { groupId: nextGroupId } : { groupId: undefined }),
            };
          });
          handleCommitItems([...currentSlide.items, ...clones]);
          setTool('select');
          setSelectedIds(clones.map((c) => c.id));
          return;
        }
      }

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        prevToolBeforeSpaceRef.current = tool;
        setTool('laser');
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        const selectedSet = new Set(selectedIds);
        handleCommitItems(
          reconcileConnectedLines(currentSlide.items.filter((it) => !selectedSet.has(it.id)))
        );
        setSelectedIds([]);
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const lower = e.key.toLowerCase();
      if (e.shiftKey && (lower === 'v' || lower === 'h' || lower === 'f')) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          const alignMode =
            lower === 'v' ? 'center-v' : lower === 'h' ? 'center-h' : 'center-both';
          handleCommitItems(
            alignSelectionToCanvas(
              currentSlide.items,
              selectedIds,
              alignMode,
              boardDomMapRef.current,
              BOARD_WIDTH,
              BOARD_HEIGHT
            )
          );
        }
        return;
      }
      if (lower === 'u' && e.shiftKey) {
        if (selectedIds.length > 0) {
          const selectedSet = new Set(selectedIds);
          const selectedTexts = currentSlide.items.filter(
            (it) => selectedSet.has(it.id) && it.type === 'text'
          );
          if (selectedTexts.length > 0) {
            e.preventDefault();
            const enable = selectedTexts.some((it) => !it.showGrammarRoles);
            const nextItems = currentSlide.items.map((it) =>
              selectedSet.has(it.id) && it.type === 'text'
                ? { ...it, showGrammarRoles: enable }
                : it
            );
            handleCommitItems(nextItems);
          }
        }
        return;
      }
      if (lower === 'l' && e.shiftKey) {
        setLastShapeTool('line');
        setTool('line');
        return;
      }
      if (lower === 'r') {
        setLastShapeTool('rect');
        setTool('rect');
        return;
      }
      if (lower === 'o') {
        setLastShapeTool('ellipse');
        setTool('ellipse');
        return;
      }
      if (lower === 'a') {
        setLastShapeTool('arrow');
        setTool('arrow');
        return;
      }

      const matchedTool = TOOLS.find((t) => t.key.toLowerCase() === lower);
      if (matchedTool) {
        setTool(matchedTool.id);
        return;
      }

      const matchedRole = GRAMMAR_ROLES.find((r) => r.key === e.key);
      if (matchedRole) {
        handleRoleColorClick(matchedRole.id);
      }
    };

    const onKeyUp = (e) => {
      if (isTypingTarget(e)) return;
      if (e.code === 'Space' && prevToolBeforeSpaceRef.current) {
        setTool(prevToolBeforeSpaceRef.current);
        prevToolBeforeSpaceRef.current = null;
        handleLaserMove(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [tool, selectedIds, boardTheme, currentSlide.items, handleUndo, handleRedo, handleCommitItems, handleLaserMove, handleRoleColorClick]);

  // Ctrl+V paste image directly onto the board
  useEffect(() => {
    const onPaste = async (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const itemsList = e.clipboardData?.items || [];
      for (const clip of itemsList) {
        if (clip.type.startsWith('image/')) {
          e.preventDefault();
          const file = clip.getAsFile();
          if (!file) return;
          const compressed = await compressImageFileToDataUrl(file);
          const newImg = {
            id: makeItemId('img'),
            type: 'image',
            x: 160,
            y: 120,
            width: compressed.width,
            height: compressed.height,
            src: compressed.src,
          };
          handleCommitItems([...currentSlide.items, newImg]);
          setTool('select');
          setSelectedIds([newImg.id]);
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [currentSlide.items, handleCommitItems]);

  const handleTempEraserStart = useCallback(() => {
    if (prevToolBeforeRightClickRef.current === null) {
      prevToolBeforeRightClickRef.current = toolRef.current;
      setTool('eraser');
    }
  }, []);

  const handleTempEraserEnd = useCallback(() => {
    if (prevToolBeforeRightClickRef.current !== null) {
      setTool(prevToolBeforeRightClickRef.current);
      prevToolBeforeRightClickRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onGlobalRelease = () => handleTempEraserEnd();
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('blur', onGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('blur', onGlobalRelease);
    };
  }, [handleTempEraserEnd]);

  useEffect(() => {
    const updateViewport = () => {
      setIsMobile(isMobileViewport());
      setIsPortraitMobile(isPortraitMobileViewport());
      setIsFullscreen(isFullscreenActive());
    };
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    document.addEventListener('fullscreenchange', updateViewport);
    document.addEventListener('webkitfullscreenchange', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
      document.removeEventListener('fullscreenchange', updateViewport);
      document.removeEventListener('webkitfullscreenchange', updateViewport);
    };
  }, []);

  const handleToggleMobileFullscreen = async () => {
    if (isFullscreenActive()) {
      await releaseMobileLandscape();
    } else {
      await requestMobileLandscape();
    }
    setIsFullscreen(isFullscreenActive());
  };

  const handleToggleGrammarRolesOnSelected = () => {
    if (selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const selectedTexts = currentSlide.items.filter(
      (it) => selectedSet.has(it.id) && it.type === 'text'
    );
    if (selectedTexts.length === 0) return;
    const enable = selectedTexts.some((it) => !it.showGrammarRoles);
    const nextItems = currentSlide.items.map((it) =>
      selectedSet.has(it.id) && it.type === 'text'
        ? { ...it, showGrammarRoles: enable }
        : it
    );
    handleCommitItems(nextItems);
  };

  return (
    <div
      onPointerDown={closeAllOverlays}
      onContextMenu={(e) => e.preventDefault()}
      className={`h-screen w-screen flex flex-col overflow-hidden bg-[var(--bb-bg-app)] ${
        isMobile ? 'relative' : ''
      }`}
    >
      {/* Desktop Top Bar (hidden on Mobile Landscape Teacher Mode, slides out in Zen Laser mode) */}
      {!isMobile && (
      <header
        onPointerDown={(e) => e.stopPropagation()}
        className={`h-14 px-3 sm:px-5 bg-white border-b border-[var(--bb-border)] flex items-center justify-between gap-3 shrink-0 z-20 transition-all duration-200 ease-out ${
          zenLaserMode ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <img src="/logomark.svg" alt="Belajar Bareng" className="w-9 h-9 object-contain shrink-0" />
          <p className="hidden sm:block text-[15px] font-extrabold tracking-tight leading-none truncate">
            Belajar <span className="text-[var(--bb-primary)]">Bareng</span>
          </p>

          <span className="w-px h-5 bg-[var(--bb-border)] shrink-0" />

          {/* Room Code & Copy Link (no container, no green dot) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyInviteLink('code')}
              title="Salin Kode Kelas"
              className="font-mono text-[13px] font-bold tracking-wider text-[var(--bb-text-primary)] cursor-pointer hover:text-[var(--bb-primary)] transition"
            >
              {roomCode}
            </button>
            <button
              type="button"
              onClick={() => handleCopyInviteLink('link')}
              className="text-[12px] font-semibold text-[var(--bb-primary)] hover:opacity-80 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap transition"
            >
              {copiedMode === 'link' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              <span>{copiedMode === 'link' ? 'Link Disalin' : 'Salin Link Siswa'}</span>
            </button>
          </div>
        </div>

        {/* Center/Right Telemetry & Audio Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2 px-1.5 text-[12px]">
            <span className="font-mono font-semibold text-[var(--bb-text-primary)] tabular-nums">
              {formatDuration(startedAt, now)}
            </span>
            {latencyMs !== null && (
              <span className="font-mono text-[11.5px] text-[var(--bb-text-muted)] tabular-nums">
                {latencyMs}ms
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setShowStudentsPanel((v) => {
                const next = !v;
                if (next) {
                  setChatOpen(false);
                  setSettingsOpen(false);
                }
                return next;
              });
            }}
            title="Daftar & Kontrol Siswa"
            className={`relative h-9 px-2 rounded-lg inline-flex items-center gap-1.5 text-[13px] font-semibold transition cursor-pointer whitespace-nowrap tabular-nums ${
              showStudentsPanel
                ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
            }`}
          >
            <UsersIcon size={18} active={showStudentsPanel} />
            <span>{studentPeers.length}</span>
            {pendingRequests.length > 0 && (
              <span className="absolute top-1.5 right-1 w-2 h-2 rounded-full bg-[#FF2D2D]" />
            )}
          </button>

          {/* Chat Toggle (icon-only, clean header) */}
          <button
            type="button"
            onClick={() => {
              setChatOpen((v) => {
                const next = !v;
                if (next) {
                  setShowStudentsPanel(false);
                  setSettingsOpen(false);
                }
                return next;
              });
            }}
            title="Chat Kelas"
            aria-label="Chat Kelas"
            className={`relative w-9 h-9 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
              chatOpen
                ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
            }`}
          >
            <MessageSquareIcon size={18} />
            {unreadChatCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF2D2D]" />
            )}
          </button>

          {/* Quick Poll Toggle (icon-only, clean header) */}
          <button
            type="button"
            onClick={() => {
              if (!isPro) {
                setProModalFeature('Quick Poll / Kuis Cepat');
                return;
              }
              setPollOpen((v) => {
                const next = !v;
                if (next) {
                  setShowStudentsPanel(false);
                  setChatOpen(false);
                  setSettingsOpen(false);
                  setExportMenuOpen(false);
                }
                return next;
              });
            }}
            title={isPro ? 'Quick Poll / Kuis Cepat' : 'Quick Poll (Khusus Pro)'}
            aria-label="Quick Poll"
            className={`relative w-9 h-9 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
              pollOpen
                ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
            }`}
          >
            <BarChartIcon size={18} />
            {!isPro && (
              <LockIcon size={10} className="absolute bottom-1 right-1 text-[#0052FF]" />
            )}
            {activePoll && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0052FF]" />
            )}
          </button>

          {/* Room Settings Toggle (icon-only, clean header) */}
          <button
            type="button"
            onClick={() => {
              setSettingsOpen((v) => {
                const next = !v;
                if (next) {
                  setShowStudentsPanel(false);
                  setChatOpen(false);
                }
                return next;
              });
            }}
            title="Pengaturan Kelas"
            aria-label="Pengaturan Kelas"
            className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
              settingsOpen
                ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
            }`}
          >
            <SlidersIcon size={18} />
          </button>

          {/* Mic Toggle (icon-only, no label, no container) */}
          <button
            type="button"
            onClick={onToggleMic}
            title={micNotice || (micMuted ? 'Nyalakan Mikrofon' : 'Matikan Mikrofon')}
            aria-label={micMuted ? 'Nyalakan Mikrofon' : 'Matikan Mikrofon'}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center hover:bg-black/5 transition cursor-pointer"
          >
            {!micMuted && micAvailable ? (
              <MicIcon size={18} active className="text-[var(--bb-live)]" />
            ) : (
              <MicOffIcon size={18} className="text-[var(--bb-text-muted)]" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleGrid}
            title="Tampilkan/Sembunyikan Grid"
            className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition ${
              showGrid
                ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
            }`}
          >
            <GridIcon size={17} active={showGrid} />
          </button>

          <button
            type="button"
            onClick={handleToggleBoardTheme}
            title="Mode Papan Gelap / Putih"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5 cursor-pointer transition"
          >
            {boardTheme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          </button>

          <button
            type="button"
            onClick={() => setAutoCheckBlanks((v) => !v)}
            title={
              autoCheckBlanks
                ? 'Auto-Cek Grammar AI Aktif (nilai otomatis saat siswa selesai)'
                : 'Mode Copilot AI (saran tampil untuk guru konfirmasi)'
            }
            className={`hidden sm:inline-flex items-center gap-1 h-9 px-2.5 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
              autoCheckBlanks
                ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
            }`}
          >
            <CheckIcon size={15} />
            <span>Auto-Cek</span>
          </button>

          <button
            type="button"
            onClick={openTemplatePicker}
            title="Import Template (.kavio) dan ganti materi kelas"
            aria-label="Import Template"
            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5"
          >
            <UploadIcon size={16} />
            <span className="hidden xl:inline">Import Template</span>
            {!isPro && <LockIcon size={12} />}
          </button>

          {/* Record Class Toggle (clean board + mixed audio) */}
          <button
            type="button"
            onClick={handleToggleRecording}
            title={
              !isPro
                ? 'Rekam Kelas (Khusus Pro)'
                : isRecording
                ? 'Hentikan & Simpan Rekaman'
                : 'Rekam Kelas (Papan + Suara)'
            }
            className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap tabular-nums ${
              isRecording
                ? 'bg-[#EF4444] text-white'
                : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
            }`}
          >
            {isRecording ? (
              <>
                <StopSquareIcon size={14} />
                <span className="font-mono">{formatDuration(recordingStartedAt, now)}</span>
              </>
            ) : (
              <>
                <RecordCircleIcon size={16} className="text-[#EF4444]" />
                <span className="hidden md:inline">Rekam</span>
                {!isPro && <LockIcon size={11} className="text-[#0052FF]" />}
              </>
            )}
          </button>

          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setExportMenuOpen((v) => {
                  const next = !v;
                  if (next) {
                    setShowStudentsPanel(false);
                    setChatOpen(false);
                    setSettingsOpen(false);
                    setPollOpen(false);
                  }
                  return next;
                });
              }}
              title="Simpan Materi & Export"
              className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-[12px] font-semibold cursor-pointer transition whitespace-nowrap ${
                exportMenuOpen
                  ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                  : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
              }`}
            >
              <DownloadIcon size={16} />
              <span>Export</span>
            </button>

            {exportMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute right-0 top-11 z-40 w-[224px] bg-white rounded-2xl p-1.5 shadow-[0_14px_40px_rgba(18,24,36,0.18)] space-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleExportPng();
                  }}
                  className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
                >
                  <DownloadIcon size={15} />
                  <span>Halaman Ini (PNG)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleExportPdf();
                  }}
                  className="w-full h-9 px-3 rounded-xl flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <DownloadIcon size={15} />
                    <span>Semua Halaman (PDF)</span>
                  </span>
                  {!isPro && <LockIcon size={12} className="text-[#0052FF]" />}
                </button>
                <div className="h-px bg-black/5 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleSaveTemplate();
                  }}
                  className="w-full h-9 px-3 rounded-xl flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <DownloadIcon size={15} />
                    <span>Simpan Materi (.kavio)</span>
                  </span>
                  {!isPro && <LockIcon size={12} className="text-[#0052FF]" />}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openEndConfirm}
            className="h-9 px-3 rounded-lg bg-red-500/10 hover:bg-red-500/18 text-[var(--bb-danger)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
          >
            <LogOutIcon size={16} />
            <span className="hidden sm:inline">Akhiri</span>
          </button>
        </div>
      </header>
      )}

      {/* Mobile Compact Floating Top Bar (Landscape Touch Teacher Mode) */}
      {isMobile && (
        <>
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`fixed top-2.5 left-2.5 z-30 flex items-center gap-2 transition-all duration-200 ease-out ${
              hideChrome ? '-translate-y-20 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
            }`}
          >
            {/* Auto-Collapsing Class Info Pill */}
            <div
              className={`flex items-center bg-white/95 backdrop-blur-md rounded-2xl h-10 shadow-[0_6px_20px_rgba(18,24,36,0.14)] transition-all ${
                mobileInfoExpanded ? 'gap-1.5 px-2.5' : 'w-10 justify-center px-0'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (mobileInfoExpanded) {
                    setMobileInfoExpanded(false);
                  } else {
                    bumpMobileInfoExpand();
                  }
                }}
                aria-label="Info Kelas"
                className="relative w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <img src="/logomark.svg" alt="Belajar Bareng" className="w-6 h-6 object-contain" />
                {!mobileInfoExpanded && pendingRequests.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#FF2D2D]" />
                )}
              </button>
              {mobileInfoExpanded && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleCopyInviteLink('code');
                      bumpMobileInfoExpand();
                    }}
                    className="font-mono text-[12px] font-bold tracking-wider text-[#121824] px-1 cursor-pointer whitespace-nowrap"
                    title="Salin Kode Kelas"
                  >
                    {copiedMode === 'code' ? 'Disalin' : roomCode}
                  </button>
                  <span className="w-px h-4 bg-black/10" />
                  <span className="font-mono text-[11px] font-semibold text-[#526075] tabular-nums whitespace-nowrap">
                    {formatDuration(startedAt, now)}
                  </span>
                  <span className="w-px h-4 bg-black/10" />
                  <button
                    type="button"
                    onClick={() => {
                      bumpMobileInfoExpand();
                      setShowStudentsPanel((v) => {
                        const next = !v;
                        if (next) {
                          setChatOpen(false);
                          setSettingsOpen(false);
                          setMobileMenuOpen(false);
                        }
                        return next;
                      });
                    }}
                    className="relative h-8 px-1.5 rounded-lg inline-flex items-center gap-1 text-[12px] font-bold text-[#121824] cursor-pointer"
                  >
                    <UsersIcon size={15} active={showStudentsPanel} />
                    <span>{studentPeers.length}</span>
                    {pendingRequests.length > 0 && (
                      <span className="absolute top-1 right-0.5 w-2 h-2 rounded-full bg-[#FF2D2D]" />
                    )}
                  </button>
                </>
              )}
            </div>

            {/* Compact Slide Switcher right beside Class Info Pill */}
            <div className="bg-white/95 backdrop-blur-md rounded-2xl h-10 px-1.5 flex items-center gap-0.5 shadow-[0_6px_20px_rgba(18,24,36,0.14)]">
              <button
                type="button"
                disabled={activeSlideIndex === 0}
                onClick={() => handleSwitchSlide(activeSlideIndex - 1)}
                className="w-7 h-7 rounded-xl flex items-center justify-center hover:bg-black/5 disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeftIcon size={15} />
              </button>
              <SlideManager slides={slides} active={activeSlideIndex} onSelect={handleSwitchSlide}
                onMove={handleMoveSlide} />
              <button
                type="button"
                disabled={activeSlideIndex >= slides.length - 1}
                onClick={() => handleSwitchSlide(activeSlideIndex + 1)}
                className="w-7 h-7 rounded-xl flex items-center justify-center hover:bg-black/5 disabled:opacity-30 cursor-pointer"
              >
                <ChevronRightIcon size={15} />
              </button>
              <div className="w-px h-4 bg-black/10 mx-0.5" />
              <button type="button" title="Duplikat halaman" aria-label="Duplikat halaman"
                onClick={handleDuplicateSlide} className="size-7 grid place-items-center rounded-xl hover:bg-black/5 cursor-pointer">
                <CopyIcon size={15} />
              </button>
              <button
                type="button"
                onClick={handleAddSlide}
                title="Tambah Halaman Baru"
                aria-label="Tambah Halaman Baru"
                className="w-7 h-7 rounded-xl bg-[var(--bb-primary)] text-white inline-flex items-center justify-center cursor-pointer"
              >
                <PlusIcon size={15} />
              </button>
            </div>
          </div>

          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`fixed top-2.5 right-2.5 z-30 flex flex-col items-center gap-1 bg-white/95 backdrop-blur-md rounded-2xl py-1.5 w-10 shadow-[0_6px_20px_rgba(18,24,36,0.14)] transition-all duration-200 ease-out ${
              hideChrome || hideForMobileInspector
                ? 'translate-x-20 opacity-0 pointer-events-none'
                : 'translate-x-0 opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={onToggleMic}
              aria-label={micMuted ? 'Nyalakan Mic' : 'Matikan Mic'}
              className="w-8 h-8 rounded-xl inline-flex items-center justify-center cursor-pointer"
            >
              {!micMuted && micAvailable ? (
                <MicIcon size={16} active className="text-[var(--bb-live)]" />
              ) : (
                <MicOffIcon size={16} className="text-[var(--bb-text-muted)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setChatOpen((v) => {
                  const next = !v;
                  if (next) {
                    setShowStudentsPanel(false);
                    setSettingsOpen(false);
                    setMobileMenuOpen(false);
                  }
                  return next;
                });
              }}
              aria-label="Chat Kelas"
              className={`relative w-8 h-8 rounded-xl inline-flex items-center justify-center cursor-pointer ${
                chatOpen ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]' : 'text-[#526075]'
              }`}
            >
              <MessageSquareIcon size={16} />
              {unreadChatCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FF2D2D]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen((v) => {
                  const next = !v;
                  if (next) {
                    setShowStudentsPanel(false);
                    setChatOpen(false);
                    setMobileMenuOpen(false);
                  }
                  return next;
                });
              }}
              aria-label="Pengaturan Kelas"
              className={`w-8 h-8 rounded-xl inline-flex items-center justify-center cursor-pointer ${
                settingsOpen ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]' : 'text-[#526075]'
              }`}
            >
              <SlidersIcon size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((v) => {
                  const next = !v;
                  if (next) {
                    setShowStudentsPanel(false);
                    setChatOpen(false);
                    setSettingsOpen(false);
                  }
                  return next;
                });
              }}
              aria-label="Menu Lainnya"
              className={`w-8 h-8 rounded-xl inline-flex items-center justify-center cursor-pointer ${
                mobileMenuOpen ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]' : 'text-[#121824]'
              }`}
            >
              {mobileMenuOpen ? <XIcon size={16} /> : <MenuIcon size={16} />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              className="fixed top-2.5 right-14 z-40 w-[224px] max-h-[calc(100dvh-20px)] bg-white rounded-2xl p-2 shadow-[0_14px_40px_rgba(18,24,36,0.20)] flex flex-col overflow-hidden"
            >
              <div
                className="overflow-y-auto overscroll-contain space-y-1 flex-1 min-h-0"
                style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
              >
              <button
                type="button"
                onClick={() => {
                  handleCopyInviteLink('link');
                  setMobileMenuOpen(false);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                <CopyIcon size={15} />
                <span>Salin Link Siswa</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToggleGrid();
                  setMobileMenuOpen(false);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                <GridIcon size={15} active={showGrid} />
                <span>{showGrid ? 'Sembunyikan Grid' : 'Tampilkan Grid'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToggleBoardTheme();
                  setMobileMenuOpen(false);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                {boardTheme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
                <span>{boardTheme === 'dark' ? 'Papan Putih' : 'Papan Gelap'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleToggleRecording();
                }}
                className={`w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold cursor-pointer ${
                  isRecording ? 'bg-[#FEF2F2] text-[#DC2626]' : 'text-[#121824] hover:bg-[#F3F5F8]'
                }`}
              >
                {isRecording ? (
                  <StopSquareIcon size={15} className="text-[#DC2626]" />
                ) : (
                  <RecordCircleIcon size={15} className="text-[#EF4444]" />
                )}
                <span>
                  {isRecording
                    ? `Stop Rekam (${formatDuration(recordingStartedAt, now)})`
                    : 'Rekam Kelas'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (!isPro) {
                    setProModalFeature('Quick Poll / Kuis Cepat');
                    return;
                  }
                  setPollOpen(true);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <BarChartIcon size={15} />
                  <span>Quick Poll</span>
                </span>
                {!isPro && <LockIcon size={12} className="text-[#0052FF]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleExportPng();
                  setMobileMenuOpen(false);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                <DownloadIcon size={15} />
                <span>Simpan Papan PNG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleExportPdf();
                  setMobileMenuOpen(false);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                <DownloadIcon size={15} />
                <span>Export Semua PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSaveTemplate();
                  setMobileMenuOpen(false);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                <DownloadIcon size={15} />
                <span>Simpan Materi (.kavio)</span>
              </button>
              <button
                type="button"
                onClick={openTemplatePicker}
                className="w-full h-9 px-3 rounded-xl flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[#0052FF] hover:bg-[#EEF4FF] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <UploadIcon size={15} />
                  <span>Import Template (.kavio)</span>
                </span>
                {!isPro && <LockIcon size={12} className="text-[#0052FF]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToggleMobileFullscreen();
                  setMobileMenuOpen(false);
                }}
                className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#121824] hover:bg-[#F3F5F8] cursor-pointer"
              >
                {isFullscreen ? <MinimizeIcon size={15} /> : <MaximizeIcon size={15} />}
                <span>{isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}</span>
              </button>
              </div>
              <div className="shrink-0 pt-1.5 mt-1 border-t border-black/5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openEndConfirm();
                  }}
                  className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-semibold text-[#EF4444] hover:bg-red-50 cursor-pointer"
                >
                  <LogOutIcon size={15} />
                  <span>Akhiri Kelas</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Main Board Stage */}
      <main
        className={`flex-1 min-h-0 relative flex items-center justify-center ${
          isMobile ? 'p-0' : 'p-3 sm:p-5'
        }`}
      >
        <BoardStage
          slide={currentSlide}
          boardTheme={boardTheme}
          showGrid={showGrid}
          readOnly={false}
          edgeToEdge={isMobile}
          rotated90={isPortraitMobile}
          tool={tool}
          activeRole={activeRole}
          customColor={customColor}
          selectedIds={selectedIds}
          onSelectIds={setSelectedIds}
          snapEnabled={snapEnabled}
          onCommitItems={handleCommitItems}
          onLiveItemsChange={handleLiveItemsChange}
          laserPoint={laserPoint}
          onLaserMove={handleLaserMove}
          onMagnifierChange={handleMagnifierChange}
          studentPointers={studentPointers}
          onTempEraserStart={handleTempEraserStart}
          onTempEraserEnd={handleTempEraserEnd}
          onEditingChange={setIsEditingItem}
          onRequestTool={setTool}
          textStyleDefaults={textStyle}
          shapeStyleDefaults={shapeStyle}
          blankStates={blankStates}
          selfPeerId={selfPeerId}
          onBlankFeedback={onBlankFeedback}
          hideErrorsForStudent={hideErrorsForStudent}
          onInteractingChange={setIsCanvasInteracting}
          externalDomMapRef={boardDomMapRef}
          onOutsideBoardDoubleTap={handleToggleZenLaserMode}
        />

        {/* Slide Switcher (Desktop Top Left Floating; on mobile it sits beside Class Info Pill) */}
        {!isMobile && (
        <div
          className={`absolute top-5 left-5 bb-elevated rounded-2xl px-2 py-1.5 flex items-center gap-1 z-10 transition-all duration-200 ease-out ${
            hideChrome ? '-translate-y-20 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
          }`}
        >
          <button
            type="button"
            disabled={activeSlideIndex === 0}
            onClick={() => handleSwitchSlide(activeSlideIndex - 1)}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-black/5 disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeftIcon size={16} />
          </button>
          <SlideManager slides={slides} active={activeSlideIndex} onSelect={handleSwitchSlide}
            onMove={handleMoveSlide} />
          <button
            type="button"
            disabled={activeSlideIndex >= slides.length - 1}
            onClick={() => handleSwitchSlide(activeSlideIndex + 1)}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-black/5 disabled:opacity-30 cursor-pointer"
          >
            <ChevronRightIcon size={16} />
          </button>
          <div className="w-px h-5 bg-[var(--bb-border-strong)] mx-0.5" />
          <button type="button" title="Duplikat halaman" aria-label="Duplikat halaman"
            onClick={handleDuplicateSlide} className="size-8 grid place-items-center rounded-xl hover:bg-black/5 cursor-pointer">
            <CopyIcon size={16} />
          </button>
          <button
            type="button"
            onClick={handleAddSlide}
            title="Tambah Halaman Baru"
            aria-label="Tambah Halaman Baru"
            className="w-8 h-8 rounded-xl bg-[var(--bb-primary)] text-white inline-flex items-center justify-center cursor-pointer"
          >
            <PlusIcon size={16} />
          </button>
        </div>
        )}

        {/* Unified Figma-Style Properties Inspector (Contextual + Slide-Out Hide + Flip + Collapse) */}
        {showShapeInspector ? (
          <div
            className={`absolute z-20 transition-all duration-200 ease-out ${
              inspectorSide === 'right' ? 'top-5 right-5' : 'top-[72px] left-5'
            } ${
              hideChrome
                ? inspectorSide === 'right'
                  ? 'translate-x-[120%] opacity-0 pointer-events-none'
                  : '-translate-x-[120%] opacity-0 pointer-events-none'
                : 'translate-x-0 opacity-100'
            }`}
          >
            {inspectorCollapsed ? (
              <button
                type="button"
                onClick={() => setInspectorCollapsed(false)}
                title="Buka Panel Properties (Ctrl+\)"
                className="w-10 h-10 rounded-xl bg-white shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
              >
                <SlidersIcon size={17} />
              </button>
            ) : (
              <ShapePropertiesPanel
                mode={inspectorMode}
                activeType={inspectorType}
                selectedCount={selectedItems.length}
                values={activeShapeValues}
                hasSelection={selectedItems.length > 0}
                side={inspectorSide}
                onToggleSide={() =>
                  setInspectorSide((s) => (s === 'right' ? 'left' : 'right'))
                }
                onCollapse={() => setInspectorCollapsed(true)}
                onChange={applyShapeStyle}
                onTextChange={applyTextStyle}
                onReorderLayer={reorderSelectedLayers}
                onAlign={(mode) =>
                  handleCommitItems(
                    alignItems(currentSlide.items, selectedIds, mode, boardDomMapRef.current)
                  )
                }
                onDistribute={(axis) =>
                  handleCommitItems(
                    distributeItems(currentSlide.items, selectedIds, axis, boardDomMapRef.current)
                  )
                }
              />
            )}
          </div>
        ) : (
          <div className="hidden xl:flex absolute top-5 right-5 bb-elevated rounded-xl px-3 py-1.5 text-[11px] text-[var(--bb-text-secondary)] items-center gap-2 z-10">
            <span>Double-klik papan = Ketik</span>
            <span>•</span>
            <span>Tahan Spasi = Laser</span>
            <span>•</span>
            <span>Ctrl+V = Tempel Gambar</span>
          </div>
        )}
      </main>

      {/* Bottom Floating Teaching Dock + Floating Contextual Typography Toolbar */}
      <footer
        className={`flex justify-center shrink-0 z-20 transition-all duration-200 ease-out ${
          isMobile
            ? 'fixed bottom-2.5 left-0 right-0 px-2.5 pointer-events-none'
            : 'relative px-3 pb-3 pt-1'
        } ${
          hideChrome || hideForMobileInspector
            ? 'translate-y-28 opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {(tool === 'text' || selectedItem?.type === 'text') && (
          <div
            onMouseDown={(e) => e.preventDefault()}
            className="pointer-events-auto absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 z-30 bg-white shadow-[0_8px_28px_rgba(18,24,36,0.12)] rounded-2xl px-2.5 py-1.5 flex flex-nowrap items-center gap-1.5 max-w-[calc(100vw-20px)] overflow-x-auto no-scrollbar"
          >
            {/* H1 / H2 / H3 / P Presets */}
            <div className="flex items-center gap-1">
              {TEXT_PRESETS.map((p) => {
                const isActive = activeTextStyle.preset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      applyTextStyle({
                        preset: p.id,
                        fontSize: p.fontSize,
                        fontWeight: p.fontWeight,
                      })
                    }
                    className={`h-8 px-2.5 rounded-lg text-[12px] font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-[var(--bb-primary)] text-white'
                        : 'text-[var(--bb-text-secondary)] hover:bg-black/5'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="w-px h-5 bg-[var(--bb-border)]" />

            {/* Sans / Serif / Mono */}
            <div className="flex items-center gap-1">
              {FONT_FAMILIES.map((f) => {
                const isActive = activeTextStyle.fontFamily === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => applyTextStyle({ fontFamily: f.id })}
                    style={{ fontFamily: f.css }}
                    className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
                      isActive
                        ? 'bg-[var(--bb-bg-well)] text-[var(--bb-text-primary)]'
                        : 'text-[var(--bb-text-secondary)] hover:bg-black/5'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="w-px h-5 bg-[var(--bb-border)]" />

            {/* Font Weight */}
            <div className="flex items-center gap-1">
              {FONT_WEIGHTS.map((w) => {
                const isActive = activeTextStyle.fontWeight === w.value;
                return (
                  <button
                    key={w.value}
                    type="button"
                    title={w.title}
                    onClick={() => applyTextStyle({ fontWeight: w.value, preset: '' })}
                    style={{ fontWeight: w.value }}
                    className={`h-8 px-2 rounded-lg text-[12px] transition cursor-pointer ${
                      isActive
                        ? 'bg-[var(--bb-bg-well)] text-[var(--bb-text-primary)]'
                        : 'text-[var(--bb-text-secondary)] hover:bg-black/5'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>

            <div className="w-px h-5 bg-[var(--bb-border)]" />

            {/* Size Stepper */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  applyTextStyle({
                    fontSize: Math.max(16, (activeTextStyle.fontSize || 36) - 4),
                    preset: '',
                  })
                }
                title="Perkecil Teks"
                className="w-7 h-8 rounded-lg flex items-center justify-center text-[14px] font-bold text-[var(--bb-text-secondary)] hover:bg-black/5 cursor-pointer"
              >
                -
              </button>
              <span className="font-mono text-[12px] font-semibold text-[var(--bb-text-primary)] w-8 text-center tabular-nums">
                {activeTextStyle.fontSize}
              </span>
              <button
                type="button"
                onClick={() =>
                  applyTextStyle({
                    fontSize: Math.min(144, (activeTextStyle.fontSize || 36) + 4),
                    preset: '',
                  })
                }
                title="Perbesar Teks"
                className="w-7 h-8 rounded-lg flex items-center justify-center text-[14px] font-bold text-[var(--bb-text-secondary)] hover:bg-black/5 cursor-pointer"
              >
                +
              </button>
            </div>

            <div className="w-px h-5 bg-[var(--bb-border)]" />

            {/* Figma Layout Mode: Auto Width | Auto Height | Fixed Size */}
            <div className="flex items-center gap-0.5 bg-[var(--bb-bg-well)] p-0.5 rounded-xl">
              {[
                { id: 'auto-width', title: 'Auto Width', Icon: TextAutoWidthIcon },
                { id: 'auto-height', title: 'Auto Height', Icon: TextAutoHeightIcon },
                { id: 'fixed', title: 'Fixed Size', Icon: TextFixedSizeIcon },
              ].map(({ id, title, Icon }) => {
                const isActive = activeTextStyle.resizeMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={title}
                    aria-label={title}
                    onClick={() => applyTextStyle({ resizeMode: id })}
                    className={`w-8 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
                      isActive
                        ? 'bg-white text-[var(--bb-text-primary)] shadow-sm'
                        : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)]'
                    }`}
                  >
                    <Icon size={15} />
                  </button>
                );
              })}
            </div>

            <div className="w-px h-5 bg-[var(--bb-border)]" />

            {/* Text Alignment: Left | Center | Right | Justify */}
            <div className="flex items-center gap-0.5 bg-[var(--bb-bg-well)] p-0.5 rounded-xl">
              {[
                { id: 'left', title: 'Rata Kiri', Icon: TextAlignLeftIcon },
                { id: 'center', title: 'Rata Tengah', Icon: TextAlignCenterIcon },
                { id: 'right', title: 'Rata Kanan', Icon: TextAlignRightIcon },
                { id: 'justify', title: 'Rata Kiri Kanan', Icon: TextAlignJustifyIcon },
              ].map(({ id, title, Icon }) => {
                const isActive = (activeTextStyle.textAlign || 'left') === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={title}
                    aria-label={title}
                    onClick={() => applyTextStyle({ textAlign: id })}
                    className={`w-8 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
                      isActive
                        ? 'bg-white text-[var(--bb-text-primary)] shadow-sm'
                        : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)]'
                    }`}
                  >
                    <Icon size={15} />
                  </button>
                );
              })}
            </div>

            {selectedItem?.type === 'text' && (
              <>
                <div className="w-px h-5 bg-[var(--bb-border)] shrink-0" />
                <button
                  type="button"
                  title="Bedah Fungsi Kata (Shift+U)"
                  onClick={handleToggleGrammarRolesOnSelected}
                  className={`h-7 px-2 rounded-lg text-[11.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedItem.showGrammarRoles
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                  }`}
                >
                  U
                </button>
              </>
            )}
          </div>
        )}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`pointer-events-auto bg-white shadow-[0_8px_28px_rgba(18,24,36,0.12)] rounded-2xl flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar ${
            isMobile ? 'flex-nowrap p-1.5' : 'flex-wrap justify-center p-2 gap-1.5'
          }`}
        >
          {/* Tools */}
          {TOOLS.map(({ id, label, key, Icon }) => {
            const active = tool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setShapeMenuOpen(false);
                  setTool(id);
                }}
                title={`${label} (${key})`}
                className={`h-10 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-[12px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--bb-primary)] text-white shadow-sm'
                    : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
                }`}
              >
                <Icon size={16} active={active} />
                <span className="hidden lg:inline">{label}</span>
                <kbd className="hidden lg:inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-[5px] bg-[#334155] text-white font-sans font-bold text-[10px] leading-none">
                  {key}
                </kbd>
              </button>
            );
          })}

          {/* Figma-style Shape Group (Rectangle / Ellipse / Line / Arrow / Polygon / Star) */}
          {(() => {
            const activeShapeObj =
              SHAPE_TOOLS.find((s) => s.id === (SHAPE_TOOLS.some((x) => x.id === tool) ? tool : lastShapeTool)) ||
              SHAPE_TOOLS[0];
            const isShapeActive = SHAPE_TOOLS.some((s) => s.id === tool);
            const ActiveShapeIcon = activeShapeObj.Icon;
            return (
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setShapeMenuOpen(false);
                    setTool(activeShapeObj.id);
                  }}
                  title={`${activeShapeObj.label}${activeShapeObj.key ? ` (${activeShapeObj.key})` : ''}`}
                  className={`h-10 pl-2.5 pr-1.5 rounded-l-xl inline-flex items-center gap-1.5 text-[12px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    isShapeActive
                      ? 'bg-[var(--bb-primary)] text-white shadow-sm'
                      : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
                  }`}
                >
                  <ActiveShapeIcon size={16} active={isShapeActive} />
                  <span className="hidden lg:inline">{activeShapeObj.label}</span>
                  {activeShapeObj.key && (
                    <kbd className="hidden lg:inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-[5px] bg-[#334155] text-white font-sans font-bold text-[10px] leading-none">
                      {activeShapeObj.key}
                    </kbd>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShapeMenuOpen((v) => !v)}
                  title="Pilih Shape Lain"
                  aria-label="Pilih Shape Lain"
                  className={`h-10 px-1.5 rounded-r-xl inline-flex items-center justify-center transition cursor-pointer ${
                    isShapeActive
                      ? 'bg-[var(--bb-primary)] text-white'
                      : 'text-[var(--bb-text-secondary)] hover:text-[var(--bb-text-primary)] hover:bg-black/5'
                  }`}
                >
                  <ChevronDownIcon size={13} />
                </button>

                {shapeMenuOpen && (
                  <div className="fixed bottom-[72px] left-1/2 -translate-x-1/2 z-40 bg-[#121824] text-white rounded-2xl p-1.5 shadow-2xl min-w-[210px] space-y-0.5">
                    {SHAPE_TOOLS.map((s) => {
                      const SIcon = s.Icon;
                      const selected = tool === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setLastShapeTool(s.id);
                            setTool(s.id);
                            setShapeMenuOpen(false);
                          }}
                          className={`w-full h-9 px-3 rounded-xl flex items-center justify-between gap-3 text-[12.5px] font-semibold transition cursor-pointer ${
                            selected ? 'bg-[#0052FF] text-white' : 'hover:bg-white/10 text-slate-200'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <SIcon size={15} active={selected} />
                            <span>{s.label}</span>
                          </span>
                          {s.key && (
                            <span className="text-[11px] font-mono opacity-75">{s.key}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="w-px h-6 bg-[var(--bb-border)] mx-1" />

          {/* Color Circles Only + Custom Color Wheel Picker */}
          <div className="flex items-center gap-1 px-1">
            {GRAMMAR_ROLES.map((r) => {
              const theme = getRoleTheme(r.id, boardTheme);
              const isSelected = !customColor && activeRole === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setColorWheelOpen(false);
                    handleRoleColorClick(r.id);
                  }}
                  title={`Warna ${r.key}`}
                  aria-label={`Warna ${r.key}`}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${
                    isSelected ? 'ring-2 ring-[#0052FF] ring-offset-1' : 'hover:scale-110'
                  }`}
                >
                  <span
                    style={{ backgroundColor: theme.color }}
                    className="w-5 h-5 rounded-full block"
                  />
                </button>
              );
            })}

            {/* Custom Color Wheel Button */}
            <button
              type="button"
              onClick={() => {
                setShapeMenuOpen(false);
                setColorWheelOpen((v) => !v);
              }}
              title="Pilih Warna Kustom"
              aria-label="Pilih Warna Kustom"
              className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${
                customColor || colorWheelOpen
                  ? 'ring-2 ring-[#0052FF] ring-offset-1'
                  : 'hover:scale-110'
              }`}
            >
              <span
                style={{
                  background: customColor
                    ? customColor
                    : 'conic-gradient(from 0deg, #EF4444, #F59E0B, #22C55E, #06B6D4, #3B82F6, #A855F7, #EF4444)',
                }}
                className="w-5 h-5 rounded-full block shadow-inner"
              />
            </button>
          </div>

          <div className="w-px h-6 bg-[var(--bb-border-strong)] mx-1" />

          {/* Snap / Undo / Redo / Clear */}
          <button
            type="button"
            onClick={() => setSnapEnabled((v) => !v)}
            title={snapEnabled ? 'Snapping Aktif (Magnet)' : 'Snapping Mati'}
            aria-label={snapEnabled ? 'Snapping Aktif' : 'Snapping Mati'}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
              snapEnabled
                ? 'bg-[var(--bb-primary-soft)] text-[var(--bb-primary)]'
                : 'text-[var(--bb-text-secondary)] hover:bg-black/5'
            }`}
          >
            <MagnetIcon size={16} active={snapEnabled} />
          </button>
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bb-text-secondary)] hover:bg-black/5 disabled:opacity-30 cursor-pointer"
          >
            <UndoIcon size={16} />
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bb-text-secondary)] hover:bg-black/5 disabled:opacity-30 cursor-pointer"
          >
            <RedoIcon size={16} />
          </button>
          <button
            type="button"
            disabled={currentSlide.items.length === 0}
            onClick={handleClearSlide}
            title="Bersihkan Halaman Ini"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bb-danger)] hover:bg-red-500/10 disabled:opacity-30 cursor-pointer"
          >
            <TrashIcon size={16} />
          </button>
        </div>
        {/* Floating Custom Color Wheel Popover */}
        {colorWheelOpen && (
          <div className="pointer-events-auto absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-40">
            <ColorWheelPopover
              value={customColor || getRoleTheme(activeRole, boardTheme).color}
              onChange={handleCustomColorSelect}
              onClose={() => setColorWheelOpen(false)}
            />
          </div>
        )}
      </footer>

      {/* Student Join / Leave / Hand-Raise Toast Notifications (clean, no outline stroke) */}
      {notifications.length > 0 && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2 pointer-events-none">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="bg-white shadow-[0_8px_28px_rgba(18,24,36,0.12)] rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-[12.5px] font-medium text-[var(--bb-text-primary)]"
            >
              {n.kind === 'hand' ? (
                <HandIcon size={16} active className="text-[var(--bb-warning)] shrink-0" />
              ) : (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    n.kind === 'join' ? 'bg-[var(--bb-live)]' : 'bg-[var(--bb-text-muted)]'
                  }`}
                />
              )}
              <span>{n.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* Live Join Approval Requests (Waiting Room) */}
      {pendingRequests.length > 0 && (
        <div className="fixed bottom-20 right-4 z-40 w-[300px] space-y-2">
          {pendingRequests.map((req) => (
            <div
              key={req.peerId}
              className="bg-white rounded-2xl p-3.5 shadow-[0_14px_36px_rgba(18,24,36,0.18)] space-y-2.5"
            >
              <div>
                <p className="text-[11px] font-semibold text-[#0052FF]">Permintaan Masuk Kelas</p>
                <p className="text-[13.5px] font-bold text-[#121824] truncate mt-0.5">{req.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onRejectJoin?.(req.peerId)}
                  className="h-8 rounded-xl bg-[#F3F5F8] text-[12px] font-semibold text-[#526075] hover:text-[#121824] cursor-pointer transition"
                >
                  Tolak
                </button>
                <button
                  type="button"
                  onClick={() => onApproveJoin?.(req.peerId)}
                  className="h-8 rounded-xl bg-[#0052FF] text-[12px] font-semibold text-white hover:bg-[#0044D6] cursor-pointer transition"
                >
                  Terima
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Hidden Board Template File Input */}
      <input
        ref={templateInputRef}
        type="file"
        accept=".json,.kavio,application/json"
        onChange={handleImportTemplateFile}
        className="hidden"
      />

      {/* Floating Quick Poll Panel */}
      {pollOpen && (
        <TeacherPollPanel
          activePoll={activePoll}
          totalStudents={studentPeers.length}
          onStartPoll={onStartPoll}
          onClosePoll={onClosePoll}
          onClearPoll={onClearPoll}
          onDismiss={() => setPollOpen(false)}
          className="fixed top-16 right-4 z-40"
        />
      )}

      {/* Floating Live Room Settings Panel */}
      {settingsOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-16 right-4 z-40 w-[356px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-92px)] bg-white rounded-3xl shadow-[0_16px_48px_rgba(18,24,36,0.18)] flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3.5 flex items-center justify-between bg-[#F7F9FC]">
            <span className="text-[13.5px] font-bold text-[#121824]">Pengaturan Kelas</span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              aria-label="Tutup Pengaturan"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#526075] hover:bg-black/5 cursor-pointer transition"
            >
              <XIcon size={15} />
            </button>
          </div>
          <div className="p-4 overflow-y-auto flex-1">
            <RoomSettingsForm
              settings={roomSettings}
              allStudentsMuted={allStudentsMuted}
              showLockOption
              userPlan={hostPlan}
              onRequirePro={(feat) => setProModalFeature(feat)}
              onChangeSettings={(next) => onUpdateRoomSettings?.(next)}
              onChangeAllStudentsMuted={(muted) => onUpdateRoomSettings?.(roomSettings, muted)}
            />
          </div>
        </div>
      )}

      {/* Floating Chat Panel */}
      {chatToast && (
        <div className="pointer-events-none fixed bottom-4 left-3 z-50 inline-flex max-w-[min(82vw,360px)] items-start gap-1.5 rounded-2xl bg-white/95 px-2.5 py-1.5 text-[11px] text-[#121824] shadow-[0_6px_20px_rgba(18,24,36,0.14)]">
          <MessageSquareIcon size={13} className="mt-0.5 shrink-0 text-[#0052FF]" />
          <span className="min-w-0"><strong>{chatToast.name}:</strong> <span className="[overflow-wrap:anywhere]">{chatToast.text}</span></span>
        </div>
      )}
      {chatOpen && (
        <ChatPanel
          messages={chatMessages}
          selfPeerId={selfPeerId}
          isTeacher={true}
          onSendMessage={onSendChat}
          onPinToBoard={handlePinChatToBoard}
          onClose={() => setChatOpen(false)}
          className="fixed top-16 right-4 z-40"
        />
      )}

      {/* Floating Student Management Panel */}
      {showStudentsPanel && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-16 right-4 z-30 w-[300px] bg-white border border-[var(--bb-border)] rounded-2xl p-3.5 shadow-xl space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--bb-border)]">
            <p className="text-[13.5px] font-bold text-[var(--bb-text-primary)]">
              Siswa ({studentPeers.length})
            </p>
            <button
              type="button"
              onClick={() => setShowStudentsPanel(false)}
              aria-label="Tutup Daftar Siswa"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bb-text-secondary)] hover:bg-black/5 cursor-pointer"
            >
              <XIcon size={16} />
            </button>
          </div>

          <button
            type="button"
            disabled={studentPeers.length === 0}
            onClick={onToggleMuteAllStudents}
            className={`w-full h-9 px-3 rounded-xl inline-flex items-center justify-center gap-2 text-[12px] font-semibold transition cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
              allStudentsMuted
                ? 'bg-[var(--bb-primary)] text-white'
                : 'bb-btn-secondary'
            }`}
          >
            {allStudentsMuted ? <MicIcon size={15} active /> : <MicOffIcon size={15} />}
            <span>{allStudentsMuted ? 'Unmute Semua Siswa' : 'Mute Semua Siswa'}</span>
          </button>

          {studentPeers.length === 0 ? (
            <p className="text-[12px] text-[var(--bb-text-muted)] text-center py-4">
              Belum ada siswa di kelas.
            </p>
          ) : (
            <div className="max-h-[260px] overflow-y-auto no-scrollbar space-y-1.5">
              {studentPeers.map((student) => (
                <div
                  key={student.peerId}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[var(--bb-bg-app)] border border-[var(--bb-border)]"
                >
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-[var(--bb-text-primary)] truncate">
                      {student.name}
                    </p>
                    {student.handRaised && (
                      <p className="text-[10.5px] font-medium text-[var(--bb-warning)] inline-flex items-center gap-1 mt-0.5">
                        <HandIcon size={12} active />
                        <span>Angkat Tangan</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMuteStudent?.(student.peerId, !student.micMuted)}
                      title={student.micMuted ? 'Izinkan Mic Siswa' : 'Mute Mic Siswa'}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                        student.micMuted
                          ? 'bg-red-500/10 text-[var(--bb-danger)] hover:bg-red-500/20'
                          : 'bg-[var(--bb-live-soft)] text-[var(--bb-live)] hover:opacity-85'
                      }`}
                    >
                      {student.micMuted ? <MicOffIcon size={15} /> : <MicIcon size={15} active />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onKickStudent?.(student.peerId)}
                      title="Keluarkan Siswa"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--bb-danger)] hover:bg-red-500/15 transition cursor-pointer"
                    >
                      <LogOutIcon size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pro Feature Notice Modal */}
      <ProUpgradeModal
        featureName={proModalFeature}
        onClose={() => setProModalFeature('')}
      />

      {/* Confirm End Class Modal */}
      {showEndConfirm && (
        <div
          onClick={() => setShowEndConfirm(false)}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-[380px] max-h-full overflow-y-auto p-6 space-y-5 shadow-[0_20px_60px_rgba(18,24,36,0.22)]"
          >
            <div className="space-y-1.5">
              <h2 className="text-[17px] font-bold text-[#121824]">
                Keluar atau Akhiri Kelas?
              </h2>
              <p className="text-[13px] text-[#64748B] leading-relaxed">
                Kamu bisa <strong className="text-[#121824]">keluar sementara</strong> agar guru lain dapat melanjutkan kelas{' '}
                <span className="font-mono font-bold text-[#121824]">{roomCode}</span> (otomatis berakhir jika tanpa guru selama 5 menit), atau langsung mengakhiri kelas untuk semua siswa.
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  setShowEndConfirm(false);
                  if (recorderRef.current?.recording) {
                    await recorderRef.current.stop();
                    onRecordingStateChange?.(false);
                  }
                  onLeaveSession?.();
                }}
                className="w-full h-10 px-4 rounded-xl bg-[#EEF4FF] text-[#0052FF] text-[13px] font-semibold cursor-pointer hover:bg-[#DCE8FF] transition"
              >
                Keluar Tanpa Menutup Kelas
              </button>
              {isAdmin && (
                <label className="flex items-center gap-2.5 py-2 text-left text-[13px] font-semibold text-[#121824] cursor-pointer">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={showPromo}
                    onChange={(event) => setShowPromo(event.target.checked)}
                  />
                  <span className="size-[18px] shrink-0 grid place-items-center rounded-[5px] border border-[#CBD5E1] text-transparent peer-checked:bg-[#0052FF] peer-checked:border-[#0052FF] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-[#0052FF]">
                    <CheckIcon size={14} />
                  </span>
                  Tampilkan promosi setelah kelas berakhir
                </label>
              )}
              <button
                type="button"
                onClick={async () => {
                  setShowEndConfirm(false);
                  if (recorderRef.current?.recording) {
                    await recorderRef.current.stop();
                    onRecordingStateChange?.(false);
                  }
                  onEndSession?.({ showPromo: isAdmin && showPromo });
                }}
                className="w-full h-10 px-4 rounded-xl bg-[#EF4444] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#DC2626] transition"
              >
                Akhiri Kelas untuk Semua
              </button>
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="w-full h-10 px-4 rounded-xl bg-[#F3F5F8] text-[#526075] text-[13px] font-semibold cursor-pointer hover:text-[#121824] transition"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
