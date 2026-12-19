import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import './lessonPreview.css';

const TeacherScreen = lazy(() => import('./TeacherScreen'));

const scenes = [
  { id: 'board', title: 'Bedah kalimat & latihan' },
  { id: 'lens', title: 'Kaca pembesar' },
  { id: 'poll', title: 'Kuis cepat' },
  { id: 'chat', title: 'Chat & papan gelap' },
  { id: 'students', title: 'Siswa & angkat tangan' },
  { id: 'settings', title: 'Pengaturan kelas' },
  { id: 'export', title: 'Rekam & simpan materi' },
];

export default function LessonPreview() {
  const [index, setIndex] = useState(0);
  const [screen, setScreen] = useState(null);
  const [zoomed, setZoomed] = useState(false);
  const [playPreview, setPlayPreview] = useState(false);
  const dialog = useRef(null);
  const monitor = useRef(null);
  const scene = scenes[index];
  const source = (role) => `/class-preview/${scene.id}-${role}.png`;

  useEffect(() => {
    if (!('IntersectionObserver' in window) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setPlayPreview(true);
      observer.disconnect();
    }, { threshold: 0.25 });
    observer.observe(monitor.current);
    return () => observer.disconnect();
  }, []);

  const teacherImage = <img src={source('teacher')} alt="" width="1440" height="900" loading="lazy" />;

  function move(step) {
    setZoomed(false);
    setIndex(current => (current + step + scenes.length) % scenes.length);
  }

  function openScreen(role) {
    setScreen(role);
    setZoomed(false);
    dialog.current.showModal();
  }

  function navigation() {
    return (
      <div className="lesson-nav">
        <span aria-live="polite" aria-atomic="true">{scene.title}</span>
        <button type="button" onClick={() => move(-1)} aria-label="Fitur sebelumnya">
          <ChevronLeft size={19} />
        </button>
        <span className="text-xs tabular-nums font-medium text-[#526075]">{index + 1} / {scenes.length}</span>
        <button type="button" onClick={() => move(1)} aria-label="Fitur berikutnya">
          <ChevronRight size={19} />
        </button>
      </div>
    );
  }

  return (
    <section className="lesson-preview" aria-label="Pratinjau ruang kelas"
      onKeyDown={event => {
        if (zoomed || event.altKey || event.metaKey) return;
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
      }}>
      <div className="lesson-devices">
        <div className="lesson-stand" aria-hidden="true" />
        <button ref={monitor} type="button" className="lesson-monitor" onClick={() => openScreen('teacher')}
          aria-label={`Perbesar layar guru, ${scene.title}`} aria-haspopup="dialog">
          {playPreview ? (
            <Suspense fallback={teacherImage}>
              <TeacherScreen key={scene.id} scene={scene.id} />
            </Suspense>
          ) : teacherImage}
        </button>
        <button type="button" className="lesson-phone" onClick={() => openScreen('student')}
          aria-label={`Perbesar layar siswa, ${scene.title}`} aria-haspopup="dialog">
          <img src={source('student')} alt="" width="896" height="414" loading="lazy" />
        </button>
      </div>
      {navigation()}

      <dialog ref={dialog} className="lesson-viewer" aria-labelledby="lesson-viewer-title"
        onClose={() => { setScreen(null); setZoomed(false); }}
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div className="flex items-center justify-between pl-4 pr-1 text-sm font-bold">
          <span id="lesson-viewer-title">{screen === 'teacher' ? 'Layar guru' : 'Layar siswa'}</span>
          <button type="button" className="lesson-close" aria-label="Tutup pratinjau" onClick={() => dialog.current.close()}>
            <X size={19} />
          </button>
        </div>
        {screen && (
          <div className="lesson-scroll" key={scene.id}>
            <button type="button" className="lesson-zoom" aria-pressed={zoomed}
              aria-label="Ukuran asli" onClick={() => setZoomed(value => !value)}>
              {screen === 'teacher' && playPreview ? (
                <Suspense fallback={teacherImage}>
                  <TeacherScreen scene={scene.id} />
                </Suspense>
              ) : (
                <img src={source(screen)} alt={scene.title}
                  width={screen === 'teacher' ? 1440 : 896}
                  height={screen === 'teacher' ? 900 : 414} />
              )}
            </button>
          </div>
        )}
        {navigation()}
      </dialog>
    </section>
  );
}
