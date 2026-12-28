import windowsLogo from './windows.svg';
import androidLogo from './android.svg';
import { useMemo, useState } from 'react';
import BoardStage from './BoardStage';
import {
  DownloadIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  MicIcon,
  TypeIcon,
  PenToolIcon,
  HighlighterIcon,
  EraserIcon,
  ZoomInIcon,
  MousePointerIcon,
  HandIcon,
  PointerFingerIcon,
  CheckIcon,
  UsersIcon,
  RecordCircleIcon,
  PlusIcon,
  UndoIcon,
  RedoIcon,
  SlidersIcon,
  MessageSquareIcon,
  BarChartIcon,
  SparklesIcon,
  SquareIcon,
  TextAlignLeftIcon,
  TextAlignCenterIcon,
} from './icons';

const PREVIEW_TABS = [
  { id: 'grammar', label: 'Bedah Kalimat' },
  { id: 'focus', label: 'Magnifier & Laser' },
  { id: 'poll', label: 'Pilihan Ganda' },
  { id: 'blank', label: 'Placeholder (...)' },
];

const DEMO_SLIDES = {
  grammar: {
    id: 'demo-grammar',
    title: 'Halaman 1',
    items: [
      {
        id: 't-grammar-title',
        type: 'text',
        x: 260,
        y: 250,
        width: 1400,
        text: 'Bedah Struktur Kalimat Bahasa Inggris',
        fontSize: 32,
        fontWeight: 600,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 't-grammar-main',
        type: 'text',
        x: 260,
        y: 360,
        width: 1420,
        text: 'My uncle is a doctor since 2027',
        fontSize: 68,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
        showGrammarRoles: true,
      },
      {
        id: 't-grammar-note',
        type: 'text',
        x: 260,
        y: 660,
        width: 1300,
        text: 'Fungsi kata tampil otomatis agar siswa langsung paham pola grammar.',
        fontSize: 28,
        fontWeight: 500,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
    ],
  },
  focus: {
    id: 'demo-focus',
    title: 'Halaman 2',
    items: [
      {
        id: 't-focus-title',
        type: 'text',
        x: 260,
        y: 260,
        width: 1380,
        text: 'Simple Present Tense',
        fontSize: 56,
        fontWeight: 800,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 't-focus-formula',
        type: 'text',
        x: 260,
        y: 440,
        width: 1420,
        text: 'Subject + Verb 1 (s/es) + Object',
        fontSize: 52,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#0052FF',
        role: 'subject',
        textAlign: 'left',
      },
      {
        id: 't-focus-ex',
        type: 'text',
        x: 260,
        y: 620,
        width: 1360,
        text: 'Contoh: She teaches English every morning.',
        fontSize: 34,
        fontWeight: 500,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
    ],
  },
  poll: {
    id: 'demo-poll',
    title: 'Halaman 3',
    items: [
      {
        id: 't-poll-title',
        type: 'text',
        x: 220,
        y: 280,
        width: 960,
        text: 'Latihan Cepat: Present Simple',
        fontSize: 48,
        fontWeight: 800,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 't-poll-sub',
        type: 'text',
        x: 220,
        y: 420,
        width: 920,
        text: 'Pilih kalimat dengan kata kerja yang tepat untuk subject tunggal.',
        fontSize: 32,
        fontWeight: 500,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
    ],
  },
  blank: {
    id: 'demo-blank',
    title: 'Halaman 4',
    items: [
      {
        id: 't-blank-title',
        type: 'text',
        x: 260,
        y: 270,
        width: 1320,
        text: 'Lengkapi Kalimat Berikut:',
        fontSize: 36,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 't-blank-main',
        type: 'text',
        x: 260,
        y: 410,
        width: 1420,
        text: 'She has lived in Jakarta ...',
        html: 'She has lived in Jakarta <span class="bb-blank" data-blank-id="b-correct">......</span>',
        fontSize: 64,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 't-blank-sub',
        type: 'text',
        x: 260,
        y: 630,
        width: 1300,
        text: 'Siswa dapat mengetik langsung jawaban pada kolom isian di papan.',
        fontSize: 28,
        fontWeight: 500,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
    ],
  },
};

const DEMO_BLANK_STATES = {
  'b-correct': {
    value: 'for 5 years',
    status: 'correct',
    updatedByName: 'Alesha',
  },
  'b-wrong': {
    value: 'goed',
    status: 'retry',
    updatedByName: 'Raka',
  },
};

const DUAL_META = {
  isian: {
    title: 'Isian Siswa — Benar & Salah',
    subtitle: 'Siswa mengisi soal langsung di papan, guru verifikasi seketika',
  },
  mindmap: {
    title: 'Shape, Garis & Mindmap',
    subtitle: 'Bagan materi terstruktur dengan bentuk dan konektor lengkung',
  },
  formatting: {
    title: 'Formatting Teks & Bedah Kalimat',
    subtitle: 'Tipografi Sans, Serif, Mono, alignment, & peran kata otomatis',
  },
  magnifier: {
    title: 'Magnifier & Laser Merah',
    subtitle: 'Perbesar detail materi yang tersinkronisasi ke layar siswa',
  },
  poll: {
    title: 'Pilihan Ganda Real-Time',
    subtitle: 'Jajak pendapat kelas langsung tampil di papan guru & siswa',
  },
};

const DUAL_SLIDES = {
  isian: {
    id: 'dual-isian',
    title: 'Halaman 1',
    items: [
      {
        id: 'd-isian-title',
        type: 'text',
        x: 220,
        y: 200,
        width: 1400,
        text: 'Latihan Interaktif: Lengkapi Kalimat Berikut',
        fontSize: 34,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 'd-isian-1',
        type: 'text',
        x: 220,
        y: 340,
        width: 1480,
        text: '1. She has lived in Jakarta ...',
        html: '1. She has lived in Jakarta <span class="bb-blank" data-blank-id="b-correct">......</span>',
        fontSize: 56,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 'd-isian-2',
        type: 'text',
        x: 220,
        y: 540,
        width: 1480,
        text: '2. Yesterday, he ... to school.',
        html: '2. Yesterday, he <span class="bb-blank" data-blank-id="b-wrong">......</span> to school.',
        fontSize: 56,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 'd-isian-note',
        type: 'text',
        x: 220,
        y: 740,
        width: 1400,
        text: 'Jawaban benar ditandai hijau, jawaban perlu diperbaiki ditandai merah.',
        fontSize: 28,
        fontWeight: 500,
        fontFamily: 'sans',
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
    ],
  },
  mindmap: {
    id: 'dual-mindmap',
    title: 'Halaman 2',
    items: [
      {
        id: 'mm-root-box',
        type: 'rect',
        x: 200,
        y: 450,
        w: 380,
        h: 150,
        borderRadius: 24,
        fillColor: '#0052FF',
        fillEnabled: true,
        strokeEnabled: false,
      },
      {
        id: 'mm-root-txt',
        type: 'text',
        x: 230,
        y: 495,
        width: 320,
        text: 'English Tenses',
        fontSize: 42,
        fontWeight: 800,
        fontFamily: 'sans',
        color: '#FFFFFF',
        role: 'neutral',
        textAlign: 'center',
      },
      {
        id: 'mm-arr-1',
        type: 'arrow',
        x1: 585,
        y1: 500,
        x2: 860,
        y2: 270,
        curved: true,
        color: '#0052FF',
        strokeWidth: 5,
        arrowSize: 20,
      },
      {
        id: 'mm-arr-2',
        type: 'arrow',
        x1: 585,
        y1: 525,
        x2: 860,
        y2: 525,
        curved: false,
        color: '#D97706',
        strokeWidth: 5,
        arrowSize: 20,
      },
      {
        id: 'mm-arr-3',
        type: 'arrow',
        x1: 585,
        y1: 550,
        x2: 860,
        y2: 780,
        curved: true,
        color: '#059669',
        strokeWidth: 5,
        arrowSize: 20,
      },
      {
        id: 'mm-b1-box',
        type: 'rect',
        x: 875,
        y: 195,
        w: 790,
        h: 150,
        borderRadius: 22,
        fillColor: '#EEF4FF',
        fillEnabled: true,
        color: '#0052FF',
        strokeWidth: 3,
      },
      {
        id: 'mm-b1-txt',
        type: 'text',
        x: 910,
        y: 225,
        width: 720,
        text: 'Present Simple — S + V1 (s/es)\nContoh: She teaches English daily.',
        fontSize: 32,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 'mm-b2-box',
        type: 'rect',
        x: 875,
        y: 450,
        w: 790,
        h: 150,
        borderRadius: 22,
        fillColor: '#FEF3C7',
        fillEnabled: true,
        color: '#D97706',
        strokeWidth: 3,
      },
      {
        id: 'mm-b2-txt',
        type: 'text',
        x: 910,
        y: 480,
        width: 720,
        text: 'Past Simple — S + V2\nContoh: He went to Jakarta yesterday.',
        fontSize: 32,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 'mm-b3-box',
        type: 'rect',
        x: 875,
        y: 705,
        w: 790,
        h: 150,
        borderRadius: 22,
        fillColor: '#ECFDF5',
        fillEnabled: true,
        color: '#059669',
        strokeWidth: 3,
      },
      {
        id: 'mm-b3-txt',
        type: 'text',
        x: 910,
        y: 735,
        width: 720,
        text: 'Future Tense — S + will + V1\nContoh: We will start at 8 AM.',
        fontSize: 32,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
    ],
  },
  formatting: {
    id: 'dual-formatting',
    title: 'Halaman 3',
    items: [
      {
        id: 'fmt-h1',
        type: 'text',
        x: 240,
        y: 210,
        width: 1440,
        text: 'Formatting Teks & Bedah Kalimat',
        fontSize: 56,
        fontWeight: 800,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 'fmt-serif',
        type: 'text',
        x: 240,
        y: 320,
        width: 1440,
        text: '"Practice makes progress every single day."',
        fontSize: 40,
        fontWeight: 500,
        fontFamily: 'serif',
        italic: true,
        color: '#526075',
        role: 'neutral',
        textAlign: 'left',
      },
      {
        id: 'fmt-mono',
        type: 'text',
        x: 240,
        y: 420,
        width: 1440,
        text: 'Rumus: Subject + Helper (Be) + Noun + Adverb of Time',
        fontSize: 34,
        fontWeight: 600,
        fontFamily: 'mono',
        color: '#0052FF',
        role: 'subject',
        textAlign: 'left',
      },
      {
        id: 'fmt-grammar',
        type: 'text',
        x: 240,
        y: 540,
        width: 1440,
        text: 'My uncle is a doctor since 2027',
        fontSize: 64,
        fontWeight: 700,
        fontFamily: 'sans',
        color: '#121824',
        role: 'neutral',
        textAlign: 'left',
        showGrammarRoles: true,
      },
    ],
  },
  magnifier: DEMO_SLIDES.focus,
  poll: DEMO_SLIDES.poll,
};

const DEMO_STUDENT_POINTERS = [
  {
    peerId: 's1',
    name: 'Alesha',
    x: 1180,
    y: 520,
  },
];

function QuickPollOverlay({ compact = false }) {
  return (
    <div
      className={`bg-white text-[#121824] rounded-2xl shadow-[0_14px_36px_rgba(18,24,36,0.28)] ${
        compact ? 'w-[170px] p-2.5 space-y-1.5' : 'w-[220px] sm:w-[250px] p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`font-bold uppercase tracking-[0.06em] text-[#0052FF] ${
            compact ? 'text-[8px]' : 'text-[10px]'
          }`}
        >
          Pilihan Ganda
        </span>
        <span
          className={`font-mono font-semibold text-[#526075] ${
            compact ? 'text-[8px]' : 'text-[10px]'
          }`}
        >
          14 suara
        </span>
      </div>

      <p
        className={`font-bold text-[#121824] leading-snug ${
          compact ? 'text-[9.5px]' : 'text-[12px]'
        }`}
      >
        Which sentence is correct?
      </p>

      <div className="space-y-1.5">
        <div className="bg-[#F4F7FA] rounded-lg px-2 py-1 flex items-center justify-between gap-2">
          <span className={`font-medium text-[#526075] truncate ${compact ? 'text-[8.5px]' : 'text-[11px]'}`}>
            A. She go to school
          </span>
          <span className={`font-mono font-bold text-[#526075] shrink-0 ${compact ? 'text-[8px]' : 'text-[10px]'}`}>
            14%
          </span>
        </div>

        <div className="bg-[#EEF4FF] rounded-lg px-2 py-1 flex items-center justify-between gap-2">
          <span className={`font-bold text-[#0052FF] truncate ${compact ? 'text-[8.5px]' : 'text-[11px]'}`}>
            B. She goes to school
          </span>
          <span className={`font-mono font-bold text-[#0052FF] shrink-0 ${compact ? 'text-[8px]' : 'text-[10px]'}`}>
            86%
          </span>
        </div>
      </div>
    </div>
  );
}

const CAPTURE_COMBINED_SLIDE = {
  id: 'capture-placeholder',
  title: 'Halaman 4',
  items: [
    {
      id: 'c-title',
      type: 'text',
      x: 240,
      y: 220,
      width: 1400,
      text: 'Bedah Kalimat & Latihan Isi Bagian Kosong',
      fontSize: 30,
      fontWeight: 600,
      fontFamily: 'sans',
      color: '#526075',
      role: 'neutral',
      textAlign: 'left',
    },
    {
      id: 'c-grammar',
      type: 'text',
      x: 240,
      y: 310,
      width: 1440,
      text: 'My uncle is a doctor since 2027',
      fontSize: 64,
      fontWeight: 700,
      fontFamily: 'sans',
      color: '#121824',
      role: 'neutral',
      textAlign: 'left',
      showGrammarRoles: true,
    },
    {
      id: 't-blank-main',
      type: 'text',
      x: 240,
      y: 610,
      width: 1420,
      text: 'She has lived in Jakarta ...',
      fontSize: 58,
      fontWeight: 700,
      fontFamily: 'sans',
      color: '#121824',
      role: 'neutral',
      textAlign: 'left',
    },
  ],
};

export default function DownloadPage({ onNavigate, accountMenu }) {
  const [activeTab, setActiveTab] = useState('grammar');
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const captureMode = params ? params.get('capture') : null;
  const dualMode = params ? params.get('dual') : null;

  const boardProps = useMemo(() => {
    return {
      slide: DEMO_SLIDES[activeTab] || DEMO_SLIDES.grammar,
      boardTheme: 'light',
      showGrid: true,
      readOnly: true,
      edgeToEdge: true,
      tool: 'select',
      selectedIds: [],
      laserPoint: activeTab === 'focus' ? { x: 640, y: 470 } : null,
      magnifierState: activeTab === 'focus' ? { x: 860, y: 470, zoom: 2.2 } : null,
      studentPointers: activeTab === 'blank' ? DEMO_STUDENT_POINTERS : [],
      blankStates: activeTab === 'blank' ? DEMO_BLANK_STATES : {},
      selfPeerId: 'demo-student',
    };
  }, [activeTab]);

  if (dualMode && DUAL_SLIDES[dualMode]) {
    const meta = DUAL_META[dualMode] || DUAL_META.isian;
    const slide = DUAL_SLIDES[dualMode];
    const showProps = dualMode === 'formatting' || dualMode === 'isian';
    const isMagnifier = dualMode === 'magnifier';
    const isPoll = dualMode === 'poll';
    const isIsian = dualMode === 'isian';

    const sharedBoardProps = {
      slide,
      boardTheme: 'light',
      showGrid: true,
      readOnly: true,
      edgeToEdge: true,
      tool: 'select',
      selectedIds: [],
      laserPoint: isMagnifier ? { x: 640, y: 470 } : null,
      magnifierState: isMagnifier ? { x: 860, y: 470, zoom: 2.2 } : null,
      studentPointers: isIsian ? [{ peerId: 's1', name: 'Alesha', x: 1180, y: 450 }] : [],
      blankStates: isIsian ? DEMO_BLANK_STATES : {},
      selfPeerId: 'demo-student',
    };

    return (
      <div className="w-screen h-screen bg-[#F4F7FA] p-5 flex flex-col justify-between gap-3.5 overflow-hidden select-none">
        {/* Top Editorial Header */}
        <div className="flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/logomark.svg" alt="Belajar Bareng" className="w-8 h-8 object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="text-[18px] font-extrabold tracking-[-0.02em] text-[#121824] leading-tight truncate">
                {meta.title}
              </h1>
              <p className="text-[12px] font-medium text-[#526075] truncate">{meta.subtitle}</p>
            </div>
          </div>
          <span className="font-mono text-[12px] font-semibold text-[#526075] whitespace-nowrap shrink-0">
            bbkavio.vercel.app
          </span>
        </div>

        {/* Top Screen: Layar Guru */}
        <div className="flex-1 min-h-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-1 shrink-0">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#0052FF]">
              LAYAR GURU
            </span>
            <span className="text-[11px] font-semibold text-[#526075]">
              Kontrol Papan Penuh
            </span>
          </div>

          <div className="flex-1 min-h-0 rounded-[18px] bg-white shadow-[0_14px_36px_rgba(18,24,36,0.10)] overflow-hidden relative">
            <BoardStage {...sharedBoardProps} />

            {/* Teacher Top-Left Pill */}
            <div className="absolute top-3 left-3 flex items-center gap-2 z-20">
              <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-[0_6px_18px_rgba(18,24,36,0.12)] inline-flex items-center gap-2.5">
                <img src="/logomark.svg" alt="Belajar Bareng" className="w-4 h-4 object-contain" />
                <span className="font-mono text-[11px] font-bold text-[#121824]">KAV-204</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#526075]">
                  <UsersIcon size={12} />
                  <span>14</span>
                </span>
                <span className="font-mono text-[11px] text-[#526075]">24:10</span>
              </div>
              <div className="bg-white rounded-xl px-2 py-1.5 shadow-[0_6px_18px_rgba(18,24,36,0.12)] inline-flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-[#121824]">1/4</span>
                <span className="w-5 h-5 rounded-md bg-[#F4F7FA] text-[#121824] flex items-center justify-center">
                  <PlusIcon size={11} />
                </span>
              </div>
            </div>

            {/* Teacher Panel Properties */}
            {showProps && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-white rounded-xl px-2.5 py-1 shadow-[0_8px_22px_rgba(18,24,36,0.14)] flex items-center gap-1 text-[10.5px] font-bold text-[#121824]">
                <span className="px-1.5 py-0.5 rounded-md text-[#526075]">H1</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#0052FF] text-white">H3</span>
                <span className="px-1.5 py-0.5 rounded-md text-[#526075]">P</span>
                <span className="w-px h-3.5 bg-[#E2E8F0] mx-0.5" />
                <span className="px-1.5 py-0.5 rounded-md bg-[#F4F7FA]">Sans</span>
                <span className="px-1.5 py-0.5 rounded-md text-[#526075]">Serif</span>
                <span className="px-1.5 py-0.5 rounded-md text-[#526075] font-mono">Mono</span>
                <span className="w-px h-3.5 bg-[#E2E8F0] mx-0.5" />
                <span className="px-1 font-mono">64</span>
                <span className="w-6 h-6 rounded-md bg-[#F4F7FA] flex items-center justify-center">
                  <TextAlignLeftIcon size={11} />
                </span>
              </div>
            )}

            {/* Teacher Top-Right Pill */}
            <div className="absolute top-3 right-3 z-20 bg-white rounded-xl p-1 shadow-[0_6px_18px_rgba(18,24,36,0.12)] inline-flex items-center gap-1">
              <span className="w-7 h-7 rounded-lg bg-[#059669] text-white flex items-center justify-center">
                <MicIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <UsersIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <BarChartIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <MessageSquareIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#DC2626] flex items-center justify-center">
                <RecordCircleIcon size={13} />
              </span>
            </div>

            {isPoll && (
              <div className="absolute right-6 top-16 z-20">
                <QuickPollOverlay />
              </div>
            )}

            {/* Teacher Bottom Toolbar */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-white rounded-2xl px-2.5 py-1.5 shadow-[0_8px_24px_rgba(18,24,36,0.14)] inline-flex items-center gap-1">
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <UndoIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <RedoIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <MousePointerIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg bg-[#0052FF] text-white flex items-center justify-center">
                <TypeIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <PenToolIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <HighlighterIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <SquareIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <EraserIcon size={13} />
              </span>
              <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                <SparklesIcon size={13} />
              </span>
              <div className="pl-1.5 flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-[#121824]" />
                <span className="w-3 h-3 rounded-full bg-[#0052FF]" />
                <span className="w-3 h-3 rounded-full bg-[#DC2626]" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Screen: Layar Siswa */}
        <div className="flex-1 min-h-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-1 shrink-0">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#121824]">
              LAYAR SISWA
            </span>
            <span className="text-[11px] font-semibold text-[#526075]">
              Sinkron Real-Time Tanpa Kamera
            </span>
          </div>

          <div className="flex-1 min-h-0 rounded-[18px] bg-white shadow-[0_14px_36px_rgba(18,24,36,0.10)] overflow-hidden relative">
            <BoardStage {...sharedBoardProps} />

            {/* Student Top-Left Pill */}
            <div className="absolute top-3 left-3 z-20 bg-white rounded-xl px-3 py-1.5 shadow-[0_6px_18px_rgba(18,24,36,0.12)] inline-flex items-center gap-2.5">
              <img src="/logomark.svg" alt="Belajar Bareng" className="w-4 h-4 object-contain" />
              <span className="font-mono text-[11px] font-bold text-[#121824]">KAV-204</span>
              <span className="text-[11px] font-semibold text-[#526075]">Hal 1/4</span>
            </div>

            {isPoll && (
              <div className="absolute right-16 top-14 z-20">
                <QuickPollOverlay />
              </div>
            )}

            {/* Student Right-Side Floating Controls */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2">
              <span className="w-9 h-9 rounded-full bg-white text-[#121824] shadow-[0_6px_18px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <DownloadIcon size={15} />
              </span>
              <span
                className={`w-9 h-9 rounded-full shadow-[0_6px_18px_rgba(18,24,36,0.16)] flex items-center justify-center ${
                  isIsian ? 'bg-[#0052FF] text-white' : 'bg-white text-[#121824]'
                }`}
              >
                <PointerFingerIcon size={15} />
              </span>
              <span className="w-9 h-9 rounded-full bg-white text-[#121824] shadow-[0_6px_18px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <HandIcon size={15} />
              </span>
              <span className="w-9 h-9 rounded-full bg-white text-[#121824] shadow-[0_6px_18px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <MicIcon size={15} />
              </span>
              <span className="w-9 h-9 rounded-full bg-white text-[#121824] shadow-[0_6px_18px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <MessageSquareIcon size={15} />
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (
    captureMode === 'teacher-magnifier' ||
    captureMode === 'teacher-poll' ||
    captureMode === 'teacher-placeholder' ||
    captureMode === 'student-pointer'
  ) {
    const isStudent = captureMode === 'student-pointer';
    const captureSlide =
      captureMode === 'teacher-magnifier'
        ? DEMO_SLIDES.focus
        : captureMode === 'teacher-poll'
        ? DEMO_SLIDES.poll
        : captureMode === 'teacher-placeholder'
        ? CAPTURE_COMBINED_SLIDE
        : DEMO_SLIDES.blank;

    return (
      <div className="w-screen h-screen bg-white relative overflow-hidden select-none">
        <BoardStage
          slide={captureSlide}
          boardTheme="light"
          showGrid
          readOnly
          edgeToEdge
          tool="select"
          selectedIds={[]}
          laserPoint={captureMode === 'teacher-magnifier' ? { x: 640, y: 470 } : null}
          magnifierState={
            captureMode === 'teacher-magnifier' ? { x: 860, y: 470, zoom: 2.2 } : null
          }
          studentPointers={
            captureMode === 'teacher-placeholder' || captureMode === 'student-pointer'
              ? [{ peerId: 's1', name: 'Alesha', x: 1180, y: isStudent ? 510 : 710 }]
              : []
          }
          blankStates={
            captureMode === 'teacher-placeholder' || captureMode === 'student-pointer'
              ? DEMO_BLANK_STATES
              : {}
          }
          selfPeerId="demo-student"
        />

        {isStudent ? (
          <>
            <div className="absolute top-4 left-4 z-20 bg-white rounded-2xl px-4 py-2 shadow-[0_8px_24px_rgba(18,24,36,0.12)] inline-flex items-center gap-3">
              <img src="/logomark.svg" alt="Belajar Bareng" className="w-5 h-5 object-contain" />
              <span className="font-mono text-[13px] font-bold text-[#121824]">KAV-204</span>
              <span className="text-[12.5px] font-semibold text-[#526075]">Hal 4/4</span>
            </div>

            <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5">
              <span className="w-11 h-11 rounded-full bg-white text-[#121824] shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <DownloadIcon size={18} />
              </span>
              <span className="w-11 h-11 rounded-full bg-[#0052FF] text-white shadow-[0_8px_24px_rgba(18,24,36,0.18)] flex items-center justify-center">
                <PointerFingerIcon size={18} />
              </span>
              <span className="w-11 h-11 rounded-full bg-white text-[#121824] shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <HandIcon size={18} />
              </span>
              <span className="w-11 h-11 rounded-full bg-white text-[#121824] shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <MicIcon size={18} />
              </span>
              <span className="w-11 h-11 rounded-full bg-white text-[#121824] shadow-[0_8px_24px_rgba(18,24,36,0.14)] flex items-center justify-center">
                <MessageSquareIcon size={18} />
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="absolute top-4 left-4 flex items-center gap-2 z-20">
              <div className="bg-white rounded-2xl px-3.5 py-2 shadow-[0_8px_24px_rgba(18,24,36,0.12)] inline-flex items-center gap-3">
                <img src="/logomark.svg" alt="Belajar Bareng" className="w-5 h-5 object-contain" />
                <span className="font-mono text-[13px] font-bold text-[#121824]">KAV-204</span>
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#526075]">
                  <UsersIcon size={14} />
                  <span>14 Siswa</span>
                </span>
                <span className="font-mono text-[12.5px] text-[#526075]">24:10</span>
              </div>
              <div className="bg-white rounded-2xl px-3 py-2 shadow-[0_8px_24px_rgba(18,24,36,0.12)] inline-flex items-center gap-2">
                <span className="font-mono text-[13px] font-bold text-[#121824]">1/4</span>
                <span className="w-6 h-6 rounded-lg bg-[#F4F7FA] text-[#121824] flex items-center justify-center">
                  <PlusIcon size={13} />
                </span>
              </div>
            </div>

            {captureMode === 'teacher-placeholder' && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-white rounded-2xl px-3 py-1.5 shadow-[0_10px_28px_rgba(18,24,36,0.14)] flex items-center gap-1.5 text-[12px] font-bold text-[#121824]">
                <span className="px-2 py-1 rounded-lg text-[#526075]">H1</span>
                <span className="px-2 py-1 rounded-lg text-[#526075]">H2</span>
                <span className="px-2 py-1 rounded-lg bg-[#0052FF] text-white">H3</span>
                <span className="px-2 py-1 rounded-lg text-[#526075]">P</span>
                <span className="w-px h-4 bg-[#E2E8F0] mx-1" />
                <span className="px-2 py-1 rounded-lg bg-[#F4F7FA]">Sans</span>
                <span className="px-2 py-1 rounded-lg text-[#526075]">Serif</span>
                <span className="px-2 py-1 rounded-lg text-[#526075] font-mono">Mono</span>
                <span className="w-px h-4 bg-[#E2E8F0] mx-1" />
                <span className="px-2 py-1 rounded-lg bg-[#F4F7FA]">SB</span>
                <span className="px-1.5 font-mono">64</span>
                <span className="w-px h-4 bg-[#E2E8F0] mx-1" />
                <span className="w-7 h-7 rounded-lg bg-[#F4F7FA] flex items-center justify-center">
                  <TextAlignLeftIcon size={14} />
                </span>
                <span className="w-7 h-7 rounded-lg text-[#526075] flex items-center justify-center">
                  <TextAlignCenterIcon size={14} />
                </span>
              </div>
            )}

            <div className="absolute top-4 right-4 z-20 bg-white rounded-2xl p-1.5 shadow-[0_8px_24px_rgba(18,24,36,0.12)] inline-flex items-center gap-1.5">
              <span className="w-9 h-9 rounded-xl bg-[#059669] text-white flex items-center justify-center">
                <MicIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <UsersIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <BarChartIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <MessageSquareIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <SlidersIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#DC2626] flex items-center justify-center">
                <RecordCircleIcon size={16} />
              </span>
            </div>

            {captureMode === 'teacher-poll' && (
              <div className="absolute right-10 top-24 z-20 scale-125 origin-top-right">
                <QuickPollOverlay />
              </div>
            )}

            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 bg-white rounded-2xl px-3 py-2 shadow-[0_10px_28px_rgba(18,24,36,0.14)] inline-flex items-center gap-1.5">
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <UndoIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <RedoIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <MousePointerIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#0052FF] text-white flex items-center justify-center">
                <TypeIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <PenToolIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <HighlighterIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <SquareIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <EraserIcon size={16} />
              </span>
              <span className="w-9 h-9 rounded-xl text-[#526075] flex items-center justify-center">
                <SparklesIcon size={16} />
              </span>
              <div className="pl-2 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-[#121824]" />
                <span className="w-4 h-4 rounded-full bg-[#0052FF]" />
                <span className="w-4 h-4 rounded-full bg-[#DC2626]" />
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F4F7FA] text-[#121824] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate?.('/')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
          >
            <img
              src="/logomark.svg"
              alt="Belajar Bareng"
              className="w-9 h-9 object-contain shrink-0"
            />
            <span className="font-extrabold text-[18px] tracking-[-0.03em] whitespace-nowrap shrink-0 text-[#121824]">
              Belajar <span className="text-[#0052FF]">Bareng</span>
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-[13.5px] font-semibold text-[#526075]">
            <button
              type="button"
              onClick={() => onNavigate?.('/')}
              className="hover:text-[#121824] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/unduh')}
              className="text-[#0052FF] font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Unduh
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas')}
              className="hover:text-[#121824] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Portal Kelas
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas/client')}
              className="hidden lg:inline-flex px-4 py-2.5 rounded-xl bg-[#F4F7FA] hover:bg-[#E2E8F0] text-[#121824] text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Masuk Kelas
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('/kelas/server')}
              className="hidden lg:inline-flex px-4 py-2.5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Buka Kelas
            </button>
            {accountMenu}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero & Real Overlapping Device Mockups Section */}
        <section className="bg-[#F4F7FA] py-12 sm:py-16 overflow-hidden">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-[740px] mx-auto text-center space-y-4">
              <div className="flex items-center justify-center gap-3">
                <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#526075] whitespace-nowrap shrink-0">
                  Produk Resmi
                </span>
                <img
                  src="/kavio-academy-navy.png"
                  alt="Kavio Academy"
                  className="h-6 w-auto object-contain shrink-0"
                />
              </div>

              <h1 className="text-[34px] sm:text-[46px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#121824]">
                Unduh Belajar Bareng di perangkat pilihanmu.
              </h1>

              <p className="text-[15.5px] sm:text-[17px] leading-[1.6] text-[#526075]">
                Tersedia untuk Windows, Android, atau langsung dibuka lewat browser tanpa
                instalasi. Papan tulis selalu sinkron antara layar guru dan HP siswa.
              </p>

              {/* Interactive Feature Preview Switcher */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {PREVIEW_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2.5 rounded-xl text-[13.5px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#0052FF] text-white'
                          : 'bg-white text-[#121824] hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Large Overlapping Monitor + Latest iPhone Stage (No Box Framing) */}
            <div className="max-w-[1100px] mx-auto mt-10 relative sm:pb-12">
              {/* Real Desktop Monitor — Tampilan Guru */}
              <div className="w-full sm:w-[90%] relative select-none">
                <img
                  src="/mockup-monitor.png"
                  alt="Monitor Desktop Belajar Bareng"
                  className="w-full h-auto block mix-blend-multiply"
                />
                <div
                  className="absolute overflow-hidden bg-white pointer-events-none"
                  style={{
                    top: '5.09%',
                    bottom: '29.06%',
                    left: '3.75%',
                    right: '3.88%',
                  }}
                >
                  {/* Real App BoardStage */}
                  <div className="w-full h-full">
                    <BoardStage {...boardProps} />
                  </div>

                  {/* Real Teacher Top-Left Info & Page Pill */}
                  <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 flex items-center gap-1.5 z-20">
                    <div className="bg-white rounded-xl px-2 py-1 shadow-[0_6px_18px_rgba(18,24,36,0.18)] inline-flex items-center gap-2">
                      <img
                        src="/logomark.svg"
                        alt="Belajar Bareng"
                        className="w-3.5 h-3.5 object-contain shrink-0"
                      />
                      <span className="font-mono text-[9.5px] sm:text-[10.5px] font-bold text-[#121824] whitespace-nowrap">
                        KAV-204
                      </span>
                      <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-[#526075] whitespace-nowrap">
                        <UsersIcon size={10} />
                        <span>14</span>
                      </span>
                      <span className="hidden sm:inline font-mono text-[10px] text-[#526075] whitespace-nowrap">
                        24:10
                      </span>
                    </div>

                    <div className="bg-white rounded-xl px-2 py-1 shadow-[0_6px_18px_rgba(18,24,36,0.18)] inline-flex items-center gap-1">
                      <span className="font-mono text-[9.5px] sm:text-[10.5px] font-bold text-[#121824] whitespace-nowrap">
                        1/4
                      </span>
                      <span className="w-4 h-4 rounded-md bg-[#F4F7FA] text-[#121824] flex items-center justify-center shrink-0">
                        <PlusIcon size={9} />
                      </span>
                    </div>
                  </div>

                  {/* Real Teacher Panel Properties (visible on text/grammar/blank) */}
                  {(activeTab === 'grammar' || activeTab === 'blank') && (
                    <div className="hidden md:flex absolute top-3.5 left-1/2 -translate-x-1/2 z-20 bg-white rounded-xl px-2 py-1 shadow-[0_8px_22px_rgba(18,24,36,0.22)] items-center gap-1 text-[9.5px] font-bold text-[#121824]">
                      <span className="px-1.5 py-0.5 rounded-md text-[#526075]">H1</span>
                      <span className="px-1.5 py-0.5 rounded-md text-[#526075]">H2</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-[#0052FF] text-white">H3</span>
                      <span className="px-1.5 py-0.5 rounded-md text-[#526075]">P</span>
                      <span className="w-px h-3.5 bg-[#E2E8F0] mx-0.5" />
                      <span className="px-1.5 py-0.5 rounded-md bg-[#F4F7FA]">Sans</span>
                      <span className="px-1.5 py-0.5 rounded-md text-[#526075]">Serif</span>
                      <span className="px-1.5 py-0.5 rounded-md text-[#526075] font-mono">Mono</span>
                      <span className="w-px h-3.5 bg-[#E2E8F0] mx-0.5" />
                      <span className="px-1.5 py-0.5 rounded-md bg-[#F4F7FA]">SB</span>
                      <span className="px-1 font-mono">64</span>
                      <span className="w-px h-3.5 bg-[#E2E8F0] mx-0.5" />
                      <span className="w-5 h-5 rounded-md bg-[#F4F7FA] flex items-center justify-center">
                        <TextAlignLeftIcon size={10} />
                      </span>
                      <span className="w-5 h-5 rounded-md text-[#526075] flex items-center justify-center">
                        <TextAlignCenterIcon size={10} />
                      </span>
                    </div>
                  )}

                  {/* Real Teacher Top-Right Action Pill */}
                  <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-20 bg-white rounded-xl p-1 shadow-[0_6px_18px_rgba(18,24,36,0.18)] inline-flex items-center gap-1">
                    <span className="w-6 h-6 rounded-lg bg-[#059669] text-white flex items-center justify-center shrink-0">
                      <MicIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                      <UsersIcon size={11} />
                    </span>
                    <span className="hidden sm:flex w-6 h-6 rounded-lg text-[#526075] items-center justify-center shrink-0">
                      <BarChartIcon size={11} />
                    </span>
                    <span className="hidden sm:flex w-6 h-6 rounded-lg text-[#526075] items-center justify-center shrink-0">
                      <MessageSquareIcon size={11} />
                    </span>
                    <span className="hidden sm:flex w-6 h-6 rounded-lg text-[#526075] items-center justify-center shrink-0">
                      <SlidersIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg text-[#DC2626] flex items-center justify-center shrink-0">
                      <RecordCircleIcon size={11} />
                    </span>
                  </div>

                  {/* Quick Poll Overlay on Monitor */}
                  {activeTab === 'poll' && (
                    <div className="absolute right-4 sm:right-8 top-14 sm:top-16 z-20">
                      <QuickPollOverlay />
                    </div>
                  )}

                  {/* Real Teacher Bottom Floating Toolbar */}
                  <div className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-20 bg-white rounded-2xl px-2 py-1 shadow-[0_8px_24px_rgba(18,24,36,0.22)] inline-flex items-center gap-1">
                    <span className="hidden sm:flex w-6 h-6 rounded-lg text-[#526075] items-center justify-center shrink-0">
                      <UndoIcon size={11} />
                    </span>
                    <span className="hidden sm:flex w-6 h-6 rounded-lg text-[#526075] items-center justify-center shrink-0">
                      <RedoIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                      <MousePointerIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-[#0052FF] text-white flex items-center justify-center shrink-0">
                      <TypeIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                      <PenToolIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                      <HighlighterIcon size={11} />
                    </span>
                    <span className="hidden sm:flex w-6 h-6 rounded-lg text-[#526075] items-center justify-center shrink-0">
                      <SquareIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                      <EraserIcon size={11} />
                    </span>
                    <span className="w-6 h-6 rounded-lg text-[#526075] flex items-center justify-center shrink-0">
                      <SparklesIcon size={11} />
                    </span>
                    <div className="pl-1 flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#121824] shrink-0" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00D2FF] shrink-0" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F87171] shrink-0" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Real Latest iPhone Landscape — Overlapping Bottom-Right of Monitor */}
              <div className="relative mt-6 mx-auto w-[94%] sm:mt-0 sm:absolute sm:right-0 sm:bottom-0 sm:w-[46%] z-20 select-none">
                <img
                  src="/mockup-iphone.png"
                  alt="iPhone Terbaru Belajar Bareng"
                  className="w-full h-auto block drop-shadow-[0_26px_54px_rgba(18,24,36,0.28)]"
                />
                <div
                  className="absolute overflow-hidden bg-white rounded-[18px] sm:rounded-[24px] pointer-events-none"
                  style={{
                    top: '6.05%',
                    bottom: '6.48%',
                    left: '3.17%',
                    right: '3.28%',
                  }}
                >
                  {/* Real App BoardStage on Student iPhone */}
                  <div className="w-full h-full">
                    <BoardStage {...boardProps} />
                  </div>

                  {/* Realistic Left-Side Dynamic Island Pill */}
                  <div className="w-2 h-9 sm:w-2.5 sm:h-11 rounded-full bg-[#090B10] absolute left-2 top-1/2 -translate-y-1/2 z-30" />

                  {/* Real Student Top-Left Pill */}
                  <div className="absolute top-2 left-6 sm:left-7 z-20 bg-white rounded-lg px-2 py-0.5 shadow-[0_4px_12px_rgba(18,24,36,0.18)] inline-flex items-center gap-1.5">
                    <span className="font-mono text-[8.5px] sm:text-[9.5px] font-bold text-[#121824] whitespace-nowrap">
                      KAV-204
                    </span>
                    <span className="font-mono text-[8.5px] sm:text-[9.5px] text-[#526075] whitespace-nowrap">
                      1/4
                    </span>
                  </div>

                  {/* Synced Quick Poll Overlay on iPhone */}
                  {activeTab === 'poll' && (
                    <div className="absolute right-10 top-1/2 -translate-y-1/2 z-20">
                      <QuickPollOverlay compact />
                    </div>
                  )}

                  {/* Real Student Right-Side Vertical Floating Controls */}
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white text-[#121824] shadow-[0_4px_10px_rgba(18,24,36,0.18)] flex items-center justify-center shrink-0">
                      <DownloadIcon size={10} />
                    </span>
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#0052FF] text-white shadow-[0_4px_10px_rgba(18,24,36,0.18)] flex items-center justify-center shrink-0">
                      <PointerFingerIcon size={10} />
                    </span>
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white text-[#121824] shadow-[0_4px_10px_rgba(18,24,36,0.18)] flex items-center justify-center shrink-0">
                      <HandIcon size={10} />
                    </span>
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white text-[#121824] shadow-[0_4px_10px_rgba(18,24,36,0.18)] flex items-center justify-center shrink-0">
                      <MicIcon size={10} />
                    </span>
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white text-[#121824] shadow-[0_4px_10px_rgba(18,24,36,0.18)] flex items-center justify-center shrink-0">
                      <MessageSquareIcon size={10} />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[13px] font-semibold text-[#526075] text-center mt-6">
              Tampilan Papan Pengajar di Monitor Desktop &amp; Layar Penuh Siswa di iPhone / Android
            </p>
          </div>
        </section>

        {/* Platform Download Cards Section */}
        <section className="bg-white py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-[640px] space-y-3">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0052FF]">
                PILIH PLATFORM
              </p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#121824]">
                Mulai mengajar dan belajar dari perangkat mana saja.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-12">
              {/* Windows Desktop Card */}
              <div className="bg-[#F4F7FA] rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-white text-[#0052FF] flex items-center justify-center shrink-0">
                    <img src={windowsLogo} width={26} alt="" className="drop-shadow-sm" />
                  </div>
                  <div>
                    <h3 className="text-[21px] font-extrabold tracking-[-0.02em] text-[#121824]">
                      Aplikasi Windows
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#526075] mt-1">
                      Windows 10 &amp; Windows 11 (64-bit)
                    </p>
                  </div>
                  <p className="text-[14.5px] leading-[1.6] text-[#526075]">
                    Pengalaman mengajar layar penuh yang stabil dan responsif di laptop atau PC,
                    cocok untuk sesi kelas panjang.
                  </p>
                  <ul className="space-y-3 text-[14px] text-[#121824]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Tampilan layar penuh bebas gangguan tab browser</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Nyaman untuk menulis materi dan merekam sesi kelas</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Tersedia melalui rilis resmi &amp; instalasi cepat desktop</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled
                    className="w-full inline-flex items-center justify-center py-3.5 px-5 rounded-xl bg-[#E2E8F0] text-[#526075] text-[14px] font-bold cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    Segera Datang
                  </button>
                  <p className="text-[12px] text-[#526075] text-center">
                    Sementara gunakan langsung lewat browser desktop.
                  </p>
                </div>
              </div>

              {/* Android APK Card */}
              <div className="bg-[#F4F7FA] rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-white text-[#0052FF] flex items-center justify-center shrink-0">
                    <img src={androidLogo} width={34} alt="" className="drop-shadow-sm" />
                  </div>
                  <div>
                    <h3 className="text-[21px] font-extrabold tracking-[-0.02em] text-[#121824]">
                      Aplikasi Android
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#526075] mt-1">
                      Android 8.0 ke atas (APK)
                    </p>
                  </div>
                  <p className="text-[14.5px] leading-[1.6] text-[#526075]">
                    Ringan dan hemat kuota untuk siswa maupun guru yang mengajar langsung dari
                    ponsel dalam mode lanskap.
                  </p>
                  <ul className="space-y-3 text-[14px] text-[#121824]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Otomatis masuk layar penuh saat kelas dimulai</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Perbesar dan geser papan tulis dengan sentuhan jari</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#0052FF] shrink-0 mt-0.5" />
                      <span>Mendukung mode Siswa maupun mode Guru di ponsel</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled
                    className="w-full inline-flex items-center justify-center py-3.5 px-5 rounded-xl bg-[#E2E8F0] text-[#526075] text-[14px] font-bold cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    Segera Datang
                  </button>
                  <p className="text-[12px] text-[#526075] text-center">
                    Sementara gunakan langsung lewat browser HP.
                  </p>
                </div>
              </div>

              {/* Open in Browser Card */}
              <div className="bg-[#121824] text-white rounded-[24px] p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#1E293B] text-[#00D2FF] flex items-center justify-center shrink-0">
                    <ArrowUpRightIcon size={22} />
                  </div>
                  <div>
                    <h3 className="text-[21px] font-extrabold tracking-[-0.02em] text-white">
                      Buka di Browser
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#94A3B8] mt-1">
                      Windows, macOS, Android, &amp; iPhone
                    </p>
                  </div>
                  <p className="text-[14.5px] leading-[1.6] text-[#CBD5E1]">
                    Langsung pakai tanpa perlu mengunduh atau memasang file apa pun. Cukup buka
                    tautan dan mulai kelas.
                  </p>
                  <ul className="space-y-3 text-[14px] text-[#E2E8F0]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Siswa cukup masukkan kode kelas dari guru</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Selalu mendapatkan pembaruan fitur terbaru secara otomatis</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon size={17} className="text-[#00D2FF] shrink-0 mt-0.5" />
                      <span>Berjalan mulus di Chrome, Edge, dan Safari</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate?.('/kelas/server')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0052FF] hover:bg-[#0043D1] text-white text-[14px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Buka Kelas (Guru)</span>
                    <ArrowRightIcon size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate?.('/kelas/client')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white hover:bg-[#E2E8F0] text-[#121824] text-[14px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Masuk Kelas (Siswa)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Authoritative Holding Footer */}
      <footer className="bg-[#121824] text-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-6 space-y-5">
            <div className="flex items-center gap-5 flex-wrap">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logomark.svg"
                  alt="Belajar Bareng"
                  className="w-8 h-8 object-contain shrink-0"
                />
                <span className="font-extrabold text-[17px] tracking-[-0.03em] whitespace-nowrap">
                  Belajar Bareng
                </span>
              </div>
              <img
                src="/kavio-academy-white.png"
                alt="Kavio Academy"
                className="h-8 w-auto object-contain shrink-0"
              />
            </div>

            <p className="text-[14px] leading-[1.6] text-[#94A3B8] max-w-[400px]">
              Platform papan tulis interaktif dan suara kelas real-time yang dikembangkan oleh
              Kavio Academy.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
              Aplikasi
            </p>
            <div className="flex flex-col items-start gap-2.5 text-[14px] font-medium text-[#E2E8F0]">
              <button
                type="button"
                onClick={() => onNavigate?.('/')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/unduh')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Unduh Aplikasi
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Portal Kelas
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas/server')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Server — Pengajar
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('/kelas/client')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Client — Siswa
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
              Bantuan
            </p>
            <div className="flex flex-col items-start gap-2.5 text-[14px] font-medium text-[#E2E8F0]">
              <a
                href="https://wa.me/6289506100075"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition whitespace-nowrap shrink-0"
              >
                WhatsApp Admin
              </a>
              <a
                href="mailto:kaviocreativestudio@gmail.com"
                className="hover:text-white transition whitespace-nowrap shrink-0"
              >
                Email Resmi
              </a>
              <button
                type="button"
                onClick={() => onNavigate?.('/admin')}
                className="hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Dasbor Admin
              </button>
            </div>
          </div>
        </div>

        <div className="bg-[#0C1018]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-[#94A3B8]">
            <span>© 2026 Kavio Academy. Seluruh hak cipta dilindungi.</span>
            <span>Belajar Bareng by Kavio Academy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
