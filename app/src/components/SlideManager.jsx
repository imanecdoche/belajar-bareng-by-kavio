import { useEffect, useRef, useState } from 'react';
import { GripVertical, X } from 'lucide-react';

export default function SlideManager({ slides, active, onSelect, onMove }) {
  const dialog = useRef(null);
  const list = useRef(null);
  const drag = useRef(null);
  const [position, setPosition] = useState(null);

  function cancelDrag() {
    if (!drag.current) return;
    cancelAnimationFrame(drag.current.frame);
    drag.current = null;
    setPosition(null);
  }

  useEffect(() => {
    window.addEventListener('blur', cancelDrag);
    return () => {
      window.removeEventListener('blur', cancelDrag);
      cancelAnimationFrame(drag.current?.frame);
    };
  }, []);

  function begin(event, from) {
    if (event.button !== 0 || drag.current || slides.length < 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = list.current;
    const height = event.currentTarget.parentElement.getBoundingClientRect().height;
    const start = event.clientY + box.scrollTop;
    const state = { from, to: from, y: event.clientY, pointer: event.pointerId };
    drag.current = state;

    function update() {
      const { top, bottom } = box.getBoundingClientRect();
      const edge = Math.min(42, box.clientHeight / 4);
      const speed = Math.max(0, state.y - bottom + edge) - Math.max(0, top + edge - state.y);
      if (state.moved) box.scrollTop += Math.max(-14, Math.min(14, speed * 0.3));
      const offset = Math.max(-from * height, Math.min((slides.length - 1 - from) * height,
        state.y + box.scrollTop - start));
      if (state.offset !== offset) {
        state.offset = offset;
        state.to = from + Math.round(offset / height);
        setPosition({ from, to: state.to, offset });
      }
      state.frame = requestAnimationFrame(update);
    }
    state.destination = y => Math.max(0, Math.min(slides.length - 1,
      from + Math.round((y + box.scrollTop - start) / height)));
    update();
  }

  function translate(i) {
    if (!position) return;
    const { from, to, offset } = position;
    if (i === from) return `translateY(${offset}px)`;
    if (i > from && i <= to) return 'translateY(-100%)';
    if (i < from && i >= to) return 'translateY(100%)';
  }

  return (
    <>
      <button type="button" title="Atur halaman" aria-haspopup="dialog"
        aria-label={`Atur halaman, ${active + 1} dari ${slides.length}`}
        className="h-8 px-1.5 text-xs font-semibold tabular-nums rounded-lg hover:bg-blue-50 hover:text-[#0052FF] cursor-pointer"
        onClick={() => {
          dialog.current.showModal();
          list.current.children[active]?.scrollIntoView({ block: 'center' });
        }}>
        {active + 1}/{slides.length}
      </button>
      <dialog ref={dialog} aria-label="Atur halaman" onClose={cancelDrag}
        onKeyDown={event => event.stopPropagation()}
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
        className="m-auto w-[min(420px,92vw)] rounded-2xl text-left bg-white text-[#121824] shadow-xl backdrop:bg-black/25">
        <div className="p-3">
          <div className="flex items-center justify-between pl-3 pb-2">
            <h2 className="text-base font-bold">Atur halaman</h2>
            <button type="button" aria-label="Tutup" className="size-10 grid place-items-center rounded-xl cursor-pointer hover:bg-slate-100"
              onClick={() => dialog.current.close()}><X size={18} /></button>
          </div>
          <div ref={list} className="overflow-y-auto overscroll-contain max-h-[min(60dvh,480px)]">
            {slides.map((slide, i) => {
              const moving = position?.from === i;
              const title = slide.title?.replace(/^Halaman \d+\s*[—–-]?\s*/, '')
                || slide.items.find(item => item.text?.trim())?.text || (slide.items.length ? 'Papan tulis' : 'Halaman kosong');
              return (
                <div key={slide.id} style={{ transform: translate(i) }}
                  className={`relative flex items-center rounded-xl h-12 text-sm ${moving
                    ? 'z-10 shadow-lg bg-blue-100' : 'motion-safe:transition-transform duration-150'}
                    ${active === i ? 'text-[#0052FF] font-bold bg-blue-50' : 'hover:bg-slate-50'}`}>
                  <button type="button" className="flex items-center flex-1 min-w-0 text-left h-full cursor-pointer"
                    aria-current={i === active ? 'page' : undefined}
                    onClick={() => { onSelect(i); dialog.current.close(); }}>
                    <span className="text-center w-11 shrink-0 tabular-nums">{i + 1}</span>
                    <span className="truncate">{title}</span>
                  </button>
                  <button type="button" aria-label={`Geser halaman ${i + 1}`}
                    title="Seret atau tekan panah atas/bawah" disabled={slides.length < 2}
                    className="size-12 grid place-items-center text-slate-500 touch-none select-none cursor-grab active:cursor-grabbing"
                    onKeyDown={event => {
                      if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
                      event.preventDefault();
                      const to = i + (event.key === 'ArrowUp' ? -1 : 1);
                      if (to < 0 || to >= slides.length) return;
                      onMove(i, to);
                      requestAnimationFrame(() => list.current?.children[to]?.lastElementChild.focus());
                    }}
                    onPointerDown={event => begin(event, i)}
                    onPointerMove={event => {
                      if (drag.current?.pointer !== event.pointerId) return;
                      drag.current.y = event.clientY;
                      drag.current.moved = true;
                    }}
                    onLostPointerCapture={cancelDrag}
                    onPointerCancel={cancelDrag}
                    onPointerUp={event => {
                      if (drag.current?.pointer !== event.pointerId) return;
                      const { from, destination } = drag.current;
                      const to = destination(event.clientY);
                      cancelDrag();
                      if (from !== to) onMove(from, to);
                    }}>
                    <GripVertical size={20} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </dialog>
    </>
  );
}
