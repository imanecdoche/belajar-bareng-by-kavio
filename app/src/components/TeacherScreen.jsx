import { useEffect, useRef } from 'react';

const progress = (t, start, duration) => Math.max(0, Math.min(1, (t - start) / duration));
function ease(value) {
  return value * value * (3 - 2 * value);
}

function follow(t, points) {
  let [start, x, y] = points[0];
  for (const [end, nextX, nextY] of points.slice(1)) {
    if (t <= end) {
      const p = ease(progress(t, start, end - start));
      return [x + (nextX - x) * p, y + (nextY - y) * p];
    }
    [start, x, y] = [end, nextX, nextY];
  }
  return [x, y];
}

function cursor(ctx, x, y, t, clicks) {
  ctx.save();
  ctx.translate(x, y);
  for (const at of clicks) {
    const p = progress(t, at, 0.42);
    if (p > 0 && p < 1) {
      ctx.strokeStyle = `rgba(0,110,255,${1 - p})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 8 + p * 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.scale(0.78 + p * 0.22, 0.78 + p * 0.22);
    }
  }
  ctx.shadowColor = '#10203566';
  ctx.shadowBlur = 6;
  ctx.strokeStyle = 'white';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.fillStyle = '#0052ff';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(13, 45);
  ctx.lineTo(22, 26);
  ctx.lineTo(43, 20);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

function board(ctx, image, t) {
  // Move actual word groups, then trace the teacher's pen strokes.
  const words = [[170, 200], [380, 270], [658, 315]];
  ctx.fillStyle = 'white';
  ctx.fillRect(165, 321, 820, 185);
  words.forEach(([x, w], i) => {
    const p = ease(progress(t, 0.3 + i * 0.48, 0.46));
    ctx.globalAlpha = p;
    ctx.drawImage(image, x, 321, w, 185, x, 321 + (1 - p) * 100, w, 185);
  });
  ctx.globalAlpha = 1;
  const arrow = progress(t, 2.1, 0.83);
  const tick = progress(t, 3.65, 0.48);
  ctx.fillRect(598, 203, 318, 126);
  ctx.drawImage(image, 598, 203, 125, 34, 598, 203, 125, 34);
  ctx.fillRect(165, 531, 709, 116);
  ctx.save();
  ctx.beginPath();
  ctx.rect(912 - 314 * arrow, 204, 314 * arrow, 124);
  ctx.rect(165, 531, 574 * ease(progress(t, 2.95, 0.65)), 116);
  ctx.rect(739, 531, 135 * tick, 116);
  ctx.clip();
  ctx.drawImage(image, 0, 0);
  ctx.restore();
  const [x, y] = follow(t, [[0, 171, 852], [.3,270,510],[.76,270,405],
    [.8,500,510],[1.24,500,405],[1.28,810,510],[1.74,810,405],
    [2.1,910,225],[2.5,750,233],[2.93,603,325],[3.1,207,590],[3.65,750,574],
    [3.81,778,599],[4.13,854,543],[4.7,965,640]]);
  cursor(ctx,x,y,t,[.3,.8,1.28,2.1,3.65]);
}

function lens(ctx, image, t) {
  const x = 548 + 220 * Math.sin(t * 2.5) * Math.sin(t * Math.PI / 4.8);
  const y = 360 + 72 * Math.sin(t * 3.9);
  ctx.save();
  ctx.shadowBlur = 26;
  ctx.shadowColor = '#0b162455';
  ctx.beginPath();
  ctx.arc(x, y, 132, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.clip();
  ctx.drawImage(image, x - 66, y - 66, 132, 132, x - 132, y - 132, 264, 264);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
  cursor(ctx,x+87,y+96,t,[]);
}

function poll(ctx, t) {
  const total = Math.floor(progress(t, 0.55, 3) * 11);
  const first = total >= 3 ? 1 : 0;
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  [first, total-first].forEach((votes,i) => {
    const y = 187 + 40*i;
    const fraction = total ? votes / total : 0;
    ctx.fillStyle = 'white';
    ctx.fillRect(1335,y-25,74,23);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#526075';
    ctx.fillText(votes + '  (' + Math.round(fraction*100) + '%)',1406,y-9);
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(1120,y,288,10);
    ctx.fillStyle = '#0052ff';
    ctx.beginPath();
    ctx.roundRect(1120,y,288*fraction,10,5);
    ctx.fill();
  });
  ctx.fillStyle = 'white';
  ctx.fillRect(1119,286,212,29);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#526075';
  ctx.fillText(total+' / 14 siswa sudah menjawab',1120,304);
}

const paths = {
  poll: [[0,850,395],[.7,1212,146],[1.4,1170,191],[3.5,1376,232],[4.3,1270,304]],
  chat: [[0,761,321],[1,1210,185],[2,1250,250],[3,1290,393],[3.5,1396,396],[4,1350,350]],
  students: [[0,697,25],[1,1190,216],[2,1346,206],[3.7,1296,278]],
  settings: [[0,816,28],[1.3,1373,350],[2.8,1373,464],[4.2,1373,522]],
  export: [[0,1175,27],[1.1,1290,28],[2,1210,80],[3,1204,117],[4,1240,160]],
};

function panel(ctx, image, scene, t) {
  const clicks = [];
  if (scene === 'poll') poll(ctx,t);
  if (scene === 'chat') {
    ctx.fillStyle = 'white';
    for (const [start,y,h] of [[.6,128,85],[1.7,214,85],[3.5,300,66]]) {
      const p = ease(progress(t,start,.32));
      ctx.fillRect(1130,y,289,h);
      if (p) ctx.drawImage(image,1130,y,289,h,1130,y,289,h*p);
    }
    clicks.push(3.5);
  }
  if (scene === 'students' && t >= 2) {
    ctx.drawImage(image,1329,251,34,34,1329,189,34,34);
    clicks.push(2);
  }
  if (scene === 'settings') {
    for (const [at,y] of [[1.3,339],[2.8,453]]) {
      if (t >= at) ctx.drawImage(image,1350,509,44,24,1350,y,44,24);
      clicks.push(at);
    }
  }
  if (scene === 'export') {
    if (t >= 1.6) {
      ctx.fillStyle = '#0052ff20';
      ctx.fillRect(1116,t<2.6?61:t<3.6?100:143,212,33);
    }
    clicks.push(1.1,4);
  }
  const [x,y] = follow(t,paths[scene]);
  cursor(ctx,x,y,t,clicks);
}

export default function TeacherScreen({ scene }) {
  const photo = useRef(null);
  const overlay = useRef(null);
  useEffect(() => {
    const canvas = overlay.current;
    const ctx = canvas.getContext('2d');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const image = scene === 'lens' ? new Image() : photo.current;
    if (scene === 'lens') image.src = '/class-preview/board-teacher.png';
    let frame, start, visible = false;
    function stop() {
      cancelAnimationFrame(frame);
      canvas.hidden = true;
      start = null;
    }
    function draw(now) {
      if (start === null) start = now;
      const t = (now-start)/1000;
      if (t >= 4.8) return stop();
      canvas.hidden = false;
      ctx.drawImage(image,0,0);
      if (scene === 'board') board(ctx,image,t);
      else if (scene === 'lens') lens(ctx,image,t);
      else panel(ctx,image,scene,t);
      frame = requestAnimationFrame(draw);
    }
    function play() {
      if (visible && !motion.matches && image.naturalWidth && start === null) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(draw);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .4;
      if (visible) play();
      else stop();
    }, {threshold: .4});
    observer.observe(canvas.parentElement);
    const host = canvas.parentElement;
    host.addEventListener('mouseenter',play);
    image.addEventListener('load',play);
    motion.addEventListener('change',stop);
    stop();
    return () => {
      observer.disconnect();
      host.removeEventListener('mouseenter',play);
      image.removeEventListener('load',play);
      motion.removeEventListener('change',stop);
      stop();
    };
  }, [scene]);

  return (
    <span className="relative block">
      <img ref={photo} src={`/class-preview/${scene}-teacher.png`} alt="" width="1440" height="900" />
      <canvas hidden ref={overlay} width="1440" height="900" className="absolute inset-0 w-full h-full" aria-hidden="true" />
    </span>
  );
}
