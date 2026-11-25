// Midnight background: a slow waterfall of keyboard symbols on a canvas.
// Runs only while <html data-easter="midnight">; leaving Midnight stops it and
// wipes the canvas. With reduced motion it draws one still frame instead.
import { reducedMotion } from './dialogs';

const SYMBOLS = [...'!@#$%^&*()_+=?/\\{}[]<>'];
const COLORS = ['125,211,252', '56,189,248', '186,230,253', '148,163,184', '34,211,238'];
const FONT = 'ui-monospace, SFMono-Regular, Menlo, monospace';

type Column = { x: number; y: number; speed: number; size: number; glyph: string; alpha: number; swap: number };

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

const column = (x: number, scatterY: boolean): Column => ({
  x,
  y: scatterY ? Math.random() * window.innerHeight * -1.6 : 0,
  speed: 32 + Math.random() * 58,
  size: 11 + Math.random() * 12,
  glyph: pick(SYMBOLS),
  alpha: 0.22 + Math.random() * 0.5,
  swap: 0.3 + Math.random() * 0.9,
});

export const initMidnightRain = () => {
  const root = document.documentElement;
  const canvas = document.getElementById('midnight-rain');
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let columns: Column[] = [];
  let rafId = 0;
  let timerId = 0;
  let last = 0;
  let staticDrawn = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gap = window.innerWidth < 640 ? 27 : 34;
    columns = Array.from({ length: Math.ceil(window.innerWidth / gap) + 1 }, (_, i) =>
      column(Math.random() < 0.85 ? i * gap + (Math.random() - 0.5) * gap * 0.7 : Math.random() * window.innerWidth, true),
    );
  };

  const step = (timestamp: number) => {
    // Overlap guard: whichever driver (rAF or interval) fired most recently
    // wins, so a busy frame never draws twice in a row.
    if (timestamp - last < 30) return;
    if (!last) last = timestamp;
    const dt = Math.min((timestamp - last) / 1000, 0.05);
    last = timestamp;

    const w = window.innerWidth;
    const h = window.innerHeight;
    // Fade previous glyphs toward transparent (not toward a colour) so the
    // canvas stays a clear overlay and the navy page shows through.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'center';

    for (const col of columns) {
      col.swap -= dt;
      if (col.swap <= 0) {
        col.swap = 0.3 + Math.random() * 0.9;
        col.glyph = pick(SYMBOLS);
      }
      col.y += col.speed * dt;
      if (col.y > h + col.size) {
        const next = column(col.x, false);
        col.y = -col.size * (0.4 + Math.random() * 2.4);
        col.speed = next.speed;
        col.size = next.size;
        col.alpha = next.alpha;
        col.glyph = pick(SYMBOLS);
      }
      ctx.font = `${col.size}px ${FONT}`;
      ctx.fillStyle = `rgba(${pick(COLORS)}, ${col.alpha})`;
      ctx.fillText(col.glyph, col.x, col.y);
    }
  };

  const clear = () => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  const drawStatic = () => {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.textAlign = 'center';
    for (const col of columns) {
      ctx.font = `${col.size}px ${FONT}`;
      ctx.fillStyle = `rgba(${pick(COLORS)}, ${col.alpha * 0.55})`;
      ctx.fillText(col.glyph, col.x, Math.random() * window.innerHeight);
    }
    staticDrawn = true;
  };

  const loop = (timestamp: number) => {
    if (!rafId) return;
    if (root.dataset.easter !== 'midnight') {
      rafId = 0;
      return;
    }
    step(timestamp);
    rafId = requestAnimationFrame(loop);
  };

  const stop = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (timerId) clearInterval(timerId);
    rafId = 0;
    timerId = 0;
    last = 0;
    clear();
  };

  const sync = () => {
    if (root.dataset.easter !== 'midnight') {
      stop();
      staticDrawn = false;
      return;
    }
    if (reducedMotion.matches) {
      stop();
      if (!staticDrawn) drawStatic();
      return;
    }
    // rAF carries the animation while the page is visible; a 50 ms interval
    // keeps it alive where frames are throttled (background tabs, headless
    // captures). Both go through step()'s overlap guard.
    if (!rafId) rafId = requestAnimationFrame(loop);
    if (!timerId) timerId = window.setInterval(() => step(performance.now()), 50);
  };

  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-easter'] });
  resize();
  window.addEventListener('resize', resize);
  sync();
};
