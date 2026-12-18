import { createEmptySlide, makeItemId } from './boardModel.js';

export function copyItems(items) {
  const ids = new Map(items.map(item => [item.id, makeItemId(item.type)]));
  const groups = new Map();
  const blanks = new Map();
  function remap(map, id, prefix) {
    if (!map.has(id)) map.set(id, makeItemId(prefix));
    return map.get(id);
  }
  return structuredClone(items).map(item => {
    item.id = ids.get(item.id);
    if (item.groupId) item.groupId = remap(groups, item.groupId, 'grp');
    for (const binding of [item.startBinding, item.endBinding]) {
      if (binding && ids.has(binding.itemId)) binding.itemId = ids.get(binding.itemId);
    }
    if (item.html) {
      item.html = item.html.replace(/data-blank-id=(["'])(.*?)\1/g,
        (_, quote, id) => 'data-blank-id=' + quote + remap(blanks, id, 'blank') + quote);
    }
    return item;
  });
}

function renumber(slides) {
  return slides.map((slide, i) => {
    const title = slide.title?.replace(/^Halaman \d+\b/, 'Halaman ' + (i + 1));
    return title === slide.title ? slide : { ...slide, title };
  });
}

export function insertSlide(snapshot, duplicate) {
  const slides = [...snapshot.slides];
  const index = snapshot.activeSlideIndex ?? 0;
  const current = slides[index];
  const fresh = createEmptySlide(index + 2);
  const slide = duplicate
    ? { ...current, id: fresh.id, items: copyItems(current.items) }
    : fresh;
  slides.splice(index + 1, 0, slide);
  return { ...snapshot, slides: renumber(slides), activeSlideIndex: index + 1 };
}

export function moveSlide(snapshot, from, to) {
  const slides = [...snapshot.slides];
  const active = slides[snapshot.activeSlideIndex ?? 0];
  const [moved] = slides.splice(from, 1);
  slides.splice(to, 0, moved);
  return { ...snapshot, slides: renumber(slides), activeSlideIndex: slides.indexOf(active) };
}
