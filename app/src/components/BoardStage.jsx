import { useRef, useState, useEffect, useCallback } from 'react';
import {
  TrashIcon,
  PencilIcon,
  PaintBucketIcon,
  CopyIcon,
  SparklesIcon,
  AlignLeftIcon,
  AlignCenterHIcon,
  AlignRightIcon,
  AlignTopIcon,
  AlignCenterVIcon,
  AlignBottomIcon,
  DistributeHIcon,
  DistributeVIcon,
  GroupIcon,
  UngroupIcon,
} from './icons';
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  getRoleTheme,
  pointsToSmoothSvgPath,
  makeItemId,
} from '../lib/boardModel';
import {
  TEXT_COLORS,
  resolveFontCss,
  plainTextToHtml,
  sanitizeRichHtml,
  hydrateRichHtmlWithBlanks,
  findBlankContextInItems,
  applyGrammarErrorsToHtml,
  removeErrorMarkerFromHtml,
  handleRichTextKeyDown,
  handleRichTextInput,
} from '../lib/richTextEditor';
import { analyzeBlankContext, evaluateBlankAnswer, analyzeSentenceRoles } from '../lib/grammarEngine';
import MagnifierLens from './MagnifierLens';
import {
  getItemBounds,
  getCombinedBounds,
  rectsIntersect,
  hitTestItem,
  translateItem,
  scaleItemInBounds,
  computeSmartSnap,
  getTrianglePoints,
  getStarPoints,
  getArrowHeadPath,
  findNearestAnchor,
  reconcileConnectedLines,
  getConnectorCurve,
  alignItems,
  distributeItems,
} from '../lib/boardGeometry';

const LASER_TRAIL_LIFETIME_MS = 260;
const LASER_TRAIL_MAX_POINTS = 22;

export default function BoardStage({
  slide,
  boardTheme = 'dark',
  showGrid = true,
  readOnly = false,
  tool = 'select',
  activeRole = 'subject',
  customColor = '',
  selectedIds = [],
  onSelectIds,
  snapEnabled = true,
  onCommitItems,
  onLiveItemsChange,
  laserPoint = null,
  onLaserMove,
  magnifierState = null,
  onMagnifierChange,
  zoomMode = 'fit',
  edgeToEdge = false,
  rotated90 = false,
  studentPointMode = false,
  onStudentPoint,
  studentPointers = [],
  onTempEraserStart,
  onTempEraserEnd,
  onEditingChange,
  onRequestTool,
  textStyleDefaults = { fontFamily: 'sans', fontWeight: 600, fontSize: 36 },
  shapeStyleDefaults = {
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
    arrowSize: 22,
  },
  blankStates = {},
  selfPeerId = null,
  onStudentTapBlank,
  onStudentTapNonError,
  onBlankFeedback,
  hideErrorsForStudent = false,
  onInteractingChange,
  externalDomMapRef,
  onOutsideBoardDoubleTap,
}) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const richEditorRef = useRef(null);
  const blockInputRef = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [userZoom, setUserZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draftStroke, setDraftStroke] = useState(null);
  const [draftShape, setDraftShape] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [showRecolorPalette, setShowRecolorPalette] = useState(false);
  const [selectionToolbar, setSelectionToolbar] = useState(null);
  const [marquee, setMarquee] = useState(null);
  const [smartGuides, setSmartGuides] = useState([]);
  const [laserTrail, setLaserTrail] = useState([]);
  const [activeTeacherBlank, setActiveTeacherBlank] = useState(null);
  const [hoverAnchor, setHoverAnchor] = useState(null);
  const [magnifierActive, setMagnifierActive] = useState(false);
  const [magnifierZoom, setMagnifierZoom] = useState(2.2);
  const [cursorBoardPt, setCursorBoardPt] = useState(null);
  const magnifierActiveRef = useRef(false);
  magnifierActiveRef.current = magnifierActive;
  const cursorBoardPtRef = useRef({ x: BOARD_WIDTH / 2, y: BOARD_HEIGHT / 2 });

  const dragRef = useRef(null); // { mode: 'draw' | 'shape' | 'move' | 'marquee' | 'resize-text' | 'laser' | 'erase', ... }
  const userZoomRef = useRef(1);
  userZoomRef.current = userZoom;
  const panRef = useRef({ x: 0, y: 0 });
  panRef.current = pan;
  const touchGestureRef = useRef(null);
  const itemNodesRef = useRef(new Map());
  if (externalDomMapRef) externalDomMapRef.current = itemNodesRef.current;
  const interactingRef = useRef(false);
  const editingIdRef = useRef(null);
  const editingTextRef = useRef('');
  const editingHtmlRef = useRef('');
  editingIdRef.current = editingId;
  editingTextRef.current = editingText;
  const items = slide?.items || [];
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (!width || !height) return;
      const fitScale = Math.min(width / BOARD_WIDTH, height / BOARD_HEIGHT);
      setScale(zoomMode === 'fill' ? Math.max(fitScale, width / BOARD_WIDTH) : fitScale);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [zoomMode]);

  // Maintain smooth time-decaying trail for laser pointer
  useEffect(() => {
    if (!laserPoint) return;
    const now = Date.now();
    setLaserTrail((prev) => {
      const fresh = prev.filter((p) => now - p.ts < LASER_TRAIL_LIFETIME_MS);
      const last = fresh[fresh.length - 1];
      if (last && Math.hypot(last.x - laserPoint.x, last.y - laserPoint.y) < 1.5) {
        return fresh;
      }
      return [...fresh.slice(-LASER_TRAIL_MAX_POINTS), { x: laserPoint.x, y: laserPoint.y, ts: now }];
    });
  }, [laserPoint]);

  useEffect(() => {
    if (laserTrail.length === 0) return;
    let rafId = 0;
    const tick = () => {
      const now = Date.now();
      setLaserTrail((prev) => {
        const next = prev.filter((p) => now - p.ts < LASER_TRAIL_LIFETIME_MS);
        return next.length === prev.length ? prev : next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [laserTrail.length > 0]);

  // Reset recolor popover when selection changes
  useEffect(() => {
    setShowRecolorPalette(false);
  }, [selectedIds, editingId]);

  // Magnifier: Hold Z to zoom around cursor, mouse wheel to adjust zoom level
  useEffect(() => {
    if (readOnly) return;
    const isEditable = (target) => {
      const tag = target?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable;
    };
    const onKeyDown = (e) => {
      if (editingIdRef.current || isEditable(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (e.key.toLowerCase() === 'z' && !e.repeat) {
        e.preventDefault();
        setCursorBoardPt(cursorBoardPtRef.current);
        setMagnifierActive(true);
      }
    };
    const onKeyUp = (e) => {
      if (e.key.toLowerCase() === 'z') {
        setMagnifierActive(false);
      }
    };
    const onBlur = () => setMagnifierActive(false);
    const onWheel = (e) => {
      if (!magnifierActiveRef.current) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      setMagnifierZoom((z) => Math.round(Math.min(5, Math.max(1.5, z + delta)) * 100) / 100);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('wheel', onWheel);
    };
  }, [readOnly]);

  // Broadcast teacher's magnifier state live to students
  useEffect(() => {
    if (readOnly || !onMagnifierChange) return;
    if (magnifierActive && cursorBoardPt) {
      onMagnifierChange({
        x: Math.round(cursorBoardPt.x),
        y: Math.round(cursorBoardPt.y),
        zoom: magnifierZoom,
      });
    } else {
      onMagnifierChange(null);
    }
  }, [readOnly, magnifierActive, cursorBoardPt, magnifierZoom, onMagnifierChange]);

  // Track highlighted text selection inside active richEditor to position floating recolor bar
  useEffect(() => {
    if (!editingId) {
      setSelectionToolbar(null);
      return;
    }
    const updateSelectionBar = () => {
      const editor = richEditorRef.current;
      const sel = window.getSelection();
      if (
        !editor ||
        !sel ||
        sel.rangeCount === 0 ||
        sel.isCollapsed ||
        !sel.toString().trim() ||
        !editor.contains(sel.anchorNode)
      ) {
        setSelectionToolbar(null);
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) {
        setSelectionToolbar(null);
        return;
      }
      const x = Math.max(120, Math.min(window.innerWidth - 120, rect.left + rect.width / 2));
      const useTop = rect.top > 110;
      setSelectionToolbar({
        x,
        y: useTop ? rect.top - 10 : rect.bottom + 10,
        placement: useTop ? 'top' : 'bottom',
      });
    };
    document.addEventListener('selectionchange', updateSelectionBar);
    return () => {
      document.removeEventListener('selectionchange', updateSelectionBar);
      setSelectionToolbar(null);
    };
  }, [editingId]);

  // Notify parent when inline editing starts/ends & reliably focus + populate rich editor
  useEffect(() => {
    onEditingChange?.(Boolean(editingId));
    if (!editingId) return;
    const raf = requestAnimationFrame(() => {
      if (richEditorRef.current) {
        const target = itemsRef.current.find((it) => it.id === editingId);
        const initialHtml = target?.html
          ? sanitizeRichHtml(target.html)
          : plainTextToHtml(target?.text || '');
        richEditorRef.current.innerHTML = initialHtml;
        editingHtmlRef.current = initialHtml;
        richEditorRef.current.focus();
        const sel = window.getSelection();
        if (sel) {
          const range = document.createRange();
          range.selectNodeContents(richEditorRef.current);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        }
        return;
      }
      if (blockInputRef.current) {
        blockInputRef.current.focus();
        const len = blockInputRef.current.value.length;
        try {
          blockInputRef.current.setSelectionRange(len, len);
        } catch {
          // ignore
        }
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [editingId, onEditingChange]);

  const toLogicalCoords = useCallback(
    (clientX, clientY) => {
      const effectiveScale = scale * userZoomRef.current;
      const stageEl = stageRef.current;
      if (stageEl) {
        const rect = stageEl.getBoundingClientRect();
        if (rotated90) {
          return {
            x: Math.max(0, Math.min(BOARD_WIDTH, (clientY - rect.top) / effectiveScale)),
            y: Math.max(0, Math.min(BOARD_HEIGHT, (rect.right - clientX) / effectiveScale)),
          };
        }
        return {
          x: Math.max(0, Math.min(BOARD_WIDTH, (clientX - rect.left) / effectiveScale)),
          y: Math.max(0, Math.min(BOARD_HEIGHT, (clientY - rect.top) / effectiveScale)),
        };
      }
      const el = containerRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const stageW = BOARD_WIDTH * effectiveScale;
      const stageH = BOARD_HEIGHT * effectiveScale;
      const offsetX = rect.left + (rect.width - stageW) / 2;
      const offsetY = rect.top + (rect.height - stageH) / 2;
      return {
        x: Math.max(0, Math.min(BOARD_WIDTH, (clientX - offsetX) / effectiveScale)),
        y: Math.max(0, Math.min(BOARD_HEIGHT, (clientY - offsetY) / effectiveScale)),
      };
    },
    [scale, rotated90, readOnly]
  );

  const getLocalTouchPoint = useCallback(
    (touch) => {
      const el = containerRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const dxScreen = touch.clientX - (rect.left + rect.width / 2);
      const dyScreen = touch.clientY - (rect.top + rect.height / 2);
      return rotated90
        ? { x: dyScreen, y: -dxScreen }
        : { x: dxScreen, y: dyScreen };
    },
    [rotated90]
  );

  const clampPan = useCallback(
    (nextPan, nextZoom) => {
      if (nextZoom <= 1.02) return { x: 0, y: 0 };
      const el = containerRef.current;
      if (!el) return nextPan;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const stageW = BOARD_WIDTH * scale * nextZoom;
      const stageH = BOARD_HEIGHT * scale * nextZoom;
      const maxX = Math.max(0, (stageW - cw) / 2 + 40);
      const maxY = Math.max(0, (stageH - ch) / 2 + 40);
      return {
        x: Math.max(-maxX, Math.min(maxX, nextPan.x)),
        y: Math.max(-maxY, Math.min(maxY, nextPan.y)),
      };
    },
    [scale]
  );

  const touchRafRef = useRef(0);
  const applyStageTransformDom = useCallback((nextPan, nextZoom) => {
    const el = stageRef.current;
    if (!el) return;
    if (nextZoom <= 1.001 && Math.abs(nextPan.x) < 0.5 && Math.abs(nextPan.y) < 0.5) {
      el.style.transform = '';
    } else {
      el.style.transform = `translate3d(${nextPan.x.toFixed(1)}px, ${nextPan.y.toFixed(1)}px, 0) scale(${nextZoom.toFixed(4)})`;
    }
  }, []);

  const handleTouchStartRef = useRef(null);
  const handleTouchMoveRef = useRef(null);
  const handleTouchEndRef = useRef(null);

  handleTouchStartRef.current = (e) => {
    if (e.touches.length >= 2) {
      e.preventDefault();
      // Cancel any accidental single-finger drag or laser started just before the second finger touched
      if (dragRef.current) {
        if (dragRef.current.mode === 'student-point') {
          onStudentPoint?.(null);
        }
        if (dragRef.current.mode === 'laser') {
          onLaserMove?.(null);
          setLaserTrail([]);
        }
        dragRef.current = null;
        setDraftStroke(null);
        setDraftShape(null);
        setMarquee(null);
        setSmartGuides([]);
        if (interactingRef.current) {
          interactingRef.current = false;
          onInteractingChange?.(false);
        }
      } else if (tool === 'laser') {
        onLaserMove?.(null);
        setLaserTrail([]);
      }
      const p1 = getLocalTouchPoint(e.touches[0]);
      const p2 = getLocalTouchPoint(e.touches[1]);
      touchGestureRef.current = {
        mode: 'pinch',
        startDist: Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        startZoom: userZoomRef.current,
        startPan: { ...panRef.current },
        startMid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
      };
    } else if (
      readOnly &&
      e.touches.length === 1 &&
      userZoomRef.current > 1.02 &&
      !studentPointMode &&
      touchGestureRef.current?.mode !== 'cooldown'
    ) {
      const p = getLocalTouchPoint(e.touches[0]);
      touchGestureRef.current = {
        mode: 'pan1',
        startPt: p,
        startPan: { ...panRef.current },
        moved: false,
      };
    }
  };

  handleTouchMoveRef.current = (e) => {
    const g = touchGestureRef.current;
    if (!g || g.mode === 'cooldown') {
      if (g?.mode === 'cooldown') e.preventDefault();
      return;
    }
    if (g.mode === 'pinch' && e.touches.length >= 2) {
      e.preventDefault();
      const p1 = getLocalTouchPoint(e.touches[0]);
      const p2 = getLocalTouchPoint(e.touches[1]);
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const nextZoom = Math.max(1, Math.min(4, g.startZoom * (dist / g.startDist)));
      const ratio = nextZoom / g.startZoom;
      const rawPan = {
        x: mid.x - (g.startMid.x - g.startPan.x) * ratio,
        y: mid.y - (g.startMid.y - g.startPan.y) * ratio,
      };
      const clamped = clampPan(rawPan, nextZoom);
      userZoomRef.current = nextZoom;
      panRef.current = clamped;
      if (!touchRafRef.current) {
        touchRafRef.current = requestAnimationFrame(() => {
          touchRafRef.current = 0;
          applyStageTransformDom(panRef.current, userZoomRef.current);
        });
      }
    } else if (readOnly && g.mode === 'pan1' && e.touches.length === 1) {
      const p = getLocalTouchPoint(e.touches[0]);
      const dx = p.x - g.startPt.x;
      const dy = p.y - g.startPt.y;
      if (Math.hypot(dx, dy) > 6) g.moved = true;
      if (g.moved) {
        e.preventDefault();
        const clamped = clampPan({ x: g.startPan.x + dx, y: g.startPan.y + dy }, userZoomRef.current);
        panRef.current = clamped;
        if (!touchRafRef.current) {
          touchRafRef.current = requestAnimationFrame(() => {
            touchRafRef.current = 0;
            applyStageTransformDom(panRef.current, userZoomRef.current);
          });
        }
      }
    }
  };

  handleTouchEndRef.current = (e) => {
    const g = touchGestureRef.current;
    if (!g) return;
    if (g.mode === 'pinch' && e.touches.length < 2) {
      if (touchRafRef.current) {
        cancelAnimationFrame(touchRafRef.current);
        touchRafRef.current = 0;
      }
      if (userZoomRef.current <= 1.04) {
        userZoomRef.current = 1;
        panRef.current = { x: 0, y: 0 };
      }
      applyStageTransformDom(panRef.current, userZoomRef.current);
      setUserZoom(userZoomRef.current);
      setPan({ ...panRef.current });
      // Keep cooldown while 1 finger is still resting so it doesn't jump or start a stroke
      touchGestureRef.current = e.touches.length === 0 ? null : { mode: 'cooldown' };
    } else if (e.touches.length === 0) {
      if (g.mode === 'pan1' && g.moved) {
        if (touchRafRef.current) {
          cancelAnimationFrame(touchRafRef.current);
          touchRafRef.current = 0;
        }
        applyStageTransformDom(panRef.current, userZoomRef.current);
        setPan({ ...panRef.current });
      }
      touchGestureRef.current = null;
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onStart = (e) => handleTouchStartRef.current?.(e);
    const onMove = (e) => handleTouchMoveRef.current?.(e);
    const onEnd = (e) => handleTouchEndRef.current?.(e);
    el.addEventListener('touchstart', onStart, { passive: false });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd, { passive: true });
    el.addEventListener('touchcancel', onEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
      if (touchRafRef.current) {
        cancelAnimationFrame(touchRafRef.current);
        touchRafRef.current = 0;
      }
    };
  }, []);

  const commitInlineEdit = useCallback(() => {
    const activeEditId = editingIdRef.current;
    if (!activeEditId) return;
    editingIdRef.current = null;
    setEditingId(null);

    const target = itemsRef.current.find((it) => it.id === activeEditId);
    if (target) {
      if (target.type === 'text') {
        const rawHtml = richEditorRef.current ? richEditorRef.current.innerHTML : editingHtmlRef.current;
        const cleanHtml = sanitizeRichHtml(rawHtml);
        const plain = (richEditorRef.current ? richEditorRef.current.innerText : editingTextRef.current)
          .replace(/\u200b/g, '')
          .trim();
        if (!plain) {
          onCommitItems(reconcileConnectedLines(itemsRef.current.filter((it) => it.id !== activeEditId), itemNodesRef.current));
          onSelectIds?.([]);
        } else {
          onCommitItems(
            itemsRef.current.map((it) =>
              it.id === activeEditId ? { ...it, text: plain, html: cleanHtml } : it
            )
          );
        }
      } else {
        const trimmed = editingTextRef.current.trim();
        onCommitItems(
          itemsRef.current.map((it) =>
            it.id === activeEditId ? { ...it, text: trimmed || it.text } : it
          )
        );
      }
    }
    setEditingText('');
    editingHtmlRef.current = '';
  }, [onCommitItems, onSelectIds]);

  const openEditorForItem = useCallback((item) => {
    if (readOnly) return;
    setEditingId(item.id);
    setEditingText(item.text || '');
    onSelectIds?.([item.id]);
  }, [readOnly, onSelectIds]);

  const expandWithGroups = useCallback((ids) => {
    const groupIds = new Set();
    for (const it of itemsRef.current) {
      if (ids.includes(it.id) && it.groupId) groupIds.add(it.groupId);
    }
    if (groupIds.size === 0) return [...new Set(ids)];
    const expanded = new Set(ids);
    for (const it of itemsRef.current) {
      if (it.groupId && groupIds.has(it.groupId)) expanded.add(it.id);
    }
    return [...expanded];
  }, []);

  const eraseAtPoint = useCallback(
    (pt) => {
      const threshold = 28;
      const filtered = itemsRef.current.filter((item) => {
        if (
          item.type === 'stroke' ||
          item.type === 'arrow' ||
          item.type === 'line' ||
          item.type === 'rect' ||
          item.type === 'ellipse' ||
          item.type === 'triangle' ||
          item.type === 'star'
        ) {
          return !hitTestItem(item, pt, itemNodesRef.current);
        }
        if (item.type === 'text') {
          const lines = String(item.text || '').split('\n');
          const maxChars = Math.max(4, ...lines.map((l) => l.length));
          const fs = item.fontSize || 36;
          const w = Math.max(140, maxChars * fs * 0.62 + 24);
          const h = Math.max(56, lines.length * fs * 1.35 + 16);
          return !(pt.x >= item.x && pt.x <= item.x + w && pt.y >= item.y && pt.y <= item.y + h);
        }
        if (item.type === 'block' || item.type === 'image') {
          const w = item.width || 240;
          const h = item.height || 64;
          return !(pt.x >= item.x && pt.x <= item.x + w && pt.y >= item.y && pt.y <= item.y + h);
        }
        return true;
      });
      if (filtered.length !== itemsRef.current.length) {
        onCommitItems(filtered);
      }
    },
    [onCommitItems]
  );

  const handleStagePointerDown = (e) => {
    if (touchGestureRef.current?.mode === 'pinch' || touchGestureRef.current?.mode === 'cooldown') return;
    if (activeTeacherBlank) setActiveTeacherBlank(null);
    if (readOnly) {
      if (studentPointMode) {
        dragRef.current = { mode: 'student-point' };
        onStudentPoint?.(toLogicalCoords(e.clientX, e.clientY));
      }
      return;
    }
    if (editingIdRef.current) {
      commitInlineEdit();
      if (tool === 'text') {
        onRequestTool?.('select');
      }
      return;
    }

    if (e.pointerId !== undefined) {
      try {
        containerRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
    }

    if (e.button === 2) {
      e.preventDefault();
      onTempEraserStart?.();
      dragRef.current = { mode: 'erase' };
      eraseAtPoint(toLogicalCoords(e.clientX, e.clientY));
      return;
    }

    const pt = toLogicalCoords(e.clientX, e.clientY);

    if (tool === 'laser') {
      dragRef.current = { mode: 'laser' };
      onLaserMove?.(pt);
      return;
    }

    if (tool === 'pen' || tool === 'highlighter') {
      const stroke = {
        id: makeItemId('stroke'),
        type: 'stroke',
        role: activeRole,
        color: customColor || '',
        highlighter: tool === 'highlighter',
        width: tool === 'highlighter' ? 28 : 5,
        points: [pt],
      };
      dragRef.current = { mode: 'draw', startPt: pt };
      setDraftStroke(stroke);
      onSelectId?.(null);
      return;
    }

    if (
      tool === 'arrow' ||
      tool === 'line' ||
      tool === 'rect' ||
      tool === 'ellipse' ||
      tool === 'triangle' ||
      tool === 'star'
    ) {
      dragRef.current = { mode: 'shape', shapeType: tool, startPt: pt };
      const isLineLike = tool === 'arrow' || tool === 'line';
      const startSnap = isLineLike
        ? findNearestAnchor(itemsRef.current, pt, itemNodesRef.current)
        : null;
      const sx = startSnap ? startSnap.x : pt.x;
      const sy = startSnap ? startSnap.y : pt.y;
      const commonShapeProps = {
        id: makeItemId(tool),
        type: tool,
        role: activeRole,
        opacity: shapeStyleDefaults?.opacity ?? 1,
        blendMode: shapeStyleDefaults?.blendMode || 'normal',
        strokeEnabled: shapeStyleDefaults?.strokeEnabled !== false,
        color: customColor || shapeStyleDefaults?.strokeColor || '',
        strokeOpacity: shapeStyleDefaults?.strokeOpacity ?? 1,
        strokeWidth: isLineLike
          ? shapeStyleDefaults?.lineStrokeWidth ?? 5
          : shapeStyleDefaults?.strokeWidth ?? 4,
        dashed: Boolean(shapeStyleDefaults?.dashed),
      };
      setDraftShape(
        isLineLike
          ? {
              ...commonShapeProps,
              x1: sx,
              y1: sy,
              x2: sx,
              y2: sy,
              curved: Boolean(shapeStyleDefaults?.curved),
              ...(startSnap
                ? { startBinding: { itemId: startSnap.itemId, side: startSnap.side } }
                : {}),
              ...(tool === 'arrow' ? { arrowSize: shapeStyleDefaults?.arrowSize ?? 22 } : {}),
            }
          : {
              ...commonShapeProps,
              x: pt.x,
              y: pt.y,
              w: 0,
              h: 0,
              fillEnabled: shapeStyleDefaults?.fillEnabled !== false,
              bg: shapeStyleDefaults?.fillColor || '',
              fillOpacity: shapeStyleDefaults?.fillOpacity ?? 1,
              ...(tool === 'rect' ? { borderRadius: shapeStyleDefaults?.borderRadius ?? 16 } : {}),
            }
      );
      onSelectIds?.([]);
      return;
    }

    if (tool === 'eraser') {
      dragRef.current = { mode: 'erase' };
      eraseAtPoint(pt);
      return;
    }

    if (tool === 'text') {
      e.preventDefault();
      const newText = {
        id: makeItemId('text'),
        type: 'text',
        role: 'neutral',
        x: Math.min(pt.x, BOARD_WIDTH - 360),
        y: Math.min(pt.y, BOARD_HEIGHT - 100),
        fontSize: textStyleDefaults?.fontSize || 36,
        fontFamily: textStyleDefaults?.fontFamily || 'sans',
        fontWeight: textStyleDefaults?.fontWeight || 600,
        textAlign: textStyleDefaults?.textAlign || 'left',
        color: textStyleDefaults?.color || '',
        text: '',
        html: '',
        width: 340,
        height: 60,
      };
      onCommitItems([...items, newText]);
      setEditingId(newText.id);
      setEditingText('');
      onSelectIds?.([newText.id]);
      return;
    }

    if (tool === 'block') {
      const newBlock = {
        id: makeItemId('block'),
        type: 'block',
        role: activeRole,
        x: Math.min(pt.x, BOARD_WIDTH - 300),
        y: Math.min(pt.y, BOARD_HEIGHT - 110),
        text: activeRole === 'subject' ? 'She' : activeRole === 'helper' ? 'is' : activeRole === 'verb' ? 'studying' : 'English',
        width: 240,
        height: 84,
      };
      onCommitItems([...items, newBlock]);
      setEditingId(newBlock.id);
      setEditingText(newBlock.text);
      onSelectIds?.([newBlock.id]);
      return;
    }

    if (tool === 'select') {
      // Check SVG items (stroke, arrow, line, rect, ellipse, triangle, star) for click-to-select/drag
      const hitSvg = [...itemsRef.current]
        .reverse()
        .find(
          (it) =>
            (it.type === 'stroke' ||
              it.type === 'arrow' ||
              it.type === 'line' ||
              it.type === 'rect' ||
              it.type === 'ellipse' ||
              it.type === 'triangle' ||
              it.type === 'star') &&
            hitTestItem(it, pt, itemNodesRef.current)
        );
      if (hitSvg) {
        const targetIds = expandWithGroups([hitSvg.id]);
        let nextSelected;
        if (e.shiftKey) {
          const cur = new Set(selectedIds);
          const allSelected = targetIds.every((id) => cur.has(id));
          if (allSelected) targetIds.forEach((id) => cur.delete(id));
          else targetIds.forEach((id) => cur.add(id));
          nextSelected = [...cur];
        } else if (selectedIds.includes(hitSvg.id)) {
          nextSelected = selectedIds;
        } else {
          nextSelected = targetIds;
        }
        onSelectIds?.(nextSelected);
        if (nextSelected.length > 0) {
          const selSet = new Set(nextSelected);
          let movingItems = itemsRef.current.filter((it) => selSet.has(it.id));
          if (e.altKey) {
            const grpMap = new Map();
            const clones = movingItems.map((it) => {
              let nextGroupId;
              if (it.groupId) {
                if (!grpMap.has(it.groupId)) grpMap.set(it.groupId, makeItemId('grp'));
                nextGroupId = grpMap.get(it.groupId);
              }
              return {
                ...structuredClone(it),
                id: makeItemId(it.type),
                ...(nextGroupId ? { groupId: nextGroupId } : {}),
              };
            });
            const nextBoard = [...itemsRef.current, ...clones];
            onLiveItemsChange?.(nextBoard);
            onSelectIds?.(clones.map((c) => c.id));
            movingItems = clones;
          }
          dragRef.current = {
            mode: 'move',
            startPt: pt,
            initialItems: movingItems.map((it) => structuredClone(it)),
            initialBounds: getCombinedBounds(movingItems, itemNodesRef.current),
            moved: e.altKey,
          };
        }
        return;
      }

      if (!e.shiftKey) {
        onSelectIds?.([]);
      }
      dragRef.current = {
        mode: 'marquee',
        startPt: pt,
        baseSelection: e.shiftKey ? [...selectedIds] : [],
      };
      setMarquee({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const handleStageDoubleClick = (e) => {
    if (readOnly || tool !== 'select') return;
    if (e.target.closest('[data-board-item]')) return;
    if (e.button === 2) {
      e.preventDefault();
      onTempEraserStart?.();
      dragRef.current = { mode: 'erase' };
      eraseAtPoint(toLogicalCoords(e.clientX, e.clientY));
      return;
    }

    const pt = toLogicalCoords(e.clientX, e.clientY);
    const newText = {
      id: makeItemId('text'),
      type: 'text',
      role: 'neutral',
      x: Math.min(pt.x, BOARD_WIDTH - 360),
      y: Math.min(pt.y, BOARD_HEIGHT - 100),
      fontSize: textStyleDefaults?.fontSize || 36,
      fontFamily: textStyleDefaults?.fontFamily || 'sans',
      fontWeight: textStyleDefaults?.fontWeight || 600,
      textAlign: textStyleDefaults?.textAlign || 'left',
      color: textStyleDefaults?.color || '',
      text: '',
      html: '',
      width: 340,
      height: 60,
    };
    onCommitItems([...items, newText]);
    setEditingId(newText.id);
    setEditingText('');
    onSelectIds?.([newText.id]);
  };

  const handleItemPointerDown = (e, item) => {
    if (readOnly) return;
    if (e.button === 2) {
      e.preventDefault();
      e.stopPropagation();
      onTempEraserStart?.();
      dragRef.current = { mode: 'erase' };
      eraseAtPoint(toLogicalCoords(e.clientX, e.clientY));
      return;
    }
    if (tool === 'eraser') {
      e.stopPropagation();
      eraseAtPoint(toLogicalCoords(e.clientX, e.clientY));
      return;
    }
    if (tool === 'text' && (item.type === 'text' || item.type === 'block')) {
      e.preventDefault();
      e.stopPropagation();
      if (editingIdRef.current && editingIdRef.current !== item.id) {
        commitInlineEdit();
      }
      openEditorForItem(item);
      return;
    }
    if (tool !== 'select') return;
    if (touchGestureRef.current?.mode === 'pinch' || touchGestureRef.current?.mode === 'cooldown') return;
    if (e.pointerId !== undefined) {
      try {
        containerRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
    }
    const clickPt = toLogicalCoords(e.clientX, e.clientY);
    const clickedIdx = itemsRef.current.findIndex((it) => it.id === item.id);
    if (clickedIdx >= 0) {
      const higherSvg = itemsRef.current.slice(clickedIdx + 1).some(
        (it) =>
          (it.type === 'stroke' ||
            it.type === 'arrow' ||
            it.type === 'line' ||
            it.type === 'rect' ||
            it.type === 'ellipse' ||
            it.type === 'triangle' ||
            it.type === 'star') &&
          hitTestItem(it, clickPt, itemNodesRef.current)
      );
      if (higherSvg) return;
    }
    e.stopPropagation();
    const targetIds = expandWithGroups([item.id]);
    let nextSelected;
    if (e.shiftKey) {
      const cur = new Set(selectedIds);
      const allIn = targetIds.every((id) => cur.has(id));
      if (allIn) targetIds.forEach((id) => cur.delete(id));
      else targetIds.forEach((id) => cur.add(id));
      nextSelected = [...cur];
    } else if (selectedIds.includes(item.id)) {
      nextSelected = selectedIds;
    } else {
      nextSelected = targetIds;
    }
    onSelectIds?.(nextSelected);

    const pt = toLogicalCoords(e.clientX, e.clientY);
    const selSet = new Set(nextSelected);
    let movingItems = itemsRef.current.filter((it) => selSet.has(it.id));
    if (movingItems.length === 0) return;

    if (e.altKey) {
      const grpMap = new Map();
      const clones = movingItems.map((it) => {
        let nextGroupId;
        if (it.groupId) {
          if (!grpMap.has(it.groupId)) grpMap.set(it.groupId, makeItemId('grp'));
          nextGroupId = grpMap.get(it.groupId);
        }
        return {
          ...structuredClone(it),
          id: makeItemId(it.type),
          ...(nextGroupId ? { groupId: nextGroupId } : {}),
        };
      });
      const nextBoard = [...itemsRef.current, ...clones];
      onLiveItemsChange?.(nextBoard);
      onSelectIds?.(clones.map((c) => c.id));
      movingItems = clones;
    }

    dragRef.current = {
      mode: 'move',
      startPt: pt,
      initialItems: movingItems.map((it) => structuredClone(it)),
      initialBounds: getCombinedBounds(movingItems, itemNodesRef.current),
      moved: e.altKey,
    };
  };

  const handlePointerMove = (e) => {
    if (touchGestureRef.current?.mode === 'pinch' || touchGestureRef.current?.mode === 'cooldown') return;
    if (readOnly) {
      if (studentPointMode && dragRef.current?.mode === 'student-point') {
        onStudentPoint?.(toLogicalCoords(e.clientX, e.clientY));
      }
      return;
    }

    const pt = toLogicalCoords(e.clientX, e.clientY);
    cursorBoardPtRef.current = pt;
    if (magnifierActiveRef.current) {
      setCursorBoardPt(pt);
    }

    if (tool === 'laser' && (!dragRef.current || dragRef.current.mode === 'laser')) {
      onLaserMove?.(pt);
    }

    const d = dragRef.current;
    if (!d) {
      if (tool === 'line' || tool === 'arrow') {
        setHoverAnchor(findNearestAnchor(itemsRef.current, pt, itemNodesRef.current));
      } else if (hoverAnchor) {
        setHoverAnchor(null);
      }
      return;
    }

    if (d.mode !== 'laser' && !interactingRef.current) {
      interactingRef.current = true;
      onInteractingChange?.(true);
    }

    if (d.mode === 'draw') {
      setDraftStroke((prev) => {
        if (!prev) return prev;
        if (e.shiftKey) {
          return { ...prev, points: [d.startPt, pt] };
        }
        return { ...prev, points: [...prev.points, pt] };
      });
    } else if (d.mode === 'shape') {
      if (d.shapeType === 'arrow' || d.shapeType === 'line') {
        const endSnap = findNearestAnchor(itemsRef.current, pt, itemNodesRef.current);
        setDraftShape((prev) => {
          if (!prev) return prev;
          const validSnap =
            endSnap &&
            !(
              prev.startBinding &&
              prev.startBinding.itemId === endSnap.itemId &&
              prev.startBinding.side === endSnap.side
            )
              ? endSnap
              : null;
          setHoverAnchor(validSnap);
          if (validSnap) {
            return {
              ...prev,
              x2: validSnap.x,
              y2: validSnap.y,
              endBinding: { itemId: validSnap.itemId, side: validSnap.side },
            };
          }
          let x2 = pt.x;
          let y2 = pt.y;
          if (e.shiftKey) {
            const len = Math.hypot(x2 - prev.x1, y2 - prev.y1);
            const snappedAngle =
              Math.round(Math.atan2(y2 - prev.y1, x2 - prev.x1) / (Math.PI / 4)) *
              (Math.PI / 4);
            x2 = prev.x1 + len * Math.cos(snappedAngle);
            y2 = prev.y1 + len * Math.sin(snappedAngle);
          }
          const { endBinding: _eb, ...rest } = prev;
          return { ...rest, x2, y2 };
        });
        return;
      }
      setDraftShape((prev) => {
        if (!prev) return prev;
        const dx = pt.x - d.startPt.x;
        const dy = pt.y - d.startPt.y;
        if (e.shiftKey) {
          const size = Math.max(Math.abs(dx), Math.abs(dy));
          return {
            ...prev,
            x: dx >= 0 ? d.startPt.x : d.startPt.x - size,
            y: dy >= 0 ? d.startPt.y : d.startPt.y - size,
            w: size,
            h: size,
          };
        }
        return {
          ...prev,
          x: Math.min(d.startPt.x, pt.x),
          y: Math.min(d.startPt.y, pt.y),
          w: Math.abs(dx),
          h: Math.abs(dy),
        };
      });
    } else if (d.mode === 'erase') {
      eraseAtPoint(pt);
    } else if (d.mode === 'marquee') {
      const box = {
        x: Math.min(d.startPt.x, pt.x),
        y: Math.min(d.startPt.y, pt.y),
        w: Math.abs(pt.x - d.startPt.x),
        h: Math.abs(pt.y - d.startPt.y),
      };
      box.right = box.x + box.w;
      box.bottom = box.y + box.h;
      setMarquee(box);
      const hitIds = itemsRef.current
        .filter((it) => rectsIntersect(box, getItemBounds(it, itemNodesRef.current)))
        .map((it) => it.id);
      const combined = expandWithGroups([...d.baseSelection, ...hitIds]);
      onSelectIds?.(combined);
    } else if (d.mode === 'move') {
      d.moved = true;
      let dx = pt.x - d.startPt.x;
      let dy = pt.y - d.startPt.y;

      if (e.shiftKey) {
        if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
        else dx = 0;
      }

      if (snapEnabled && d.initialBounds) {
        const movedBounds = {
          x: d.initialBounds.x + dx,
          y: d.initialBounds.y + dy,
          w: d.initialBounds.w,
          h: d.initialBounds.h,
          right: d.initialBounds.right + dx,
          bottom: d.initialBounds.bottom + dy,
          cx: d.initialBounds.cx + dx,
          cy: d.initialBounds.cy + dy,
        };
        const movingIds = new Set(d.initialItems.map((it) => it.id));
        const others = itemsRef.current.filter((it) => !movingIds.has(it.id));
        const { snapDx, snapDy, guides } = computeSmartSnap(
          movedBounds,
          others,
          itemNodesRef.current,
          10
        );
        dx += snapDx;
        dy += snapDy;
        setSmartGuides(guides);
      } else {
        setSmartGuides([]);
      }

      const movedMap = new Map(
        d.initialItems.map((initItem) => [initItem.id, translateItem(initItem, dx, dy)])
      );
      const updated = reconcileConnectedLines(
        itemsRef.current.map((it) => movedMap.get(it.id) || it),
        itemNodesRef.current
      );
      onLiveItemsChange?.(updated);
    } else if (d.mode === 'resize-text') {
      d.moved = true;
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      const signedDelta =
        d.corner === 'se'
          ? (dx + dy) * 0.5
          : d.corner === 'ne'
          ? (dx - dy) * 0.5
          : d.corner === 'sw'
          ? (-dx + dy) * 0.5
          : (-dx - dy) * 0.5;
      const scaleFactor = Math.max(0.35, Math.min(4.0, (d.startSize + signedDelta) / d.startSize));
      const nextFontSize = Math.round(Math.max(16, Math.min(144, d.startFontSize * scaleFactor)));
      const ratio = nextFontSize / d.startFontSize;
      const nextX =
        d.corner === 'nw' || d.corner === 'sw'
          ? Math.max(0, d.startX + d.startW * (1 - ratio))
          : d.startX;
      const nextY =
        d.corner === 'nw' || d.corner === 'ne'
          ? Math.max(0, d.startY + d.startH * (1 - ratio))
          : d.startY;
      const updated = reconcileConnectedLines(
        itemsRef.current.map((it) =>
          it.id === d.itemId
            ? {
                ...it,
                fontSize: nextFontSize,
                x: nextX,
                y: nextY,
                ...(d.startBoxWidth ? { boxWidth: Math.round(d.startBoxWidth * ratio) } : {}),
                ...(d.startBoxHeight ? { boxHeight: Math.round(d.startBoxHeight * ratio) } : {}),
              }
            : it
        ),
        itemNodesRef.current
      );
      onLiveItemsChange?.(updated);
    } else if (d.mode === 'resize-text-edge') {
      d.moved = true;
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      let nextX = d.startX;
      let nextY = d.startY;
      let nextW = d.startBoxWidth;
      let nextH = d.startBoxHeight;
      let nextMode = d.startResizeMode;

      if (d.edge === 'e' || d.edge === 'w') {
        if (d.edge === 'e') {
          nextW = Math.round(Math.max(80, Math.min(1600, d.startW + dx)));
        } else {
          nextW = Math.round(Math.max(80, Math.min(1600, d.startW - dx)));
          nextX = Math.max(0, d.startX + (d.startW - nextW));
        }
        nextMode = d.startResizeMode === 'fixed' ? 'fixed' : 'auto-height';
      } else {
        if (d.edge === 's') {
          nextH = Math.round(Math.max(48, Math.min(1000, d.startH + dy)));
        } else {
          nextH = Math.round(Math.max(48, Math.min(1000, d.startH - dy)));
          nextY = Math.max(0, d.startY + (d.startH - nextH));
        }
        nextW = nextW || Math.round(d.startW);
        nextMode = 'fixed';
      }

      const updated = reconcileConnectedLines(
        itemsRef.current.map((it) =>
          it.id === d.itemId
            ? {
                ...it,
                x: nextX,
                y: nextY,
                resizeMode: nextMode,
                ...(nextW ? { boxWidth: nextW } : {}),
                ...(nextMode === 'fixed' && nextH ? { boxHeight: nextH } : {}),
              }
            : it
        ),
        itemNodesRef.current
      );
      onLiveItemsChange?.(updated);
    } else if (d.mode === 'resize-image') {
      d.moved = true;
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      const signedDelta =
        d.corner === 'se'
          ? (dx + dy) * 0.5
          : d.corner === 'ne'
          ? (dx - dy) * 0.5
          : d.corner === 'sw'
          ? (-dx + dy) * 0.5
          : (-dx - dy) * 0.5;
      const nextW = Math.round(Math.max(60, Math.min(BOARD_WIDTH, d.startW + signedDelta)));
      const ratio = nextW / d.startW;
      const nextH = Math.round(Math.max(40, d.startH * ratio));
      const nextX =
        d.corner === 'nw' || d.corner === 'sw'
          ? Math.max(0, d.startX + (d.startW - nextW))
          : d.startX;
      const nextY =
        d.corner === 'nw' || d.corner === 'ne'
          ? Math.max(0, d.startY + (d.startH - nextH))
          : d.startY;
      const updated = reconcileConnectedLines(
        itemsRef.current.map((it) =>
          it.id === d.itemId ? { ...it, width: nextW, height: nextH, x: nextX, y: nextY } : it
        ),
        itemNodesRef.current
      );
      onLiveItemsChange?.(updated);
    } else if (d.mode === 'resize-shape') {
      d.moved = true;
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      let nextX = d.startX;
      let nextY = d.startY;
      let nextW = d.startW;
      let nextH = d.startH;

      const isCorner = d.handle.length === 2;
      if (isCorner && e.shiftKey) {
        const aspect = d.startW / Math.max(1, d.startH);
        const rawW =
          d.handle.includes('e') ? d.startW + dx : d.startW - dx;
        const rawH =
          d.handle.includes('s') ? d.startH + dy : d.startH - dy;
        const scaleRatio = Math.max(
          20 / Math.max(d.startW, d.startH),
          Math.max(rawW / d.startW, rawH / d.startH)
        );
        nextW = Math.round(Math.max(20, d.startW * scaleRatio));
        nextH = Math.round(Math.max(20, nextW / aspect));
        if (d.handle.includes('w')) nextX = d.startX + (d.startW - nextW);
        if (d.handle.includes('n')) nextY = d.startY + (d.startH - nextH);
      } else {
        if (d.handle.includes('e')) nextW = Math.round(Math.max(20, d.startW + dx));
        if (d.handle.includes('w')) {
          nextW = Math.round(Math.max(20, d.startW - dx));
          nextX = d.startX + (d.startW - nextW);
        }
        if (d.handle.includes('s')) nextH = Math.round(Math.max(20, d.startH + dy));
        if (d.handle.includes('n')) {
          nextH = Math.round(Math.max(20, d.startH - dy));
          nextY = d.startY + (d.startH - nextH);
        }
      }

      const updated = reconcileConnectedLines(
        itemsRef.current.map((it) =>
          it.id === d.itemId ? { ...it, x: nextX, y: nextY, w: nextW, h: nextH } : it
        ),
        itemNodesRef.current
      );
      onLiveItemsChange?.(updated);
    } else if (d.mode === 'resize-multi') {
      d.moved = true;
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      const { x: sx0, y: sy0, w: sw0, h: sh0 } = d.startBounds;
      let nextX = sx0;
      let nextY = sy0;
      let nextW = sw0;
      let nextH = sh0;

      const isCorner = d.handle.length === 2;
      if (isCorner && e.shiftKey) {
        const aspect = sw0 / Math.max(1, sh0);
        const rawW = d.handle.includes('e') ? sw0 + dx : sw0 - dx;
        const rawH = d.handle.includes('s') ? sh0 + dy : sh0 - dy;
        const scaleRatio = Math.max(
          24 / Math.max(sw0, sh0),
          Math.max(rawW / Math.max(1, sw0), rawH / Math.max(1, sh0))
        );
        nextW = Math.max(24, sw0 * scaleRatio);
        nextH = Math.max(24, nextW / aspect);
        if (d.handle.includes('w')) nextX = sx0 + (sw0 - nextW);
        if (d.handle.includes('n')) nextY = sy0 + (sh0 - nextH);
      } else {
        if (d.handle.includes('e')) nextW = Math.max(24, sw0 + dx);
        if (d.handle.includes('w')) {
          nextW = Math.max(24, sw0 - dx);
          nextX = sx0 + (sw0 - nextW);
        }
        if (d.handle.includes('s')) nextH = Math.max(24, sh0 + dy);
        if (d.handle.includes('n')) {
          nextH = Math.max(24, sh0 - dy);
          nextY = sy0 + (sh0 - nextH);
        }
      }

      const toBounds = { x: nextX, y: nextY, w: nextW, h: nextH };
      const snapshotMap = d.snapshotMap;
      const updated = reconcileConnectedLines(
        itemsRef.current.map((it) => {
          const orig = snapshotMap.get(it.id);
          return orig ? scaleItemInBounds(orig, d.startBounds, toBounds) : it;
        }),
        itemNodesRef.current
      );
      onLiveItemsChange?.(updated);
    } else if (d.mode === 'resize-line') {
      d.moved = true;
      const snap = findNearestAnchor(
        itemsRef.current.filter((it) => it.id !== d.itemId),
        pt,
        itemNodesRef.current
      );
      setHoverAnchor(snap);
      let px = snap ? snap.x : pt.x;
      let py = snap ? snap.y : pt.y;
      if (!snap && e.shiftKey) {
        const len = Math.hypot(px - d.anchorX, py - d.anchorY);
        const angle =
          Math.round(Math.atan2(py - d.anchorY, px - d.anchorX) / (Math.PI / 4)) *
          (Math.PI / 4);
        px = d.anchorX + len * Math.cos(angle);
        py = d.anchorY + len * Math.sin(angle);
      }
      const updated = itemsRef.current.map((it) => {
        if (it.id !== d.itemId) return it;
        if (d.endpoint === 'start') {
          const { startBinding: _sb, ...rest } = it;
          return {
            ...rest,
            x1: px,
            y1: py,
            ...(snap ? { startBinding: { itemId: snap.itemId, side: snap.side } } : {}),
          };
        }
        const { endBinding: _eb, ...rest } = it;
        return {
          ...rest,
          x2: px,
          y2: py,
          ...(snap ? { endBinding: { itemId: snap.itemId, side: snap.side } } : {}),
        };
      });
      onLiveItemsChange?.(updated);
    }
  };

  const handlePointerUp = (e) => {
    if (e?.pointerId !== undefined) {
      try {
        if (containerRef.current?.hasPointerCapture?.(e.pointerId)) {
          containerRef.current.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }
    if (readOnly) {
      dragRef.current = null;
      return;
    }
    const d = dragRef.current;
    if (!d) return;

    if (d.mode === 'draw' && draftStroke) {
      onCommitItems([...itemsRef.current, draftStroke]);
      setDraftStroke(null);
    } else if (d.mode === 'shape' && draftShape) {
      const valid =
        draftShape.type === 'arrow' || draftShape.type === 'line'
          ? Math.hypot(draftShape.x2 - draftShape.x1, draftShape.y2 - draftShape.y1) > 16
          : draftShape.w > 16 && draftShape.h > 16;
      if (valid) {
        onCommitItems([...itemsRef.current, draftShape]);
      }
      setDraftShape(null);
    } else if (
      (d.mode === 'move' ||
        d.mode === 'resize-text' ||
        d.mode === 'resize-text-edge' ||
        d.mode === 'resize-image' ||
        d.mode === 'resize-shape' ||
        d.mode === 'resize-multi' ||
        d.mode === 'resize-line') &&
      d.moved
    ) {
      onCommitItems(itemsRef.current);
    } else if (d.mode === 'marquee') {
      setMarquee(null);
    } else if (d.mode === 'erase') {
      onTempEraserEnd?.();
    }

    setSmartGuides([]);
    setHoverAnchor(null);
    if (interactingRef.current) {
      interactingRef.current = false;
      onInteractingChange?.(false);
    }
    dragRef.current = null;
  };

  const handlePointerLeave = () => {
    setHoverAnchor(null);
    if (tool === 'laser' && !readOnly) {
      onLaserMove?.(null);
    }
  };

  const selectedItemsList = !readOnly
    ? items.filter((it) => selectedIds.includes(it.id))
    : [];
  const singleSelectedSvg =
    selectedItemsList.length === 1 &&
    (selectedItemsList[0].type === 'rect' ||
      selectedItemsList[0].type === 'ellipse' ||
      selectedItemsList[0].type === 'triangle' ||
      selectedItemsList[0].type === 'star' ||
      selectedItemsList[0].type === 'line' ||
      selectedItemsList[0].type === 'arrow')
      ? selectedItemsList[0]
      : null;
  const multiBounds =
    selectedItemsList.length > 1 ||
    (selectedItemsList.length === 1 && selectedItemsList[0].type === 'stroke')
      ? getCombinedBounds(selectedItemsList, itemNodesRef.current)
      : null;
  const singleSelectedText =
    selectedItemsList.length === 1 && selectedItemsList[0].type === 'text' && !editingId
      ? selectedItemsList[0]
      : null;
  const singleSelectedImage =
    selectedItemsList.length === 1 && selectedItemsList[0].type === 'image' && !editingId
      ? selectedItemsList[0]
      : null;
  const FLOATING_Z = items.length + 100;
  const getClampedFloatingPos = (bounds, estWidthPx = 240, estHeightPx = 56) => {
    const inv = 1 / Math.max(0.25, scale * userZoom);
    const halfW = (estWidthPx * inv) / 2;
    const effH = estHeightPx * inv;
    const gap = 14 * inv;
    const margin = 16 * inv;
    const clampedX = Math.min(
      BOARD_WIDTH - halfW - margin,
      Math.max(halfW + margin, bounds.cx)
    );
    const belowY = bounds.bottom + gap;
    const fitsBelow = belowY + effH + margin <= BOARD_HEIGHT;
    const topY = fitsBelow ? belowY : Math.max(margin, bounds.y - gap - effH);
    return { x: clampedX, y: topY, inv };
  };
  const allGrouped =
    selectedItemsList.length > 1 &&
    Boolean(selectedItemsList[0]?.groupId) &&
    selectedItemsList.every((it) => it.groupId === selectedItemsList[0].groupId);
  const isDark = boardTheme === 'dark';
  const boardBg = isDark ? '#121824' : '#FFFFFF';
  const gridDotColor = isDark ? 'rgba(244, 247, 250, 0.10)' : 'rgba(18, 24, 36, 0.10)';
  const isSvgType = (t) =>
    t === 'stroke' ||
    t === 'arrow' ||
    t === 'line' ||
    t === 'rect' ||
    t === 'ellipse' ||
    t === 'triangle' ||
    t === 'star';

  const itemIndexMap = new Map(items.map((it, idx) => [it.id, idx]));
  const svgBatches = [];
  items.forEach((it, idx) => {
    if (!isSvgType(it.type)) return;
    const blend = it.blendMode || 'normal';
    const lastBatch = svgBatches[svgBatches.length - 1];
    const prevWasAdjacentSvg = lastBatch && lastBatch.lastIndex === idx - 1;
    if (prevWasAdjacentSvg && blend === 'normal' && lastBatch.blendMode === 'normal') {
      lastBatch.items.push(it);
      lastBatch.lastIndex = idx;
    } else {
      svgBatches.push({
        key: `svg-batch-${idx}-${it.id}`,
        zIndex: idx + 1,
        blendMode: blend,
        lastIndex: idx,
        items: [it],
      });
    }
  });
  const draftSvgItems = [
    ...(draftStroke ? [draftStroke] : []),
    ...(draftShape ? [draftShape] : []),
  ];

  const renderSvgItem = (item) => {
    const theme = getRoleTheme(item.role, boardTheme);
    const itemOpacity = item.opacity ?? 1;
    if (item.type === 'stroke') {
      return (
        <path
          key={item.id}
          d={pointsToSmoothSvgPath(item.points)}
          fill="none"
          stroke={item.color || theme.color}
          strokeWidth={item.width || 5}
          strokeOpacity={itemOpacity * (item.highlighter ? 0.34 : 0.96)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    }
    if (item.type === 'line') {
      const sw = item.strokeWidth ?? 5;
      const strokeOff = item.strokeEnabled === false || sw <= 0;
      if (item.curved) {
        const curve = getConnectorCurve(item);
        return (
          <path
            key={item.id}
            d={curve.d}
            fill="none"
            stroke={strokeOff ? 'none' : item.color || theme.color}
            strokeOpacity={itemOpacity * (item.strokeOpacity ?? 1)}
            strokeWidth={sw}
            strokeDasharray={item.dashed && !strokeOff ? `${sw * 2.8} ${sw * 2}` : undefined}
            strokeLinecap="round"
          />
        );
      }
      return (
        <line
          key={item.id}
          x1={item.x1}
          y1={item.y1}
          x2={item.x2}
          y2={item.y2}
          stroke={strokeOff ? 'none' : item.color || theme.color}
          strokeOpacity={itemOpacity * (item.strokeOpacity ?? 1)}
          strokeWidth={sw}
          strokeDasharray={item.dashed && !strokeOff ? `${sw * 2.8} ${sw * 2}` : undefined}
          strokeLinecap="round"
        />
      );
    }
    if (item.type === 'arrow') {
      const sw = item.strokeWidth ?? 5;
      const strokeOff = item.strokeEnabled === false || sw <= 0;
      const strokeColor = strokeOff ? 'none' : item.color || theme.color;
      const strokeOp = itemOpacity * (item.strokeOpacity ?? 1);
      const curve = item.curved ? getConnectorCurve(item) : null;
      const [[lx, ly], [tipX, tipY], [rx, ry]] = getArrowHeadPath(
        curve ? curve.cx : item.x1,
        curve ? curve.cy : item.y1,
        item.x2,
        item.y2,
        item.arrowSize || 22
      );
      return (
        <g key={item.id}>
          {curve ? (
            <path
              d={curve.d}
              fill="none"
              stroke={strokeColor}
              strokeOpacity={strokeOp}
              strokeWidth={sw}
              strokeDasharray={item.dashed && !strokeOff ? `${sw * 2.8} ${sw * 2}` : undefined}
              strokeLinecap="round"
            />
          ) : (
            <line
              x1={item.x1}
              y1={item.y1}
              x2={item.x2}
              y2={item.y2}
              stroke={strokeColor}
              strokeOpacity={strokeOp}
              strokeWidth={sw}
              strokeDasharray={item.dashed && !strokeOff ? `${sw * 2.8} ${sw * 2}` : undefined}
              strokeLinecap="round"
            />
          )}
          <path
            d={`M ${lx} ${ly} L ${tipX} ${tipY} L ${rx} ${ry}`}
            fill="none"
            stroke={strokeColor}
            strokeOpacity={strokeOp}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }
    if (item.type === 'rect') {
      const sw = item.strokeWidth ?? 4;
      const fillOff = item.fillEnabled === false;
      const strokeOff = item.strokeEnabled === false || sw <= 0;
      return (
        <rect
          key={item.id}
          x={item.x}
          y={item.y}
          width={item.w}
          height={item.h}
          rx={item.borderRadius ?? 16}
          opacity={itemOpacity}
          fill={fillOff ? 'none' : item.bg || theme.bg}
          fillOpacity={item.fillOpacity ?? 1}
          stroke={strokeOff ? 'none' : item.color || theme.color}
          strokeOpacity={item.strokeOpacity ?? 1}
          strokeWidth={sw}
          strokeDasharray={item.dashed && !strokeOff ? `${sw * 2.8} ${sw * 2}` : undefined}
        />
      );
    }
    if (item.type === 'ellipse') {
      const sw = item.strokeWidth ?? 4;
      const fillOff = item.fillEnabled === false;
      const strokeOff = item.strokeEnabled === false || sw <= 0;
      return (
        <ellipse
          key={item.id}
          cx={item.x + item.w / 2}
          cy={item.y + item.h / 2}
          rx={Math.abs(item.w) / 2}
          ry={Math.abs(item.h) / 2}
          opacity={itemOpacity}
          fill={fillOff ? 'none' : item.bg || theme.bg}
          fillOpacity={item.fillOpacity ?? 1}
          stroke={strokeOff ? 'none' : item.color || theme.color}
          strokeOpacity={item.strokeOpacity ?? 1}
          strokeWidth={sw}
          strokeDasharray={item.dashed && !strokeOff ? `${sw * 2.8} ${sw * 2}` : undefined}
        />
      );
    }
    if (item.type === 'triangle' || item.type === 'star') {
      const sw = item.strokeWidth ?? 4;
      const fillOff = item.fillEnabled === false;
      const strokeOff = item.strokeEnabled === false || sw <= 0;
      const pts =
        item.type === 'triangle'
          ? getTrianglePoints(item.x, item.y, item.w, item.h)
          : getStarPoints(item.x, item.y, item.w, item.h);
      return (
        <polygon
          key={item.id}
          points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
          opacity={itemOpacity}
          fill={fillOff ? 'none' : item.bg || theme.bg}
          fillOpacity={item.fillOpacity ?? 1}
          stroke={strokeOff ? 'none' : item.color || theme.color}
          strokeOpacity={item.strokeOpacity ?? 1}
          strokeWidth={sw}
          strokeDasharray={item.dashed && !strokeOff ? `${sw * 2.8} ${sw * 2}` : undefined}
          strokeLinejoin="round"
        />
      );
    }
    return null;
  };

  const isCompactTouch = edgeToEdge || scale < 0.65;
  const bboxBorder = isCompactTouch ? 'border-[3px] border-[#0052FF]' : 'border-2 border-[#0052FF]';
  const vNW = isCompactTouch
    ? '-top-3.5 -left-3.5 w-7 h-7 bg-white border-[3px] border-[#0052FF] rounded-[6px] touch-none before:content-[""] before:absolute before:-inset-6'
    : '-top-2 -left-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[""] before:absolute before:-inset-3';
  const vNE = isCompactTouch
    ? '-top-3.5 -right-3.5 w-7 h-7 bg-white border-[3px] border-[#0052FF] rounded-[6px] touch-none before:content-[""] before:absolute before:-inset-6'
    : '-top-2 -right-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[""] before:absolute before:-inset-3';
  const vSW = isCompactTouch
    ? '-bottom-3.5 -left-3.5 w-7 h-7 bg-white border-[3px] border-[#0052FF] rounded-[6px] touch-none before:content-[""] before:absolute before:-inset-6'
    : '-bottom-2 -left-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[""] before:absolute before:-inset-3';
  const vSE = isCompactTouch
    ? '-bottom-3.5 -right-3.5 w-7 h-7 bg-white border-[3px] border-[#0052FF] rounded-[6px] touch-none before:content-[""] before:absolute before:-inset-6'
    : '-bottom-2 -right-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[""] before:absolute before:-inset-3';
  const eW = isCompactTouch
    ? 'top-3 bottom-3 -left-6 w-12 cursor-ew-resize z-10 touch-none'
    : 'top-2 bottom-2 -left-3.5 w-7 cursor-ew-resize z-10 touch-none';
  const eE = isCompactTouch
    ? 'top-3 bottom-3 -right-6 w-12 cursor-ew-resize z-10 touch-none'
    : 'top-2 bottom-2 -right-3.5 w-7 cursor-ew-resize z-10 touch-none';
  const eN = isCompactTouch
    ? 'left-3 right-3 -top-6 h-12 cursor-ns-resize z-10 touch-none'
    : 'left-2 right-2 -top-3.5 h-7 cursor-ns-resize z-10 touch-none';
  const eS = isCompactTouch
    ? 'left-3 right-3 -bottom-6 h-12 cursor-ns-resize z-10 touch-none'
    : 'left-2 right-2 -bottom-3.5 h-7 cursor-ns-resize z-10 touch-none';
  const lineVertexClass = isCompactTouch
    ? 'w-7 h-7 rounded-full bg-white border-[3px] border-[#0052FF] cursor-move touch-none before:content-[""] before:absolute before:-inset-6'
    : 'w-3.5 h-3.5 rounded-[2px] bg-white border-2 border-[#0052FF] cursor-move touch-none before:content-[""] before:absolute before:-inset-3';

  const cursorClass =
    readOnly
      ? studentPointMode
        ? 'cursor-crosshair touch-none'
        : 'cursor-default'
      : tool === 'laser'
      ? 'cursor-none'
      : tool === 'text'
      ? 'cursor-text'
      : tool === 'select'
      ? 'cursor-default'
      : 'cursor-crosshair';

  const lastOutsideTapRef = useRef(0);

  const handleContainerPointerDown = (e) => {
    if (readOnly || !onOutsideBoardDoubleTap) return;
    if (e.target !== containerRef.current) return;
    const now = Date.now();
    if (now - lastOutsideTapRef.current < 340) {
      lastOutsideTapRef.current = 0;
      e.preventDefault();
      onOutsideBoardDoubleTap();
    } else {
      lastOutsideTapRef.current = now;
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handleContainerPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onContextMenu={(e) => {
        if (!readOnly) e.preventDefault();
      }}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none ${
        editingId ? '' : 'touch-none'
      } ${cursorClass}`}
    >
      {/* Exact 16:9 Landscape Viewport Box */}
      <div
        ref={stageRef}
        style={{
          width: `${BOARD_WIDTH * scale}px`,
          height: `${BOARD_HEIGHT * scale}px`,
          transform:
            userZoom > 1.001 || pan.x !== 0 || pan.y !== 0
              ? `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${userZoom})`
              : undefined,
          transformOrigin: 'center center',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          boxShadow: edgeToEdge ? 'none' : '0 18px 48px rgba(18, 24, 36, 0.12)',
          border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(18,24,36,0.10)',
        }}
        className={`relative shrink-0 overflow-hidden ${
          edgeToEdge ? 'rounded-none' : 'rounded-2xl'
        }`}
      >
        {/* Scaled Fixed 1920x1080 (16:9) Logical Canvas */}
        <div
          onPointerDown={handleStagePointerDown}
          onDoubleClick={handleStageDoubleClick}
          style={{
            width: `${BOARD_WIDTH}px`,
            height: `${BOARD_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            backgroundColor: boardBg,
            backgroundImage: showGrid
              ? `radial-gradient(${gridDotColor} 1.6px, transparent 1.6px)`
              : 'none',
            backgroundSize: showGrid ? '40px 40px' : 'auto',
          }}
          className="relative overflow-hidden transition-colors duration-200"
        >
        {/* Subtle KAVIO Watermark Corner */}
        <div
          className="pointer-events-none absolute bottom-5 right-7 text-[15px] font-semibold tracking-wide opacity-30"
          style={{ color: isDark ? '#94A3B8' : '#64748B' }}
        >
          Belajar Bareng • Kavio Academy
        </div>

        {/* Layer 1: Pasted Images */}
          {items
          .filter((i) => i.type === 'image')
          .map((item) => {
            const isSelected = !readOnly && selectedIds.includes(item.id);
            const isSingleSelected = isSelected && selectedIds.length === 1;
            const startImgResize = (e, corner) => {
              e.preventDefault();
              e.stopPropagation();
              dragRef.current = {
                mode: 'resize-image',
                itemId: item.id,
                corner,
                startPt: toLogicalCoords(e.clientX, e.clientY),
                startX: item.x,
                startY: item.y,
                startW: item.width || 300,
                startH: item.height || 200,
                moved: false,
              };
            };
            return (
              <div
                key={item.id}
                data-board-item
                onPointerDown={(e) => handleItemPointerDown(e, item)}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  width: `${item.width}px`,
                  height: `${item.height}px`,
                  zIndex: (itemIndexMap.get(item.id) ?? 0) + 1,
                  opacity: item.opacity ?? 1,
                  mixBlendMode: item.blendMode || 'normal',
                }}
                className={`absolute overflow-visible ${
                  !readOnly && tool === 'select' ? 'cursor-move' : ''
                } ${
                  isSingleSelected
                    ? 'border-2 border-[#0052FF]'
                    : isSelected
                    ? 'border border-[#0052FF]/60'
                    : ''
                }`}
              >
                <img
                  src={item.src}
                  alt="Lampiran materi"
                  draggable={false}
                  style={
                    item.borderRadius !== undefined
                      ? { borderRadius: `${item.borderRadius}px` }
                      : undefined
                  }
                  className="w-full h-full object-contain rounded-lg"
                />

                {isSingleSelected && (
                  <>
                    <span
                      onPointerDown={(e) => startImgResize(e, 'nw')}
                      className={`absolute ${vNW} cursor-nwse-resize z-20`}
                    />
                    <span
                      onPointerDown={(e) => startImgResize(e, 'ne')}
                      className={`absolute ${vNE} cursor-nesw-resize z-20`}
                    />
                    <span
                      onPointerDown={(e) => startImgResize(e, 'sw')}
                      className={`absolute ${vSW} cursor-nesw-resize z-20`}
                    />
                    <span
                      onPointerDown={(e) => startImgResize(e, 'se')}
                      className={`absolute ${vSE} cursor-nwse-resize z-20`}
                    />
                  </>
                )}
              </div>
            );
          })}

        {/* Layer 2: Unified Z-Order Vector SVG Batches + Draft + Selection Overlay */}
        {svgBatches.map((batch) => (
          <svg
            key={batch.key}
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
            style={{ zIndex: batch.zIndex, mixBlendMode: batch.blendMode }}
            className="absolute inset-0 pointer-events-none"
          >
            {batch.items.map(renderSvgItem)}
          </svg>
        ))}

        {draftSvgItems.length > 0 && (
          <svg
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
            style={{ zIndex: items.length + 10 }}
            className="absolute inset-0 pointer-events-none"
          >
            {draftSvgItems.map(renderSvgItem)}
          </svg>
        )}

        <svg
          width={BOARD_WIDTH}
          height={BOARD_HEIGHT}
          viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
          style={{ zIndex: items.length + 20 }}
          className="absolute inset-0 pointer-events-none"
        >
          {/* Figma-Style Smart Guide Lines */}
          {!readOnly &&
            smartGuides.map((g, idx) =>
              g.type === 'v' ? (
                <line
                  key={`gv-${idx}`}
                  x1={g.pos}
                  y1={g.start}
                  x2={g.pos}
                  y2={g.end}
                  stroke="#FF2D78"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
              ) : (
                <line
                  key={`gh-${idx}`}
                  x1={g.start}
                  y1={g.pos}
                  x2={g.end}
                  y2={g.pos}
                  stroke="#FF2D78"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
              )
            )}

          {/* Marquee Selection Rectangle */}
          {!readOnly && marquee && (
            <rect
              x={marquee.x}
              y={marquee.y}
              width={marquee.w}
              height={marquee.h}
              fill="rgba(0, 82, 255, 0.08)"
              stroke="#0052FF"
              strokeWidth={2}
            />
          )}

          {/* Solo Line / Arrow Thin Selection Line */}
          {!readOnly &&
            singleSelectedSvg &&
            (singleSelectedSvg.type === 'line' || singleSelectedSvg.type === 'arrow') &&
            !editingId &&
            (singleSelectedSvg.curved ? (
              <path
                d={getConnectorCurve(singleSelectedSvg).d}
                fill="none"
                stroke="#0052FF"
                strokeWidth={1.5}
              />
            ) : (
              <line
                x1={singleSelectedSvg.x1}
                y1={singleSelectedSvg.y1}
                x2={singleSelectedSvg.x2}
                y2={singleSelectedSvg.y2}
                stroke="#0052FF"
                strokeWidth={1.5}
              />
            ))}

          {/* Magnetic Connector Anchor Ports */}
          {!readOnly &&
            hoverAnchor?.anchors?.map((a) => {
              const isSnapped = a.side === hoverAnchor.side;
              return (
                <g key={`anchor-${hoverAnchor.itemId}-${a.side}`}>
                  {isSnapped && (
                    <circle cx={a.x} cy={a.y} r={11} fill="#0052FF" fillOpacity={0.2} />
                  )}
                  <circle
                    cx={a.x}
                    cy={a.y}
                    r={6}
                    fill={isSnapped ? '#0052FF' : '#FFFFFF'}
                    stroke="#0052FF"
                    strokeWidth={2}
                  />
                </g>
              );
            })}
        </svg>

        {/* Layer 3: Interactive KAVIO Logic Blocks & Text Cards */}
        {items
          .filter((i) => i.type === 'block' || i.type === 'text')
          .map((item) => {
            const theme = getRoleTheme(item.role, boardTheme);
            const isSelected = !readOnly && selectedIds.includes(item.id);
            const isSingleSelected = isSelected && selectedIds.length === 1;
            const isEditing = !readOnly && editingId === item.id;

            if (item.type === 'block') {
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    if (el) itemNodesRef.current.set(item.id, el);
                    else itemNodesRef.current.delete(item.id);
                  }}
                  data-board-item
                  onPointerDown={(e) => handleItemPointerDown(e, item)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    openEditorForItem(item);
                  }}
                  style={{
                    left: `${item.x}px`,
                    top: `${item.y}px`,
                    minWidth: '170px',
                    backgroundColor: theme.bg,
                    borderColor: theme.color,
                    color: isDark ? '#F4F7FA' : '#121824',
                    zIndex: (itemIndexMap.get(item.id) ?? 0) + 1,
                    opacity: item.opacity ?? 1,
                    mixBlendMode: item.blendMode || 'normal',
                  }}
                  className={`absolute rounded-2xl border-2 px-6 py-3.5 shadow-lg transition-shadow ${
                    !readOnly && tool === 'select' ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${isSelected ? 'ring-4 ring-[#00D2FF]/50' : ''}`}
                >
                  <span
                    style={{ color: theme.color }}
                    className="block text-[14px] font-bold uppercase tracking-[0.12em] leading-none mb-1.5"
                  >
                    {theme.label}
                  </span>
                  {isEditing ? (
                    <input
                      ref={blockInputRef}
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={commitInlineEdit}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitInlineEdit();
                        }
                        if (e.key === 'Escape') {
                          editingIdRef.current = null;
                          setEditingId(null);
                        }
                      }}
                      className="bg-transparent border-b-2 border-current outline-none text-[32px] font-bold min-w-[140px]"
                    />
                  ) : (
                    <div className="text-[32px] font-bold leading-tight whitespace-nowrap">
                      {item.text}
                    </div>
                  )}
                </div>
              );
            }

            // Text Card
            const textColor = item.color || theme.color;
            const textFontCss = resolveFontCss(item.fontFamily || 'sans');
            const textWeight = item.fontWeight || 600;
            const textSize = item.fontSize || 36;
            const resizeMode = item.resizeMode || 'auto-width';
            const startResize = (e, corner) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.pointerId !== undefined) {
                try { containerRef.current?.setPointerCapture?.(e.pointerId); } catch {}
              }
              const box = e.currentTarget.parentElement?.getBoundingClientRect();
              const logicalW = box ? box.width / (scale * userZoom) : 240;
              const logicalH = box ? box.height / scale : 60;
              dragRef.current = {
                mode: 'resize-text',
                itemId: item.id,
                corner,
                startPt: toLogicalCoords(e.clientX, e.clientY),
                startFontSize: textSize,
                startX: item.x,
                startY: item.y,
                startW: logicalW,
                startH: logicalH,
                startBoxWidth: item.boxWidth || null,
                startBoxHeight: item.boxHeight || null,
                startSize: Math.max(logicalW, logicalH),
                moved: false,
              };
            };
            const startEdgeResize = (e, edge) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.pointerId !== undefined) {
                try { containerRef.current?.setPointerCapture?.(e.pointerId); } catch {}
              }
              const box = e.currentTarget.parentElement?.getBoundingClientRect();
              const logicalW = box ? box.width / (scale * userZoom) : 240;
              const logicalH = box ? box.height / scale : 60;
              dragRef.current = {
                mode: 'resize-text-edge',
                itemId: item.id,
                edge,
                startPt: toLogicalCoords(e.clientX, e.clientY),
                startX: item.x,
                startY: item.y,
                startW: logicalW,
                startH: logicalH,
                startBoxWidth: item.boxWidth || null,
                startBoxHeight: item.boxHeight || null,
                startResizeMode: resizeMode,
                moved: false,
              };
            };

            const syncRichContent = () => {
              if (!richEditorRef.current) return;
              const rawHtml = richEditorRef.current.innerHTML;
              const plain = richEditorRef.current.innerText.replace(/\u200b/g, '');
              editingHtmlRef.current = rawHtml;
              setEditingText(plain);
              onLiveItemsChange?.(
                itemsRef.current.map((it) =>
                  it.id === item.id ? { ...it, text: plain, html: rawHtml } : it
                )
              );
            };

            return (
              <div
                key={item.id}
                ref={(el) => {
                  if (el) itemNodesRef.current.set(item.id, el);
                  else itemNodesRef.current.delete(item.id);
                }}
                data-board-item
                onPointerDown={(e) => {
                  const blankEl = e.target.closest?.('.bb-blank, .bb-error');
                  if (readOnly) {
                    if (!studentPointMode && (blankEl || (hideErrorsForStudent && e.currentTarget.querySelector('.bb-error')))) {
                      e.stopPropagation();
                    }
                    return;
                  }
                  if (isEditing) {
                    e.stopPropagation();
                    return;
                  }
                  if (blankEl) {
                    e.stopPropagation();
                    return;
                  }
                  handleItemPointerDown(e, item);
                }}
                onClick={(e) => {
                  const blankEl = e.target.closest?.('.bb-blank, .bb-error');
                  if (!blankEl) {
                    if (readOnly && !studentPointMode && hideErrorsForStudent && e.currentTarget.querySelector('.bb-error')) {
                      e.stopPropagation();
                      onStudentTapNonError?.();
                    }
                    return;
                  }
                  const blankId = blankEl.getAttribute('data-blank-id');
                  if (!blankId) return;
                  const isError = blankEl.classList.contains('bb-error');
                  if (readOnly && !studentPointMode) {
                    e.stopPropagation();
                    const sentenceContext = (e.currentTarget.textContent || '').trim();
                    onStudentTapBlank?.({
                      blankId,
                      itemId: item.id,
                      isError,
                      wrongWord: blankEl.getAttribute('data-wrong') || blankEl.textContent || '',
                      sentenceContext,
                    });
                    return;
                  }
                  if (!readOnly && !isEditing) {
                    e.stopPropagation();
                    const rect = blankEl.getBoundingClientRect();
                    const stageRect = stageRef.current?.getBoundingClientRect();
                    const lx = stageRect
                      ? (rect.left + rect.width / 2 - stageRect.left) / Math.max(0.1, scale)
                      : item.x + 80;
                    const ly = stageRect
                      ? (rect.bottom - stageRect.top) / Math.max(0.1, scale) + 10
                      : item.y + 60;
                    setActiveTeacherBlank({
                      blankId,
                      isError,
                      hint: blankEl.getAttribute('data-hint') || '',
                      x: lx,
                      y: ly,
                    });
                  }
                }}
                onDoubleClick={(e) => {
                  if (e.target.closest?.('.bb-blank, .bb-error')) return;
                  e.stopPropagation();
                  openEditorForItem(item);
                }}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  color: textColor,
                  fontFamily: textFontCss,
                  fontWeight: textWeight,
                  fontSize: `${textSize}px`,
                  textAlign: item.textAlign || 'left',
                  zIndex: (itemIndexMap.get(item.id) ?? 0) + 1,
                  opacity: item.opacity ?? 1,
                  mixBlendMode: item.blendMode || 'normal',
                  width:
                    resizeMode === 'auto-width'
                      ? 'max-content'
                      : `${item.boxWidth || 360}px`,
                  maxWidth: resizeMode === 'auto-width' ? '1600px' : undefined,
                  height:
                    resizeMode === 'fixed' && item.boxHeight
                      ? `${item.boxHeight}px`
                      : 'auto',
                }}
                className={`absolute px-3 py-1.5 leading-snug overflow-visible ${
                  !readOnly && tool === 'select' && !isEditing ? 'cursor-move' : ''
                } ${
                  isSingleSelected && !isEditing
                    ? 'border-2 border-[#0052FF] bg-[#0052FF]/[0.04]'
                    : isSelected && !isEditing
                    ? 'border border-[#0052FF]/60 bg-[#0052FF]/[0.03]'
                    : isEditing
                    ? 'border-2 border-[#0052FF] bg-transparent'
                    : ''
                }`}
              >
                {/* Interactive Edge Resize Strips + Corner Resize Handles + Bottom Icon-Only Control Panel */}
                {isSingleSelected && !isEditing && (
                  <>
                    <span
                      onPointerDown={(e) => startEdgeResize(e, 'w')}
                      className={`absolute ${eW}`}
                    />
                    <span
                      onPointerDown={(e) => startEdgeResize(e, 'e')}
                      className={`absolute ${eE}`}
                    />
                    <span
                      onPointerDown={(e) => startEdgeResize(e, 'n')}
                      className={`absolute ${eN}`}
                    />
                    <span
                      onPointerDown={(e) => startEdgeResize(e, 's')}
                      className={`absolute ${eS}`}
                    />
                    <span
                      onPointerDown={(e) => startResize(e, 'nw')}
                      className={`absolute ${vNW} cursor-nwse-resize z-20`}
                    />
                    <span
                      onPointerDown={(e) => startResize(e, 'ne')}
                      className={`absolute ${vNE} cursor-nesw-resize z-20`}
                    />
                    <span
                      onPointerDown={(e) => startResize(e, 'sw')}
                      className={`absolute ${vSW} cursor-nesw-resize z-20`}
                    />
                    <span
                      onPointerDown={(e) => startResize(e, 'se')}
                      className={`absolute ${vSE} cursor-nwse-resize z-20`}
                    />
                  </>
                )}

                {isEditing ? (
                  <div
                    ref={richEditorRef}
                    contentEditable
                    suppressContentEditableWarning
                    spellCheck={false}
                    data-placeholder="Ketik teks..."
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onInput={() => {
                      handleRichTextInput(richEditorRef.current);
                      syncRichContent();
                    }}
                    onBlur={() => {
                      commitInlineEdit();
                      if (tool === 'text') {
                        onRequestTool?.('select');
                      }
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
                        e.preventDefault();
                        commitInlineEdit();
                        if (tool === 'text') {
                          onRequestTool?.('select');
                        }
                        return;
                      }
                      handleRichTextKeyDown(e, richEditorRef.current, syncRichContent);
                    }}
                    className="bb-richtext outline-none min-w-[240px] leading-snug select-text cursor-text"
                  />
                ) : item.showGrammarRoles ? (
                  <div className="flex flex-col gap-2">
                    {analyzeSentenceRoles(item.text || '').map((lineSegs, lIdx) => {
                      const align = item.textAlign || 'left';
                      const justifyClass =
                        align === 'center'
                          ? 'justify-center'
                          : align === 'right'
                          ? 'justify-end'
                          : align === 'justify'
                          ? 'justify-between'
                          : 'justify-start';
                      const roleFontSize = Math.max(10, Math.round(textSize * 0.34));
                      const roleGap = Math.max(3, Math.round(textSize * 0.1));
                      return (
                        <div
                          key={lIdx}
                          className={`flex flex-wrap items-start gap-x-[0.3em] gap-y-2 ${justifyClass}`}
                        >
                          {lineSegs.map((seg, sIdx) =>
                            seg.role ? (
                              <span key={sIdx} className="inline-flex flex-col items-center">
                                <span className="border-b-2 border-[#16A34A] pb-[0.06em] leading-snug">
                                  {seg.text}
                                </span>
                                <span
                                  style={{
                                    fontSize: `${roleFontSize}px`,
                                    marginTop: `${roleGap}px`,
                                  }}
                                  className="font-sans font-bold text-[#15803D] leading-none whitespace-nowrap"
                                >
                                  {seg.role}
                                </span>
                              </span>
                            ) : (
                              <span key={sIdx} className="leading-snug">
                                {seg.text}
                              </span>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    className={`bb-richtext ${resizeMode === 'fixed' ? 'h-full overflow-hidden' : ''}`}
                    dangerouslySetInnerHTML={{
                      __html: hydrateRichHtmlWithBlanks(
                        item.html || plainTextToHtml(item.text),
                        blankStates,
                        { isTeacher: !readOnly, selfPeerId, hideErrorsForStudent }
                      ),
                    }}
                  />
                )}
              </div>
            );
          })}

        {/* Teacher Live Blank Feedback Popover + Grammar X-Ray */}
        {!readOnly && activeTeacherBlank && (() => {
          const ctx = findBlankContextInItems(items, activeTeacherBlank.blankId);
          const rawAnalysis = ctx
            ? analyzeBlankContext(ctx.sentence, ctx.hint || activeTeacherBlank.hint)
            : analyzeBlankContext('', activeTeacherBlank.hint);
          const analysis =
            ctx?.isError && ctx?.reason ? { ...rawAnalysis, reason: ctx.reason } : rawAnalysis;
          const st = blankStates?.[activeTeacherBlank.blankId] || {};
          const evalRes = st.value ? evaluateBlankAnswer(st.value, analysis) : null;
          const expectedText =
            analysis.expected?.length > 0
              ? analysis.expected
                  .map((v) => (v === '__DELETE__' ? 'Hapus kata ini' : v))
                  .join(' / ')
              : analysis.expectedVerbForm
              ? analysis.expectedVerbForm.toUpperCase()
              : '';
          const pos = getClampedFloatingPos(
            {
              x: activeTeacherBlank.x - 20,
              y: activeTeacherBlank.y - 44,
              bottom: activeTeacherBlank.y - 10,
              cx: activeTeacherBlank.x,
            },
            300,
            130
          );
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                transform: `translateX(-50%) scale(${pos.inv})`,
                transformOrigin: 'top center',
                zIndex: FLOATING_Z + 10,
              }}
              className="absolute bg-white shadow-[0_10px_30px_rgba(18,24,36,0.18)] rounded-xl p-2 flex flex-col gap-1.5 min-w-[236px] max-w-[300px]"
            >
              {(expectedText || analysis.reason) && (
                <div className="px-2 py-1.5 rounded-lg bg-[#F3F5F8] text-[11px] leading-snug space-y-0.5">
                  {expectedText && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#526075]">
                        {analysis.source === 'hint' && !ctx?.isError ? 'Kunci Guru:' : 'Saran AI:'}{' '}
                        <span className="font-bold text-[#0052FF]">{expectedText}</span>
                      </span>
                      {evalRes && evalRes.isCorrect !== null && (
                        <span
                          className={`font-bold ${
                            evalRes.isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {evalRes.isCorrect ? 'Cocok' : 'Belum tepat'}
                        </span>
                      )}
                    </div>
                  )}
                  {analysis.reason && (
                    <div className="text-[#526075] text-[10.5px]">{analysis.reason}</div>
                  )}
                </div>
              )}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onBlankFeedback?.(activeTeacherBlank.blankId, 'correct', analysis.reason);
                    setActiveTeacherBlank(null);
                  }}
                  className="flex-1 px-2.5 h-8 rounded-lg bg-[#059669]/12 text-[#047857] hover:bg-[#059669]/20 text-[12px] font-bold cursor-pointer whitespace-nowrap"
                >
                  Benar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBlankFeedback?.(activeTeacherBlank.blankId, 'retry', analysis.reason);
                    setActiveTeacherBlank(null);
                  }}
                  className="flex-1 px-2.5 h-8 rounded-lg bg-[#DC2626]/12 text-[#B91C1C] hover:bg-[#DC2626]/20 text-[12px] font-bold cursor-pointer whitespace-nowrap"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBlankFeedback?.(activeTeacherBlank.blankId, 'clear', '');
                    setActiveTeacherBlank(null);
                  }}
                  className="px-2.5 h-8 rounded-lg bg-black/5 text-[#526075] hover:bg-black/10 text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Kosongkan
                </button>
                {(ctx?.isError || activeTeacherBlank.isError) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (ctx?.item) {
                        const nextHtml = removeErrorMarkerFromHtml(
                          ctx.item.html || plainTextToHtml(ctx.item.text || ''),
                          activeTeacherBlank.blankId
                        );
                        onCommitItems(
                          itemsRef.current.map((it) =>
                            it.id === ctx.item.id ? { ...it, html: nextHtml } : it
                          )
                        );
                      }
                      setActiveTeacherBlank(null);
                    }}
                    className="px-2 h-8 rounded-lg bg-black/5 text-[#526075] hover:bg-black/10 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Abaikan
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Single Shape Interactive Resize Bounding Box (Rect / Ellipse / Triangle / Star) */}
        {!readOnly &&
          singleSelectedSvg &&
          singleSelectedSvg.type !== 'line' &&
          singleSelectedSvg.type !== 'arrow' &&
          !editingId && (() => {
            const shape = singleSelectedSvg;
            const startShapeResize = (e, handle) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.pointerId !== undefined) {
                try { containerRef.current?.setPointerCapture?.(e.pointerId); } catch {}
              }
              dragRef.current = {
                mode: 'resize-shape',
                itemId: shape.id,
                handle,
                startPt: toLogicalCoords(e.clientX, e.clientY),
                startX: shape.x,
                startY: shape.y,
                startW: shape.w,
                startH: shape.h,
                moved: false,
              };
            };
            return (
              <div
                style={{
                  left: `${shape.x}px`,
                  top: `${shape.y}px`,
                  width: `${shape.w}px`,
                  height: `${shape.h}px`,
                  zIndex: items.length + 30,
                }}
                className={`pointer-events-none absolute ${bboxBorder}`}
              >
                <span
                  onPointerDown={(e) => startShapeResize(e, 'w')}
                  className="pointer-events-auto absolute top-2 bottom-2 -left-1.5 w-3 cursor-ew-resize"
                />
                <span
                  onPointerDown={(e) => startShapeResize(e, 'e')}
                  className="pointer-events-auto absolute top-2 bottom-2 -right-1.5 w-3 cursor-ew-resize"
                />
                <span
                  onPointerDown={(e) => startShapeResize(e, 'n')}
                  className="pointer-events-auto absolute left-2 right-2 -top-1.5 h-3 cursor-ns-resize"
                />
                <span
                  onPointerDown={(e) => startShapeResize(e, 's')}
                  className="pointer-events-auto absolute left-2 right-2 -bottom-1.5 h-3 cursor-ns-resize"
                />
                <span
                  onPointerDown={(e) => startShapeResize(e, 'nw')}
                  className="pointer-events-auto absolute -top-2 -left-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[''] before:absolute before:-inset-4 cursor-nwse-resize"
                />
                <span
                  onPointerDown={(e) => startShapeResize(e, 'ne')}
                  className="pointer-events-auto absolute -top-2 -right-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[''] before:absolute before:-inset-4 cursor-nesw-resize"
                />
                <span
                  onPointerDown={(e) => startShapeResize(e, 'sw')}
                  className="pointer-events-auto absolute -bottom-2 -left-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[''] before:absolute before:-inset-4 cursor-nesw-resize"
                />
                <span
                  onPointerDown={(e) => startShapeResize(e, 'se')}
                  className="pointer-events-auto absolute -bottom-2 -right-2 w-4 h-4 bg-white border-2 border-[#0052FF] rounded-[3px] touch-none before:content-[''] before:absolute before:-inset-4 cursor-nwse-resize"
                />
              </div>
            );
          })()}

        {/* Single Line / Arrow Endpoint Handles */}
        {!readOnly &&
          singleSelectedSvg &&
          (singleSelectedSvg.type === 'line' || singleSelectedSvg.type === 'arrow') &&
          !editingId && (() => {
            const line = singleSelectedSvg;
            const b = getItemBounds(line, itemNodesRef.current);
            const startEndpointDrag = (e, endpoint) => {
              e.preventDefault();
              e.stopPropagation();
              dragRef.current = {
                mode: 'resize-line',
                itemId: line.id,
                endpoint,
                anchorX: endpoint === 'start' ? line.x2 : line.x1,
                anchorY: endpoint === 'start' ? line.y2 : line.y1,
                moved: false,
              };
            };
            return (
              <>
                <span
                  onPointerDown={(e) => startEndpointDrag(e, 'start')}
                  style={{
                    left: `${line.x1}px`,
                    top: `${line.y1}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: items.length + 30,
                  }}
                  className={`absolute ${lineVertexClass}`}
                />
                <span
                  onPointerDown={(e) => startEndpointDrag(e, 'end')}
                  style={{
                    left: `${line.x2}px`,
                    top: `${line.y2}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: items.length + 30,
                  }}
                  className={`absolute ${lineVertexClass}`}
                />
                {(() => {
                  const pos = getClampedFloatingPos(
                    b,
                    180,
                    showRecolorPalette ? 104 : 52
                  );
                  return (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        left: `${pos.x}px`,
                        top: `${pos.y}px`,
                        transform: `translateX(-50%) scale(${pos.inv})`,
                        transformOrigin: 'top center',
                        zIndex: FLOATING_Z,
                      }}
                      className="absolute flex flex-col items-center gap-1.5"
                    >
                  <div className="bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowRecolorPalette((v) => !v)}
                      title="Ganti Warna Garis"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                    >
                      <PaintBucketIcon size={17} active={showRecolorPalette} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const clone = { ...translateItem(line, 36, 36), id: makeItemId(line.type) };
                        onCommitItems([...itemsRef.current, clone]);
                        onSelectIds?.([clone.id]);
                      }}
                      title="Duplikat Garis"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                    >
                      <CopyIcon size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCommitItems(reconcileConnectedLines(itemsRef.current.filter((it) => it.id !== line.id), itemNodesRef.current));
                        onSelectIds?.([]);
                      }}
                      title="Hapus Garis"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#DC2626] hover:bg-red-50 cursor-pointer transition"
                    >
                      <TrashIcon size={17} />
                    </button>
                  </div>
                  {showRecolorPalette && (
                    <div className="bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1.5 flex items-center gap-1.5">
                      {TEXT_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onCommitItems(
                              itemsRef.current.map((it) =>
                                it.id === line.id ? { ...it, color: c.hex } : it
                              )
                            );
                            setShowRecolorPalette(false);
                          }}
                          style={{ backgroundColor: c.hex }}
                          className="w-6 h-6 rounded-full cursor-pointer hover:scale-110 transition"
                        />
                      ))}
                    </div>
                  )}
                </div>
                    );
                })()}
              </>
            );
          })()}

        {/* Unified Multi-Select / Group / Stroke Bounding Box */}
        {!readOnly && multiBounds && !editingId && (() => {
          const startMultiResize = (e, handle) => {
            e.preventDefault();
            e.stopPropagation();
            if (tool !== 'select') return;
            if (e.pointerId !== undefined) {
              try {
                containerRef.current?.setPointerCapture?.(e.pointerId);
              } catch {
                // ignore
              }
            }
            const pt = toLogicalCoords(e.clientX, e.clientY);
            const snapshotMap = new Map(
              selectedItemsList.map((it) => [it.id, it])
            );
            dragRef.current = {
              mode: 'resize-multi',
              handle,
              startPt: pt,
              startBounds: {
                x: multiBounds.x,
                y: multiBounds.y,
                w: multiBounds.w,
                h: multiBounds.h,
              },
              snapshotMap,
              moved: false,
            };
          };
          return (
          <>
            <div
              style={{
                left: `${multiBounds.x}px`,
                top: `${multiBounds.y}px`,
                width: `${multiBounds.w}px`,
                height: `${multiBounds.h}px`,
                zIndex: items.length + 30,
              }}
              className={`pointer-events-none absolute ${bboxBorder}`}
            >
              {/* Edge Resize Strips */}
              <span
                onPointerDown={(e) => startMultiResize(e, 'w')}
                className={`pointer-events-auto absolute ${eW}`}
              />
              <span
                onPointerDown={(e) => startMultiResize(e, 'e')}
                className={`pointer-events-auto absolute ${eE}`}
              />
              <span
                onPointerDown={(e) => startMultiResize(e, 'n')}
                className={`pointer-events-auto absolute ${eN}`}
              />
              <span
                onPointerDown={(e) => startMultiResize(e, 's')}
                className={`pointer-events-auto absolute ${eS}`}
              />
              {/* Corner Resize Handles */}
              <span
                onPointerDown={(e) => startMultiResize(e, 'nw')}
                className={`pointer-events-auto absolute ${vNW} cursor-nwse-resize z-20`}
              />
              <span
                onPointerDown={(e) => startMultiResize(e, 'ne')}
                className={`pointer-events-auto absolute ${vNE} cursor-nesw-resize z-20`}
              />
              <span
                onPointerDown={(e) => startMultiResize(e, 'sw')}
                className={`pointer-events-auto absolute ${vSW} cursor-nesw-resize z-20`}
              />
              <span
                onPointerDown={(e) => startMultiResize(e, 'se')}
                className={`pointer-events-auto absolute ${vSE} cursor-nwse-resize z-20`}
              />
              {allGrouped && (
                <span
                  style={{
                    transform: `scale(${1 / Math.max(0.25, scale * userZoom)})`,
                    transformOrigin: 'bottom left',
                  }}
                  className="absolute -top-7 left-0 px-2 py-0.5 rounded-md bg-[#0052FF] text-white text-[11px] font-bold whitespace-nowrap"
                >
                  Group
                </span>
              )}
            </div>

            {selectedItemsList.length > 1 && (() => {
              const pos = getClampedFloatingPos(multiBounds, 370, 52);
              return (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  transform: `translateX(-50%) scale(${pos.inv})`,
                  transformOrigin: 'top center',
                  zIndex: FLOATING_Z,
                }}
                className="absolute bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1 flex items-center gap-0.5"
              >
                {[
                  { mode: 'left', title: 'Rata Kiri', Icon: AlignLeftIcon },
                  { mode: 'center-h', title: 'Rata Tengah Horizontal', Icon: AlignCenterHIcon },
                  { mode: 'right', title: 'Rata Kanan', Icon: AlignRightIcon },
                ].map(({ mode, title, Icon }) => (
                  <button
                    key={mode}
                    type="button"
                    title={title}
                    aria-label={title}
                    onClick={() =>
                      onCommitItems(
                        alignItems(itemsRef.current, selectedIds, mode, itemNodesRef.current)
                      )
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                  >
                    <Icon size={16} />
                  </button>
                ))}
                <span className="w-px h-5 bg-black/10 mx-0.5" />
                {[
                  { mode: 'top', title: 'Rata Atas', Icon: AlignTopIcon },
                  { mode: 'center-v', title: 'Rata Tengah Vertikal', Icon: AlignCenterVIcon },
                  { mode: 'bottom', title: 'Rata Bawah', Icon: AlignBottomIcon },
                ].map(({ mode, title, Icon }) => (
                  <button
                    key={mode}
                    type="button"
                    title={title}
                    aria-label={title}
                    onClick={() =>
                      onCommitItems(
                        alignItems(itemsRef.current, selectedIds, mode, itemNodesRef.current)
                      )
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                  >
                    <Icon size={16} />
                  </button>
                ))}
                <span className="w-px h-5 bg-black/10 mx-0.5" />
                <button
                  type="button"
                  disabled={selectedItemsList.length < 3}
                  title="Distribusi Horizontal"
                  aria-label="Distribusi Horizontal"
                  onClick={() =>
                    onCommitItems(
                      distributeItems(itemsRef.current, selectedIds, 'h', itemNodesRef.current)
                    )
                  }
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
                >
                  <DistributeHIcon size={16} />
                </button>
                <button
                  type="button"
                  disabled={selectedItemsList.length < 3}
                  title="Distribusi Vertikal"
                  aria-label="Distribusi Vertikal"
                  onClick={() =>
                    onCommitItems(
                      distributeItems(itemsRef.current, selectedIds, 'v', itemNodesRef.current)
                    )
                  }
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
                >
                  <DistributeVIcon size={16} />
                </button>
                <span className="w-px h-5 bg-black/10 mx-0.5" />
                <button
                  type="button"
                  title={allGrouped ? 'Ungroup (Ctrl+Shift+G)' : 'Group (Ctrl+G)'}
                  aria-label={allGrouped ? 'Ungroup' : 'Group'}
                  onClick={() => {
                    const selectedSet = new Set(selectedIds);
                    if (allGrouped) {
                      onCommitItems(
                        itemsRef.current.map((it) => {
                          if (!selectedSet.has(it.id)) return it;
                          const { groupId: _removed, ...rest } = it;
                          return rest;
                        })
                      );
                    } else {
                      const newGroupId = makeItemId('grp');
                      onCommitItems(
                        itemsRef.current.map((it) =>
                          selectedSet.has(it.id) ? { ...it, groupId: newGroupId } : it
                        )
                      );
                    }
                  }}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition ${
                    allGrouped
                      ? 'bg-[#EEF4FF] text-[#0052FF]'
                      : 'text-[#121824] hover:bg-black/5'
                  }`}
                >
                  {allGrouped ? <UngroupIcon size={16} /> : <GroupIcon size={16} />}
                </button>
              </div>
              );
            })()}
          </>
          );
        })()}

        {/* Top-Level Clamped Floating Action Bars (Always On Top & Never Clipped) */}
        {!readOnly && singleSelectedText && (() => {
          const item = singleSelectedText;
          const b = getItemBounds(item, itemNodesRef.current);
          const pos = getClampedFloatingPos(b, 260, showRecolorPalette ? 104 : 52);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                transform: `translateX(-50%) scale(${pos.inv})`,
                transformOrigin: 'top center',
                zIndex: FLOATING_Z,
              }}
              className="absolute flex flex-col items-center gap-1.5"
            >
              <div className="bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditorForItem(item)}
                  title="Edit Teks"
                  aria-label="Edit Teks"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                >
                  <PencilIcon size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const rawHtml = item.html || plainTextToHtml(item.text || '');
                    const { html: nextHtml, errorCount } = applyGrammarErrorsToHtml(rawHtml);
                    if (errorCount > 0) {
                      onCommitItems(
                        itemsRef.current.map((it) =>
                          it.id === item.id ? { ...it, html: nextHtml } : it
                        )
                      );
                    }
                  }}
                  title="Cek Error Grammar (AI)"
                  aria-label="Cek Error Grammar (AI)"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#0052FF] hover:bg-[#0052FF]/10 cursor-pointer transition"
                >
                  <SparklesIcon size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowRecolorPalette((v) => !v)}
                  title="Ganti Warna Teks"
                  aria-label="Ganti Warna Teks"
                  className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition ${
                    showRecolorPalette
                      ? 'bg-[#0052FF]/10 text-[#0052FF]'
                      : 'text-[#121824] hover:bg-black/5'
                  }`}
                >
                  <PaintBucketIcon size={17} active={showRecolorPalette} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const clone = {
                      ...item,
                      id: makeItemId('text'),
                      x: Math.min(BOARD_WIDTH - 300, item.x + 36),
                      y: Math.min(BOARD_HEIGHT - 80, item.y + 36),
                    };
                    onCommitItems([...itemsRef.current, clone]);
                    onSelectIds?.([clone.id]);
                  }}
                  title="Duplikat Teks"
                  aria-label="Duplikat Teks"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                >
                  <CopyIcon size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCommitItems(
                      reconcileConnectedLines(
                        itemsRef.current.filter((it) => it.id !== item.id),
                        itemNodesRef.current
                      )
                    );
                    onSelectIds?.([]);
                  }}
                  title="Hapus Teks"
                  aria-label="Hapus Teks"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#DC2626] hover:bg-red-50 cursor-pointer transition"
                >
                  <TrashIcon size={17} />
                </button>
              </div>
              {showRecolorPalette && (
                <div className="bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1.5 flex items-center gap-1.5">
                  {TEXT_COLORS.map((c) => {
                    const activeColor = (item.color || '#121824') === c.hex;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        aria-label={c.label}
                        onClick={() => {
                          onCommitItems(
                            itemsRef.current.map((it) =>
                              it.id === item.id ? { ...it, color: c.hex } : it
                            )
                          );
                          setShowRecolorPalette(false);
                        }}
                        style={{ backgroundColor: c.hex }}
                        className={`w-6 h-6 rounded-full cursor-pointer transition ${
                          activeColor ? 'ring-2 ring-offset-2 ring-[#0052FF]' : 'hover:scale-110'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {!readOnly && singleSelectedImage && (() => {
          const item = singleSelectedImage;
          const b = getItemBounds(item, itemNodesRef.current);
          const pos = getClampedFloatingPos(b, 112, 52);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                transform: `translateX(-50%) scale(${pos.inv})`,
                transformOrigin: 'top center',
                zIndex: FLOATING_Z,
              }}
              className="absolute"
            >
              <div className="bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const clone = {
                      ...item,
                      id: makeItemId('img'),
                      x: Math.min(BOARD_WIDTH - (item.width || 200), item.x + 36),
                      y: Math.min(BOARD_HEIGHT - (item.height || 150), item.y + 36),
                    };
                    onCommitItems([...itemsRef.current, clone]);
                    onSelectIds?.([clone.id]);
                  }}
                  title="Duplikat Gambar"
                  aria-label="Duplikat Gambar"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                >
                  <CopyIcon size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCommitItems(
                      reconcileConnectedLines(
                        itemsRef.current.filter((it) => it.id !== item.id),
                        itemNodesRef.current
                      )
                    );
                    onSelectIds?.([]);
                  }}
                  title="Hapus Gambar"
                  aria-label="Hapus Gambar"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#DC2626] hover:bg-red-50 cursor-pointer transition"
                >
                  <TrashIcon size={17} />
                </button>
              </div>
            </div>
          );
        })()}

        {!readOnly &&
          singleSelectedSvg &&
          singleSelectedSvg.type !== 'line' &&
          singleSelectedSvg.type !== 'arrow' &&
          !editingId && (() => {
            const shape = singleSelectedSvg;
            const b = getItemBounds(shape, itemNodesRef.current);
            const pos = getClampedFloatingPos(b, 180, showRecolorPalette ? 104 : 52);
            return (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  transform: `translateX(-50%) scale(${pos.inv})`,
                  transformOrigin: 'top center',
                  zIndex: FLOATING_Z,
                }}
                className="absolute flex flex-col items-center gap-1.5"
              >
                <div className="bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowRecolorPalette((v) => !v)}
                    title="Ganti Warna Shape"
                    aria-label="Ganti Warna Shape"
                    className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition ${
                      showRecolorPalette
                        ? 'bg-[#0052FF]/10 text-[#0052FF]'
                        : 'text-[#121824] hover:bg-black/5'
                    }`}
                  >
                    <PaintBucketIcon size={17} active={showRecolorPalette} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const clone = {
                        ...shape,
                        id: makeItemId(shape.type),
                        x: Math.min(BOARD_WIDTH - shape.w, shape.x + 36),
                        y: Math.min(BOARD_HEIGHT - shape.h, shape.y + 36),
                      };
                      onCommitItems([...itemsRef.current, clone]);
                      onSelectIds?.([clone.id]);
                    }}
                    title="Duplikat Shape"
                    aria-label="Duplikat Shape"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[#121824] hover:bg-black/5 cursor-pointer transition"
                  >
                    <CopyIcon size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCommitItems(
                        reconcileConnectedLines(
                          itemsRef.current.filter((it) => it.id !== shape.id),
                          itemNodesRef.current
                        )
                      );
                      onSelectIds?.([]);
                    }}
                    title="Hapus Shape"
                    aria-label="Hapus Shape"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[#DC2626] hover:bg-red-50 cursor-pointer transition"
                  >
                    <TrashIcon size={17} />
                  </button>
                </div>
                {showRecolorPalette && (
                  <div className="bg-white shadow-[0_8px_24px_rgba(18,24,36,0.16)] rounded-xl p-1.5 flex items-center gap-1.5">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        aria-label={c.label}
                        onClick={() => {
                          onCommitItems(
                            itemsRef.current.map((it) =>
                              it.id === shape.id ? { ...it, color: c.hex, bg: `${c.hex}1A` } : it
                            )
                          );
                          setShowRecolorPalette(false);
                        }}
                        style={{ backgroundColor: c.hex }}
                        className="w-6 h-6 rounded-full cursor-pointer hover:scale-110 transition"
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

        {/* Layer 4: Live Teacher Laser Pointer + Smooth Red Tapered Trail */}
        {laserTrail.length >= 2 && (
          <svg
            viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
            className="pointer-events-none absolute inset-0 w-full h-full z-30"
            style={{ filter: 'drop-shadow(0 0 6px rgba(255, 45, 45, 0.65))' }}
          >
            {laserTrail.slice(1).map((pt, idx) => {
              const prev = laserTrail[idx];
              const next = laserTrail[idx + 2];
              const startX = idx === 0 ? prev.x : (laserTrail[idx - 1].x + prev.x) / 2;
              const startY = idx === 0 ? prev.y : (laserTrail[idx - 1].y + prev.y) / 2;
              const endX = next ? (prev.x + pt.x) / 2 : pt.x;
              const endY = next ? (prev.y + pt.y) / 2 : pt.y;
              const progress = (idx + 1) / Math.max(1, laserTrail.length - 1);
              const strokeWidth = 2 + progress * 9;
              const opacity = 0.08 + progress * 0.78;
              const d = `M ${startX} ${startY} Q ${prev.x} ${prev.y} ${endX} ${endY}`;
              return (
                <path
                  key={`${pt.ts}-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#FF2D2D"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity={opacity}
                />
              );
            })}
          </svg>
        )}

        {laserPoint && (
          <div
            style={{
              left: `${laserPoint.x}px`,
              top: `${laserPoint.y}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute z-30"
          >
            <div className="w-7 h-7 rounded-full bg-[#FF2D2D]/25 flex items-center justify-center">
              <div className="w-3.5 h-3.5 rounded-full bg-[#FF2D2D] shadow-[0_0_18px_#FF2D2D]" />
            </div>
          </div>
        )}

        {/* Optical Magnifier Lens (Teacher Hold Z + Scroll, synced live to Student) */}
        {(() => {
          const activeLens = !readOnly
            ? magnifierActive && cursorBoardPt
              ? { x: cursorBoardPt.x, y: cursorBoardPt.y, zoom: magnifierZoom }
              : null
            : magnifierState;
          if (!activeLens) return null;
          return (
            <MagnifierLens
              point={{ x: activeLens.x, y: activeLens.y }}
              zoom={activeLens.zoom || 2.2}
              stageScale={scale}
              items={items}
              boardTheme={boardTheme}
              showGrid={showGrid}
              blankStates={blankStates}
              selfPeerId={selfPeerId}
            />
          );
        })()}

        {/* Student Pointing Indicators */}
        {studentPointers.map((sp) => (
          <div
            key={sp.peerId}
            style={{
              left: `${sp.x}px`,
              top: `${sp.y}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute z-30 flex items-center"
          >
            <div className="relative flex items-center justify-center">
              <span
                className="absolute w-12 h-12 rounded-full animate-ping"
                style={{ backgroundColor: /^#[0-9a-f]{6}$/i.test(sp.color || '') ? `${sp.color}40` : '#0052FF40' }}
              />
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: /^#[0-9a-f]{6}$/i.test(sp.color || '') ? `${sp.color}33` : '#0052FF33',
                  border: `2px solid ${/^#[0-9a-f]{6}$/i.test(sp.color || '') ? sp.color : '#0052FF'}`,
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: /^#[0-9a-f]{6}$/i.test(sp.color || '') ? sp.color : '#0052FF' }}
                />
              </span>
            </div>
            <span
              className="ml-2.5 px-2.5 py-1 rounded-lg text-white text-[14px] font-bold shadow-md whitespace-nowrap"
              style={{ backgroundColor: /^#[0-9a-f]{6}$/i.test(sp.color || '') ? sp.color : '#0052FF' }}
            >
              {sp.name}
            </span>
          </div>
        ))}
        </div>
      </div>

      {/* Zoom Reset Pill (appears when zoomed in on Student or Teacher Mobile) */}
      {userZoom > 1.05 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setUserZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="absolute bottom-16 left-3 z-40 h-8 px-3 rounded-full bg-white/95 shadow-[0_6px_20px_rgba(18,24,36,0.16)] text-[12px] font-bold text-[#121824] flex items-center gap-1.5 cursor-pointer"
        >
          <span className="font-mono text-[#0052FF]">{userZoom.toFixed(1)}x</span>
          <span>• Reset</span>
        </button>
      )}

      {/* Floating Inline Text-Selection Recolor Bar */}
      {!readOnly && selectionToolbar && editingId && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          style={{
            left: `${selectionToolbar.x}px`,
            top: `${selectionToolbar.y}px`,
            transform:
              selectionToolbar.placement === 'top'
                ? 'translate(-50%, -100%)'
                : 'translate(-50%, 0)',
          }}
          className="fixed z-50 bg-white shadow-[0_8px_28px_rgba(18,24,36,0.16)] rounded-xl px-2 py-1.5 flex items-center gap-1.5"
        >
          {TEXT_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              title={c.label}
              aria-label={c.label}
              onClick={() => {
                document.execCommand('styleWithCSS', false, true);
                document.execCommand('foreColor', false, c.hex);
                if (richEditorRef.current) {
                  const rawHtml = richEditorRef.current.innerHTML;
                  const plain = richEditorRef.current.innerText.replace(/\u200b/g, '');
                  editingHtmlRef.current = rawHtml;
                  setEditingText(plain);
                  onLiveItemsChange?.(
                    itemsRef.current.map((it) =>
                      it.id === editingId ? { ...it, text: plain, html: rawHtml } : it
                    )
                  );
                }
              }}
              style={{ backgroundColor: c.hex }}
              className="w-6 h-6 rounded-full cursor-pointer hover:scale-110 transition"
            />
          ))}
        </div>
      )}
    </div>
  );
}
