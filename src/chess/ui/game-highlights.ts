import { CLASSIFICATION_META } from '../icons';
import { appState, escapeHtml } from '../state';
import type { Classification, Color } from '../types';

/** Best tiers first: the card shows the three highest ones the player reached. */
const POSITIVE: Classification[] = ['brilliant', 'great', 'best', 'excellent', 'good'];
/** Worst first: the card shows only the single worst kind of mistake. */
const NEGATIVE: Classification[] = ['blunder', 'mistake', 'miss', 'inaccuracy'];

const POLL_MS = 250;
const MAX_WAIT_MS = 8000;
const COUNT_UP_MS = 650;

let runId = 0;

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The colour whose moves the card summarises, or null when there is no single player (local 1v1). */
function playerColor(): Color | null {
  if (appState.variant === 'fogofwar') return null;
  if (appState.online) return appState.online.color;
  if (appState.mode === 'bot' || appState.mode === 'coach') return appState.userColor;
  return null;
}

function ownEntries(color: Color) {
  return appState.game.history.filter((h) => h.move.piece[0] === color);
}

function tile(cls: Classification, count: number, index: number, negative: boolean): string {
  const meta = CLASSIFICATION_META[cls];
  return `
    <div class="cc-hl-tile${negative ? ' is-negative' : ''}" style="--i:${index};--hl:${meta.color}">
      <span class="cc-hl-badge">${meta.badgeSvg}</span>
      <span class="cc-hl-count" data-to="${count}">${reducedMotion() ? count : 0}</span>
      <span class="cc-hl-label">${escapeHtml(meta.label)}</span>
    </div>`;
}

function skeleton(): string {
  return `<div class="cc-hl-grid is-loading" aria-label="Analyzing your moves">${[0, 1, 2, 3]
    .map((i) => `<div class="cc-hl-tile is-skeleton" style="--i:${i}"></div>`)
    .join('')}</div>`;
}

function countUp(root: HTMLElement): void {
  if (reducedMotion()) return;
  const els = root.querySelectorAll<HTMLElement>('.cc-hl-count');
  const start = performance.now();
  const step = (now: number): void => {
    const t = Math.min(1, (now - start) / COUNT_UP_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    els.forEach((el) => {
      el.textContent = String(Math.round(Number(el.dataset.to) * eased));
    });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function build(color: Color): string | null {
  const counts = new Map<Classification, number>();
  for (const e of ownEntries(color)) {
    if (e.classification) counts.set(e.classification, (counts.get(e.classification) ?? 0) + 1);
  }
  const tiles: string[] = [];
  let i = 0;
  for (const cls of POSITIVE) {
    const n = counts.get(cls);
    if (n && tiles.length < 3) tiles.push(tile(cls, n, i++, false));
  }
  const worst = NEGATIVE.find((cls) => counts.get(cls));
  if (worst) tiles.push(tile(worst, counts.get(worst) ?? 0, i, true));
  if (tiles.length === 0) return null;
  return `<div class="cc-hl-grid">${tiles.join('')}</div>`;
}

function setOpen(box: HTMLElement, open: boolean): void {
  box.classList.toggle('is-open', open);
  box.setAttribute('aria-hidden', open ? 'false' : 'true');
}

/**
 * Fill the game-over card with the player's best move types and their worst mistake.
 * Move ratings arrive from the engine a moment after the last move, so a shimmering
 * placeholder shows first and the real numbers count up once analysis settles.
 */
export function renderGameOverHighlights(): void {
  const box = document.getElementById('gameover-highlights');
  const overlay = document.getElementById('gameover-overlay');
  if (!box || !overlay) return;
  const inner = box.querySelector<HTMLElement>('.cc-hl-inner');
  const color = playerColor();
  const id = ++runId;
  if (!inner) return;

  if (!color || ownEntries(color).length < 2) {
    setOpen(box, false);
    inner.innerHTML = '';
    return;
  }

  inner.innerHTML = skeleton();
  setOpen(box, true);

  const started = performance.now();
  const session = appState.gameSessionId;
  const settle = (): void => {
    if (id !== runId || session !== appState.gameSessionId || overlay.classList.contains('is-hidden')) return;
    const pending = ownEntries(color).some((e) => !e.classification);
    if (pending && performance.now() - started < MAX_WAIT_MS) {
      window.setTimeout(settle, POLL_MS);
      return;
    }
    const html = build(color);
    if (!html) {
      setOpen(box, false);
      return;
    }
    inner.innerHTML = html;
    countUp(inner);
  };
  window.setTimeout(settle, POLL_MS);
}
