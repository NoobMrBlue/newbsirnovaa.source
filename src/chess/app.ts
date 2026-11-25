import { ChessRules } from './chess-rules';
import { botEngine, evalEngine, getEloTierLabel } from './engine';
import {
  CLASSIFICATION_ORDER,
  classifyPlayedMove,
  computeCAPS,
  evalToBarPercent,
  evalToWhiteEP,
  formatBarEvalLabel,
  formatSignedEval,
  generateCoachComment,
} from './evaluator';
import { CLASSIFICATION_META, UI_ICONS } from './icons';
import { detectOpening, FEATURED_OPENINGS } from './openings';
import {
  AVATAR_BLACK,
  AVATAR_COACH,
  AVATAR_ENGINE,
  AVATAR_USER,
  AVATAR_WHITE,
  FIGURINE_SVG,
  getPieceImgUrl,
  PIECE_SETS,
  preloadPieceSet,
  renderPieceImg,
} from './pieces';
import { PUZZLES } from './puzzles';
import { sound, SOUND_THEMES } from './sound';
import type {
  BoardThemeId,
  ChessSettings,
  Classification,
  Color,
  EvalScore,
  GameMode,
  HistoryEntry,
  Move,
  NavSection,
  PieceCode,
  PieceSetId,
  SoundThemeId,
  Square,
} from './types';

interface ThemeDef {
  id: BoardThemeId;
  name: string;
  light: string;
  dark: string;
  img: string;
}

const BOARD_THEMES: ThemeDef[] = [
  { id: 'green', name: 'Green', light: '#ebecd0', dark: '#739552', img: '/chess/boards/green.png' },
  { id: 'brown', name: 'Brown', light: '#f0d9b5', dark: '#b58863', img: '/chess/boards/brown.png' },
  { id: 'walnut', name: 'Walnut', light: '#d6bd99', dark: '#8d5b36', img: '/chess/boards/walnut.png' },
  { id: 'icy_sea', name: 'Icy Sea', light: '#dde6ee', dark: '#62839e', img: '/chess/boards/icy_sea.png' },
  { id: 'glass', name: 'Glass', light: '#b4c2d0', dark: '#546476', img: '/chess/boards/glass.png' },
  { id: 'purple', name: 'Purple', light: '#e8e0f0', dark: '#7b589c', img: '/chess/boards/purple.png' },
];

interface TimeControlDef {
  id: string;
  label: string;
  baseSec: number;
  incSec: number;
}

const TIME_CONTROLS: TimeControlDef[] = [
  { id: 'untimed', label: 'Untimed', baseSec: 0, incSec: 0 },
  { id: '1+0', label: '1 min', baseSec: 60, incSec: 0 },
  { id: '3+0', label: '3 min', baseSec: 180, incSec: 0 },
  { id: '3+2', label: '3 | 2', baseSec: 180, incSec: 2 },
  { id: '5+0', label: '5 min', baseSec: 300, incSec: 0 },
  { id: '10+0', label: '10 min', baseSec: 600, incSec: 0 },
  { id: '15+10', label: '15 | 10', baseSec: 900, incSec: 10 },
  { id: '30+0', label: '30 min', baseSec: 1800, incSec: 0 },
];

const ELO_PRESETS = [400, 800, 1200, 1600, 2000, 2400, 3200];

const SETTINGS_STORAGE_KEY = 'chessnova_settings_v3';

const DEFAULT_SETTINGS: ChessSettings = {
  boardTheme: 'green',
  pieceSet: 'neo',
  soundTheme: 'default',
  soundEnabled: true,
  showEvalBar: true,
  showBadges: true,
  showCoach: true,
  showLegalMoves: true,
  highlightLastMove: true,
  premovesEnabled: true,
  coordsMode: 'inside',
  animationSpeed: 'normal',
  autoFlipPvp: false,
  allowTakebacks: true,
};

interface Arrow {
  from: Square;
  to: Square;
  color: string;
}

interface ActivePieceDom {
  el: HTMLDivElement;
  code: PieceCode;
  r: number;
  c: number;
}

const appState = {
  nav: 'play' as NavSection,
  phase: 'setup' as 'setup' | 'playing',
  mode: 'bot' as GameMode,
  setupMode: 'bot' as 'bot' | 'pvp',
  elo: 1200,
  playAs: 'w' as 'w' | 'b' | 'random',
  userColor: 'w' as Color,
  timeControlId: 'untimed',
  pvpWhiteName: 'Player 1',
  pvpBlackName: 'Player 2',

  game: new ChessRules(),
  flipped: false,
  selected: null as Square | null,
  legalForSelected: [] as Move[],
  viewIdx: -1,
  active: false,
  thinking: false,
  gameSessionId: 0,
  resultOutcome: null as { winner: Color | 'draw'; reason: string } | null,

  whiteMs: 0,
  blackMs: 0,
  lastTickAt: 0,
  lowWarnedW: false,
  lowWarnedB: false,

  premove: null as { from: Square; to: Square } | null,
  hintUci: null as string | null,
  pendingPromo: null as Move[] | null,
  resignConfirm: false,

  arrows: [] as Arrow[],
  markedSquares: new Set<string>(),
  rightDragStart: null as Square | null,

  latestEval: { cp: 20, mate: null, depth: 0 } as EvalScore | null,
  reviewRunning: false,
  reviewProgress: 0,
  reviewTotal: 0,

  puzzleIdx: 0,
  puzzleStep: 0,
  puzzleSolved: false,
  puzzleFailed: false,
  puzzleRating: 1150,
  puzzleStreak: 0,
  puzzleHintLevel: 0,

  coachStatus: {
    classification: null as Classification | null,
    text: 'Choose your opponent strength and hit Play to start!',
  },

  settings: loadSettings(),
};

function loadSettings(): ChessSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      if (!BOARD_THEMES.some((t) => t.id === merged.boardTheme)) merged.boardTheme = 'green';
      if (!PIECE_SETS.some((p) => p.id === merged.pieceSet)) merged.pieceSet = 'neo';
      if (!SOUND_THEMES.some((s) => s.id === merged.soundTheme)) merged.soundTheme = 'default';
      return merged;
    }
  } catch {
    // Ignore storage issues
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings(): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(appState.settings));
  } catch {
    // Ignore
  }
}

// =========================================================
// DOM REFERENCES
// =========================================================
const elSquares = document.getElementById('board-squares') as HTMLDivElement;
const elPieces = document.getElementById('board-pieces') as HTMLDivElement;
const elArrows = document.getElementById('board-arrows') as unknown as SVGSVGElement;
const elBadges = document.getElementById('board-badges') as HTMLDivElement;
const elBoardStage = document.getElementById('board-stage') as HTMLDivElement;
const elPromoBackdrop = document.getElementById('promo-backdrop') as HTMLDivElement;
const elPromoColumn = document.getElementById('promo-column') as HTMLDivElement;
const elGameOverOverlay = document.getElementById('gameover-overlay') as HTMLDivElement;
const elDragGhost = document.getElementById('drag-ghost') as HTMLDivElement;
const elPanelTitle = document.getElementById('panel-title') as HTMLElement;
const elPanelTitleIcon = document.getElementById('panel-title-icon') as HTMLElement;
const elPanelBody = document.getElementById('panel-body') as HTMLDivElement;
const elEvalBar = document.getElementById('eval-bar') as HTMLDivElement;
const elEvalWhite = document.getElementById('eval-white') as HTMLDivElement;
const elEvalLabelTop = document.getElementById('eval-label-top') as HTMLSpanElement;
const elEvalLabelBottom = document.getElementById('eval-label-bottom') as HTMLSpanElement;

let squareElements: HTMLDivElement[][] = [];
let activePieces: ActivePieceDom[] = [];
let renderedPieceSet: PieceSetId = appState.settings.pieceSet;
let dragCtx: {
  pointerId: number;
  from: Square;
  startX: number;
  startY: number;
  moved: boolean;
  lastHoverKey: string | null;
} | null = null;
let clockTimer: number | null = null;
let toastTimer: number | null = null;
let evalAnalyzeToken = 0;

// =========================================================
// UTILITIES
// =========================================================
function showToast(msg: string): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('is-hidden');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.add('is-hidden'), 2300);
}

function getTimeControl(): TimeControlDef {
  return TIME_CONTROLS.find((t) => t.id === appState.timeControlId) || TIME_CONTROLS[0];
}

function formatClock(ms: number): string {
  const safe = Math.max(0, ms);
  const totalSec = Math.ceil(safe / 1000);
  if (safe < 20000 && safe > 0) {
    const tenths = Math.floor((safe % 1000) / 100);
    const secs = Math.floor(safe / 1000);
    return `0:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
  }
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSanWithFigurine(san: string): string {
  const first = san[0];
  if (first === 'K' || first === 'Q' || first === 'R' || first === 'B' || first === 'N') {
    return `${FIGURINE_SVG[first]}<span>${escapeHtml(san.slice(1))}</span>`;
  }
  return `<span>${escapeHtml(san)}</span>`;
}

function uciToSquares(uci: string): { from: Square; to: Square } | null {
  if (!uci || uci.length < 4) return null;
  const from = ChessRules.parseSquare(uci.slice(0, 2));
  const to = ChessRules.parseSquare(uci.slice(2, 4));
  if (!from || !to) return null;
  return { from, to };
}

function applySettingsToDom(): void {
  const s = appState.settings;
  sound.enabled = s.soundEnabled;
  sound.setTheme(s.soundTheme);
  preloadPieceSet(s.pieceSet);

  const theme = BOARD_THEMES.find((t) => t.id === s.boardTheme) || BOARD_THEMES[0];
  document.documentElement.style.setProperty('--sq-light', theme.light);
  document.documentElement.style.setProperty('--sq-dark', theme.dark);
  document.documentElement.style.setProperty('--coord-light', theme.light);
  document.documentElement.style.setProperty('--coord-dark', theme.dark);
  document.documentElement.style.setProperty('--board-img', `url('${theme.img}')`);

  const animMs = s.animationSpeed === 'fast' ? '85ms' : s.animationSpeed === 'off' ? '0ms' : '145ms';
  document.documentElement.style.setProperty('--piece-anim', animMs);

  elBoardStage.classList.toggle('coords-outside', s.coordsMode === 'outside');
  elBoardStage.classList.toggle('coords-off', s.coordsMode === 'off');

  const railSoundBtn = document.getElementById('rail-sound-btn');
  const railSoundIcon = document.getElementById('rail-sound-icon');
  if (railSoundIcon) railSoundIcon.innerHTML = s.soundEnabled ? UI_ICONS.soundOn : UI_ICONS.soundOff;
  if (railSoundBtn) railSoundBtn.classList.toggle('is-on', s.soundEnabled);

  const railEvalBtn = document.getElementById('rail-eval-btn');
  if (railEvalBtn) railEvalBtn.classList.toggle('is-on', s.showEvalBar);

  const hideEval = !s.showEvalBar || appState.mode === 'puzzle';
  elEvalBar.classList.toggle('is-hidden', hideEval);
}

// =========================================================
// BOARD RENDERING (REAL TEXTURES + SMOOTH PIECE SLIDES)
// =========================================================
function initBoardGrid(): void {
  elSquares.innerHTML = '';
  squareElements = Array.from({ length: 8 }, () => new Array<HTMLDivElement>(8));

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const sq = document.createElement('div');
      sq.className = 'cc-sq';
      sq.dataset.vr = String(vr);
      sq.dataset.vc = String(vc);

      sq.addEventListener('pointerdown', (ev) => onSquarePointerDown(ev, vr, vc));
      sq.addEventListener('contextmenu', (ev) => ev.preventDefault());

      elSquares.appendChild(sq);
      squareElements[vr][vc] = sq;
    }
  }
}

function getViewedState(): {
  isLive: boolean;
  board: (PieceCode | null)[][];
  entry: HistoryEntry | null;
  turn: Color;
  inCheck: boolean;
  kingSq: Square | null;
} {
  const h = appState.game.history;
  const isLive = appState.viewIdx === -1 || appState.viewIdx === h.length - 1;
  if (isLive) {
    const turn = appState.game.turn;
    const inCheck = appState.game.inCheck(turn);
    return {
      isLive: true,
      board: appState.game.board,
      entry: h.length ? h[h.length - 1] : null,
      turn,
      inCheck,
      kingSq: inCheck ? appState.game.findKing(turn) : null,
    };
  }

  if (appState.viewIdx === -2) {
    const initGame = new ChessRules(appState.game.initialFEN);
    return {
      isLive: false,
      board: initGame.board,
      entry: null,
      turn: initGame.turn,
      inCheck: false,
      kingSq: null,
    };
  }

  const entry = h[appState.viewIdx];
  const rules = new ChessRules(entry.fenAfter);
  const inCheck = rules.inCheck(rules.turn);
  return {
    isLive: false,
    board: entry.boardAfter,
    entry,
    turn: rules.turn,
    inCheck,
    kingSq: inCheck ? rules.findKing(rules.turn) : null,
  };
}

function renderBoard(): void {
  const viewed = getViewedState();
  const files = 'abcdefgh';
  const ranks = '87654321';
  const s = appState.settings;
  const hintSq = viewed.isLive && appState.hintUci ? uciToSquares(appState.hintUci) : null;

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const r = appState.flipped ? 7 - vr : vr;
      const c = appState.flipped ? 7 - vc : vc;
      const sq = squareElements[vr][vc];

      const isLight = (r + c) % 2 === 0;
      const cls = ['cc-sq', isLight ? 'light' : 'dark'];

      if (
        s.highlightLastMove &&
        viewed.entry &&
        ((viewed.entry.move.from.r === r && viewed.entry.move.from.c === c) ||
          (viewed.entry.move.to.r === r && viewed.entry.move.to.c === c))
      ) {
        cls.push('is-last');
      }

      if (viewed.isLive && appState.selected && appState.selected.r === r && appState.selected.c === c) {
        cls.push('is-selected');
      }

      if (viewed.kingSq && viewed.kingSq.r === r && viewed.kingSq.c === c) {
        cls.push('is-check');
      }

      if (
        viewed.isLive &&
        appState.premove &&
        ((appState.premove.from.r === r && appState.premove.from.c === c) ||
          (appState.premove.to.r === r && appState.premove.to.c === c))
      ) {
        cls.push('is-premove');
      }

      if (hintSq && ((hintSq.from.r === r && hintSq.from.c === c) || (hintSq.to.r === r && hintSq.to.c === c))) {
        cls.push('is-hint');
      }

      if (appState.markedSquares.has(`${r},${c}`)) {
        cls.push('is-marked');
      }

      sq.className = cls.join(' ');
      sq.dataset.r = String(r);
      sq.dataset.c = String(c);

      let inner = '';
      if (vc === 0) {
        inner += `<span class="cc-coord-rank">${ranks[r]}</span>`;
      }
      if (vr === 7) {
        inner += `<span class="cc-coord-file">${files[c]}</span>`;
      }

      if (viewed.isLive && s.showLegalMoves && appState.selected) {
        const match = appState.legalForSelected.find((m) => m.to.r === r && m.to.c === c);
        if (match) {
          inner += match.captured ? '<div class="cc-capture-ring"></div>' : '<div class="cc-move-dot"></div>';
        }
      }
      sq.innerHTML = inner;
    }
  }

  syncPieceLayer(viewed.board);
  renderBoardBadge(viewed.entry);
  renderArrowsLayer(viewed);
}

function syncPieceLayer(board: (PieceCode | null)[][]): void {
  const currentSet = appState.settings.pieceSet;
  if (renderedPieceSet !== currentSet) {
    for (const old of activePieces) old.el.remove();
    activePieces = [];
    renderedPieceSet = currentSet;
  }

  const targets: { code: PieceCode; r: number; c: number }[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p) targets.push({ code: p, r, c });
    }
  }

  const nextActive: ActivePieceDom[] = [];
  const usedOld = new Set<ActivePieceDom>();

  const remainingTargets: { code: PieceCode; r: number; c: number }[] = [];
  for (const t of targets) {
    const exact = activePieces.find(
      (a) => !usedOld.has(a) && a.code === t.code && a.r === t.r && a.c === t.c
    );
    if (exact) {
      usedOld.add(exact);
      positionPieceEl(exact.el, t.r, t.c, false);
      nextActive.push(exact);
    } else {
      remainingTargets.push(t);
    }
  }

  const stillRemaining: { code: PieceCode; r: number; c: number }[] = [];
  for (const t of remainingTargets) {
    const moved = activePieces.find((a) => !usedOld.has(a) && a.code === t.code);
    if (moved) {
      usedOld.add(moved);
      moved.r = t.r;
      moved.c = t.c;
      positionPieceEl(moved.el, t.r, t.c, false);
      nextActive.push(moved);
    } else {
      stillRemaining.push(t);
    }
  }

  for (const old of activePieces) {
    if (!usedOld.has(old)) {
      old.el.remove();
    }
  }

  for (const t of stillRemaining) {
    const div = document.createElement('div');
    div.className = 'cc-piece no-anim';
    div.innerHTML = renderPieceImg(t.code, currentSet);
    positionPieceEl(div, t.r, t.c, true);
    elPieces.appendChild(div);
    void div.offsetWidth;
    div.classList.remove('no-anim');
    nextActive.push({ el: div, code: t.code, r: t.r, c: t.c });
  }

  activePieces = nextActive;
}

function positionPieceEl(el: HTMLDivElement, r: number, c: number, instant: boolean): void {
  const vr = appState.flipped ? 7 - r : r;
  const vc = appState.flipped ? 7 - c : c;
  if (instant) el.classList.add('no-anim');
  el.style.transform = `translate(${vc * 100}%, ${vr * 100}%)`;
  const isDragged = dragCtx && dragCtx.from.r === r && dragCtx.from.c === c && dragCtx.moved;
  el.classList.toggle('is-ghosted', Boolean(isDragged));
}

function renderBoardBadge(entry: HistoryEntry | null): void {
  elBadges.innerHTML = '';
  if (!appState.settings.showBadges || !entry || !entry.classification) return;
  const meta = CLASSIFICATION_META[entry.classification];
  if (!meta) return;

  const vr = appState.flipped ? 7 - entry.move.to.r : entry.move.to.r;
  const vc = appState.flipped ? 7 - entry.move.to.c : entry.move.to.c;

  const badge = document.createElement('div');
  const cls = ['cc-board-badge'];
  if (vr === 0) cls.push('is-top-edge');
  if (vc === 7) cls.push('is-right-edge');
  badge.className = cls.join(' ');
  badge.style.left = `${(vc + 1) * 12.5}%`;
  badge.style.top = `${vr * 12.5}%`;
  badge.innerHTML = meta.badgeSvg;
  elBadges.appendChild(badge);
}

function renderArrowsLayer(viewed: ReturnType<typeof getViewedState>): void {
  elArrows.innerHTML = '';

  const allArrows: Arrow[] = [...appState.arrows];

  if (viewed.isLive && appState.hintUci) {
    const hSq = uciToSquares(appState.hintUci);
    if (hSq) {
      allArrows.push({ from: hSq.from, to: hSq.to, color: '#81b64c' });
    }
  }

  if (
    appState.nav === 'review' &&
    viewed.entry?.bestMoveUci &&
    viewed.entry.bestMoveUci !== viewed.entry.uci &&
    ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(viewed.entry.classification || '')
  ) {
    const bSq = uciToSquares(viewed.entry.bestMoveUci);
    if (bSq) {
      allArrows.push({ from: bSq.from, to: bSq.to, color: '#81b64c' });
    }
  }

  if (!allArrows.length) return;

  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const seenColors = new Set<string>();

  for (const arr of allArrows) {
    const id = `ah-${arr.color.replace('#', '')}`;
    if (!seenColors.has(arr.color)) {
      seenColors.add(arr.color);
      const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
      marker.setAttribute('id', id);
      marker.setAttribute('markerWidth', '3.8');
      marker.setAttribute('markerHeight', '3.8');
      marker.setAttribute('refX', '2.5');
      marker.setAttribute('refY', '1.9');
      marker.setAttribute('orient', 'auto');
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('points', '0 0, 3.8 1.9, 0 3.8');
      poly.setAttribute('fill', arr.color);
      marker.appendChild(poly);
      defs.appendChild(marker);
    }
  }
  elArrows.appendChild(defs);

  for (const arr of allArrows) {
    const vr1 = appState.flipped ? 7 - arr.from.r : arr.from.r;
    const vc1 = appState.flipped ? 7 - arr.from.c : arr.from.c;
    const vr2 = appState.flipped ? 7 - arr.to.r : arr.to.r;
    const vc2 = appState.flipped ? 7 - arr.to.c : arr.to.c;

    const x1 = vc1 * 100 + 50;
    const y1 = vr1 * 100 + 50;
    const x2 = vc2 * 100 + 50;
    const y2 = vr2 * 100 + 50;

    const dr = Math.abs(vr2 - vr1);
    const dc = Math.abs(vc2 - vc1);
    const isKnight = (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
    const markerRef = `url(#ah-${arr.color.replace('#', '')})`;

    if (isKnight) {
      const midX = dr === 2 ? x1 : x2;
      const midY = dr === 2 ? y2 : y1;
      const dx = x2 - midX;
      const dy = y2 - midY;
      const len = Math.hypot(dx, dy) || 1;
      const endX = x2 - (dx / len) * 20;
      const endY = y2 - (dy / len) * 20;

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x1} ${y1} L ${midX} ${midY} L ${endX} ${endY}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', arr.color);
      path.setAttribute('stroke-width', '16');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      path.setAttribute('opacity', '0.82');
      path.setAttribute('marker-end', markerRef);
      elArrows.appendChild(path);
    } else {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 15) continue;
      const startX = x1 + (dx / len) * 14;
      const startY = y1 + (dy / len) * 14;
      const endX = x2 - (dx / len) * 22;
      const endY = y2 - (dy / len) * 22;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(startX));
      line.setAttribute('y1', String(startY));
      line.setAttribute('x2', String(endX));
      line.setAttribute('y2', String(endY));
      line.setAttribute('stroke', arr.color);
      line.setAttribute('stroke-width', '16');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('opacity', '0.82');
      line.setAttribute('marker-end', markerRef);
      elArrows.appendChild(line);
    }
  }
}

// =========================================================
// POINTER INPUT: CLICK, DRAG-AND-DROP, PREMOVE, ARROWS
// =========================================================
function onSquarePointerDown(ev: PointerEvent, vr: number, vc: number): void {
  const r = appState.flipped ? 7 - vr : vr;
  const c = appState.flipped ? 7 - vc : vc;

  if (ev.button === 2) {
    appState.rightDragStart = { r, c };
    window.addEventListener('pointerup', onRightPointerUp, { once: true });
    return;
  }

  if (ev.button !== 0) return;

  if (appState.arrows.length || appState.markedSquares.size) {
    appState.arrows = [];
    appState.markedSquares.clear();
  }

  const hLen = appState.game.history.length;
  const isLive = appState.viewIdx === -1 || appState.viewIdx === hLen - 1;
  if (!isLive) {
    appState.viewIdx = -1;
    renderBoard();
    syncPanel();
    return;
  }

  if (!appState.active && appState.phase === 'playing') return;
  if (appState.phase === 'setup' && appState.nav === 'play') return;

  const piece = appState.game.board[r][c];
  const canMoveTurn =
    appState.mode === 'pvp'
      ? appState.game.turn
      : appState.mode === 'puzzle'
      ? appState.game.turn
      : appState.userColor;

  const canInteractPiece =
    piece &&
    piece[0] === canMoveTurn &&
    (appState.mode === 'pvp' ||
      (appState.mode === 'puzzle' && !appState.puzzleSolved) ||
      (appState.mode === 'bot' &&
        ((!appState.thinking && appState.game.turn === appState.userColor) ||
          (appState.thinking && appState.settings.premovesEnabled))));

  if (canInteractPiece) {
    ev.preventDefault();
    appState.selected = { r, c };
    appState.legalForSelected =
      appState.mode === 'bot' && appState.thinking
        ? []
        : appState.game.legalMovesFrom(r, c);
    renderBoard();

    const sqSize = elSquares.clientWidth / 8;
    elDragGhost.innerHTML = renderPieceImg(piece, appState.settings.pieceSet);
    elDragGhost.style.width = `${sqSize * 0.98}px`;
    elDragGhost.style.height = `${sqSize * 0.98}px`;
    elDragGhost.style.left = `${ev.clientX}px`;
    elDragGhost.style.top = `${ev.clientY}px`;
    elDragGhost.style.display = 'none';

    dragCtx = {
      pointerId: ev.pointerId,
      from: { r, c },
      startX: ev.clientX,
      startY: ev.clientY,
      moved: false,
      lastHoverKey: null,
    };

    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', onDragEnd);
    return;
  }

  handleSquareTap(r, c);
}

function onRightPointerUp(ev: PointerEvent): void {
  if (!appState.rightDragStart) return;
  const start = appState.rightDragStart;
  appState.rightDragStart = null;

  const rect = elSquares.getBoundingClientRect();
  if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) {
    return;
  }

  const vc = Math.max(0, Math.min(7, Math.floor(((ev.clientX - rect.left) / rect.width) * 8)));
  const vr = Math.max(0, Math.min(7, Math.floor(((ev.clientY - rect.top) / rect.height) * 8)));
  const tr = appState.flipped ? 7 - vr : vr;
  const tc = appState.flipped ? 7 - vc : vc;

  if (start.r === tr && start.c === tc) {
    const key = `${tr},${tc}`;
    if (appState.markedSquares.has(key)) appState.markedSquares.delete(key);
    else appState.markedSquares.add(key);
  } else {
    const idx = appState.arrows.findIndex(
      (a) => a.from.r === start.r && a.from.c === start.c && a.to.r === tr && a.to.c === tc && a.color === '#ffa400'
    );
    if (idx >= 0) appState.arrows.splice(idx, 1);
    else appState.arrows.push({ from: start, to: { r: tr, c: tc }, color: '#ffa400' });
  }
  renderBoard();
}

function onDragMove(ev: PointerEvent): void {
  if (!dragCtx || ev.pointerId !== dragCtx.pointerId) return;
  if (!dragCtx.moved && Math.hypot(ev.clientX - dragCtx.startX, ev.clientY - dragCtx.startY) > 5) {
    dragCtx.moved = true;
    elDragGhost.style.display = 'block';
    const pieceDom = activePieces.find(
      (a) => a.r === dragCtx!.from.r && a.c === dragCtx!.from.c
    );
    if (pieceDom) pieceDom.el.classList.add('is-ghosted');
  }

  if (!dragCtx.moved) return;
  elDragGhost.style.left = `${ev.clientX}px`;
  elDragGhost.style.top = `${ev.clientY}px`;

  clearHoverOutline();
  const rect = elSquares.getBoundingClientRect();
  if (ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
    const vc = Math.floor(((ev.clientX - rect.left) / rect.width) * 8);
    const vr = Math.floor(((ev.clientY - rect.top) / rect.height) * 8);
    if (vr >= 0 && vr < 8 && vc >= 0 && vc < 8) {
      squareElements[vr][vc].classList.add('is-drag-hover');
      dragCtx.lastHoverKey = `${vr},${vc}`;
    }
  }
}

function clearHoverOutline(): void {
  if (!dragCtx?.lastHoverKey) return;
  const [vr, vc] = dragCtx.lastHoverKey.split(',').map(Number);
  squareElements[vr]?.[vc]?.classList.remove('is-drag-hover');
  dragCtx.lastHoverKey = null;
}

function onDragEnd(ev: PointerEvent): void {
  if (!dragCtx || ev.pointerId !== dragCtx.pointerId) return;
  const ctx = dragCtx;
  clearHoverOutline();
  dragCtx = null;
  elDragGhost.style.display = 'none';
  window.removeEventListener('pointermove', onDragMove);
  window.removeEventListener('pointerup', onDragEnd);

  if (!ctx.moved) {
    renderBoard();
    return;
  }

  const rect = elSquares.getBoundingClientRect();
  if (ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
    const vc = Math.max(0, Math.min(7, Math.floor(((ev.clientX - rect.left) / rect.width) * 8)));
    const vr = Math.max(0, Math.min(7, Math.floor(((ev.clientY - rect.top) / rect.height) * 8)));
    const tr = appState.flipped ? 7 - vr : vr;
    const tc = appState.flipped ? 7 - vc : vc;

    if (tr !== ctx.from.r || tc !== ctx.from.c) {
      if (appState.mode === 'bot' && appState.thinking && appState.settings.premovesEnabled) {
        queuePremove(ctx.from, { r: tr, c: tc });
        return;
      }

      const candidates = appState.legalForSelected.filter((m) => m.to.r === tr && m.to.c === tc);
      if (candidates.length > 0) {
        dispatchMoveCandidates(candidates);
        return;
      }
    }
  }

  renderBoard();
}

function handleSquareTap(r: number, c: number): void {
  if (appState.mode === 'bot' && appState.thinking && appState.settings.premovesEnabled) {
    if (appState.selected && (appState.selected.r !== r || appState.selected.c !== c)) {
      queuePremove(appState.selected, { r, c });
      return;
    }
    appState.selected = null;
    appState.premove = null;
    renderBoard();
    return;
  }

  if (appState.selected) {
    const candidates = appState.legalForSelected.filter((m) => m.to.r === r && m.to.c === c);
    if (candidates.length > 0) {
      dispatchMoveCandidates(candidates);
      return;
    }
  }

  appState.selected = null;
  appState.legalForSelected = [];
  renderBoard();
}

function queuePremove(from: Square, to: Square): void {
  appState.premove = { from, to };
  appState.selected = null;
  appState.legalForSelected = [];
  sound.premove();
  renderBoard();
}

function dispatchMoveCandidates(candidates: Move[]): void {
  if (candidates.length === 1) {
    commitPlayerMove(candidates[0]);
    return;
  }

  appState.pendingPromo = candidates;
  const dest = candidates[0].to;
  const vr = appState.flipped ? 7 - dest.r : dest.r;
  const vc = appState.flipped ? 7 - dest.c : dest.c;
  const promoColor = candidates[0].piece[0] as Color;

  const order: ('Q' | 'N' | 'R' | 'B')[] = ['Q', 'N', 'R', 'B'];
  elPromoColumn.innerHTML = '';

  const buildChoices = () => {
    for (const pt of order) {
      const move = candidates.find((m) => m.promotion === pt);
      if (!move) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc-promo-choice';
      btn.innerHTML = renderPieceImg(`${promoColor}${pt}` as PieceCode, appState.settings.pieceSet);
      btn.onclick = () => {
        elPromoBackdrop.classList.add('is-hidden');
        appState.pendingPromo = null;
        commitPlayerMove(move);
      };
      elPromoColumn.appendChild(btn);
    }
  };

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'cc-promo-cancel';
  cancelBtn.innerHTML = UI_ICONS.close;
  cancelBtn.onclick = () => {
    elPromoBackdrop.classList.add('is-hidden');
    appState.pendingPromo = null;
    appState.selected = null;
    appState.legalForSelected = [];
    renderBoard();
  };

  elPromoColumn.style.left = `${vc * 12.5}%`;
  if (vr <= 3) {
    elPromoColumn.style.top = `${vr * 12.5}%`;
    elPromoColumn.style.bottom = 'auto';
    buildChoices();
    elPromoColumn.appendChild(cancelBtn);
  } else {
    elPromoColumn.style.top = 'auto';
    elPromoColumn.style.bottom = `${(7 - vr) * 12.5}%`;
    elPromoColumn.appendChild(cancelBtn);
    buildChoices();
  }

  elPromoBackdrop.classList.remove('is-hidden');
}

// =========================================================
// GAMEPLAY FLOW, LIVE STOCKFISH EVAL & BOT TURN
// =========================================================
function playMoveSound(move: Move, san: string, isOpponent: boolean): void {
  if (san.endsWith('#')) {
    sound.gameEnd();
  } else if (san.endsWith('+')) {
    sound.check();
  } else if (move.promotion) {
    sound.promote();
  } else if (move.castle) {
    sound.castle();
  } else if (move.captured) {
    sound.capture();
  } else if (isOpponent) {
    sound.moveOpponent();
  } else {
    sound.moveSelf();
  }
}

function commitPlayerMove(move: Move): void {
  if (appState.mode === 'puzzle') {
    handlePuzzleAttempt(move);
    return;
  }

  const session = appState.gameSessionId;
  const mover = move.piece[0] as Color;

  const tc = getTimeControl();
  if (tc.baseSec > 0 && appState.game.history.length > 0) {
    if (mover === 'w') appState.whiteMs += tc.incSec * 1000;
    else appState.blackMs += tc.incSec * 1000;
  }

  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;
  appState.viewIdx = -1;
  appState.resignConfirm = false;

  const evalBefore = evalEngine.getCached(appState.game.toFEN()) || appState.latestEval;
  const entry = appState.game.makeMove(move);
  entry.evalBefore = evalBefore;

  const sanHistory = appState.game.history.map((h) => h.san);
  const opening = detectOpening(sanHistory);
  entry.openingName = opening.name;
  entry.openingEco = opening.eco;

  const isOpponentMove = appState.mode === 'bot' && mover !== appState.userColor;
  playMoveSound(move, entry.san, isOpponentMove);

  if (appState.mode === 'pvp' && appState.settings.autoFlipPvp) {
    appState.flipped = appState.game.turn === 'b';
  }

  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncPanel();

  const outcome = appState.game.getOutcome();
  if (outcome.over) {
    finishMatch(outcome.winner, outcome.reason);
    evaluateEntryAsync(entry, sanHistory, session);
    return;
  }

  evaluateEntryAsync(entry, sanHistory, session);

  if (appState.mode === 'bot' && appState.active && appState.game.turn !== appState.userColor) {
    triggerBotMove(session);
  }
}

async function evaluateEntryAsync(
  entry: HistoryEntry,
  sanHistory: string[],
  session: number
): Promise<void> {
  const token = ++evalAnalyzeToken;
  const rulesBefore = new ChessRules(entry.fenBefore);
  let evalBefore = entry.evalBefore || evalEngine.getCached(entry.fenBefore);

  if (!evalBefore) {
    evalBefore = await evalEngine.analyzePosition(entry.fenBefore, { depth: 11, movetime: 260 });
    if (session !== appState.gameSessionId) return;
    entry.evalBefore = evalBefore;
  }

  const evalAfter = await evalEngine.analyzePosition(entry.fenAfter, {
    depth: 13,
    movetime: 480,
    onUpdate: (live) => {
      if (session === appState.gameSessionId && token === evalAnalyzeToken && appState.viewIdx === -1) {
        appState.latestEval = live;
        syncEvalBar();
      }
    },
  });

  if (session !== appState.gameSessionId || !evalAfter) return;
  entry.evalAfter = evalAfter;

  if (token === evalAnalyzeToken && appState.viewIdx === -1) {
    appState.latestEval = evalAfter;
    syncEvalBar();
  }

  if (evalBefore?.bestMove) {
    entry.bestMoveUci = evalBefore.bestMove;
    const bm = rulesBefore.uciToMove(evalBefore.bestMove);
    if (bm) entry.bestMoveSan = rulesBefore.toSAN(bm);
  }

  const clsRes = classifyPlayedMove({
    fenBefore: entry.fenBefore,
    fenAfter: entry.fenAfter,
    move: entry.move,
    uci: entry.uci,
    san: entry.san,
    evalBefore,
    evalAfter,
    sanHistory,
  });

  entry.classification = clsRes.classification;
  entry.epBefore = clsRes.epBefore;
  entry.epAfter = clsRes.epAfter;
  entry.epLoss = clsRes.epLoss;
  entry.coachText = generateCoachComment({
    san: entry.san,
    classification: clsRes.classification,
    move: entry.move,
    bestMoveSan: entry.bestMoveSan,
    openingName: entry.openingName,
  });

  if (appState.phase === 'playing' && appState.nav === 'play') {
    appState.coachStatus = {
      classification: entry.classification,
      text: entry.coachText,
    };
    renderBoard();
    syncPanel();
  }
}

async function triggerBotMove(session: number): Promise<void> {
  appState.thinking = true;
  syncPlayerBars();

  const botColor: Color = appState.userColor === 'w' ? 'b' : 'w';
  const lastEntry = appState.game.history[appState.game.history.length - 1];
  const legalMoves = appState.game.legalMoves(botColor);
  const botRemainingMs = botColor === 'w' ? appState.whiteMs : appState.blackMs;

  const uci = await botEngine.chooseMove(appState.game.toFEN(), {
    elo: appState.elo,
    botColor,
    legalMoves,
    plyCount: appState.game.history.length,
    isInCheck: appState.game.inCheck(botColor),
    lastWasCapture: Boolean(lastEntry?.move.captured),
    timeControlSec: getTimeControl().baseSec,
    botRemainingMs,
  });

  if (session !== appState.gameSessionId || !appState.active) return;

  appState.thinking = false;
  syncPlayerBars();

  const move = (uci && appState.game.uciToMove(uci)) || legalMoves[0];
  if (!move) return;

  commitPlayerMove(move);

  if (appState.active && appState.premove && appState.game.turn === appState.userColor) {
    const pm = appState.premove;
    appState.premove = null;
    const candidates = appState.game
      .legalMoves(appState.userColor)
      .filter((m) => m.from.r === pm.from.r && m.from.c === pm.from.c && m.to.r === pm.to.r && m.to.c === pm.to.c);

    if (candidates.length > 0) {
      const chosen = candidates.find((m) => m.promotion === 'Q') || candidates[0];
      setTimeout(() => {
        if (session === appState.gameSessionId && appState.active) {
          commitPlayerMove(chosen);
        }
      }, 90);
    } else {
      renderBoard();
    }
  }
}

function startGameFromSetup(): void {
  appState.gameSessionId++;
  botEngine.cancel();
  evalEngine.cancel();

  appState.mode = appState.setupMode;
  appState.phase = 'playing';
  appState.nav = 'play';
  appState.game.reset();

  if (appState.mode === 'bot') {
    if (appState.playAs === 'random') {
      appState.userColor = Math.random() < 0.5 ? 'w' : 'b';
    } else {
      appState.userColor = appState.playAs;
    }
    appState.flipped = appState.userColor === 'b';
  } else {
    appState.userColor = 'w';
    appState.flipped = false;
  }

  const tc = getTimeControl();
  appState.whiteMs = tc.baseSec * 1000;
  appState.blackMs = tc.baseSec * 1000;
  appState.lastTickAt = performance.now();
  appState.lowWarnedW = false;
  appState.lowWarnedB = false;

  appState.selected = null;
  appState.legalForSelected = [];
  appState.viewIdx = -1;
  appState.active = true;
  appState.thinking = false;
  appState.resultOutcome = null;
  appState.premove = null;
  appState.hintUci = null;
  appState.pendingPromo = null;
  appState.resignConfirm = false;
  appState.arrows = [];
  appState.markedSquares.clear();
  appState.latestEval = { cp: 20, mate: null, depth: 0 };

  appState.coachStatus = {
    classification: null,
    text:
      appState.mode === 'bot'
        ? `Playing vs Stockfish 19 (${appState.elo} Elo). Good luck!`
        : `${appState.pvpWhiteName || 'Player 1'} vs ${appState.pvpBlackName || 'Player 2'}. White to move.`,
  };

  elGameOverOverlay.classList.add('is-hidden');
  elPromoBackdrop.classList.add('is-hidden');

  sound.gameStart();
  applySettingsToDom();
  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncEvalBar();
  syncPanel();
  startClockLoop();

  evalEngine.analyzePosition(appState.game.toFEN(), { depth: 12, movetime: 300 });

  if (appState.mode === 'bot' && appState.userColor === 'b') {
    triggerBotMove(appState.gameSessionId);
  }
}

function finishMatch(winner: Color | 'draw', reason: string): void {
  appState.active = false;
  appState.thinking = false;
  appState.premove = null;
  appState.resultOutcome = { winner, reason };
  botEngine.cancel();
  stopClockLoop();

  sound.gameEnd();
  syncPlayerBars();
  syncClocks();
  syncEvalBar();
  syncPanel();

  const titleEl = document.getElementById('gameover-title')!;
  const reasonEl = document.getElementById('gameover-reason')!;
  const headerEl = document.getElementById('gameover-header')!;
  const playersEl = document.getElementById('gameover-players')!;

  headerEl.className = 'cc-gameover-header';
  if (winner === 'draw') {
    titleEl.textContent = 'Draw';
    headerEl.classList.add('is-draw');
  } else if (appState.mode === 'pvp') {
    titleEl.textContent = winner === 'w' ? `${appState.pvpWhiteName || 'White'} Won` : `${appState.pvpBlackName || 'Black'} Won`;
  } else if (winner === appState.userColor) {
    titleEl.textContent = 'You Won!';
  } else {
    titleEl.textContent = `Stockfish (${appState.elo}) Won`;
    headerEl.classList.add('is-loss');
  }

  reasonEl.textContent = `by ${reason}`;

  const wLabel =
    appState.mode === 'pvp'
      ? appState.pvpWhiteName || 'White'
      : appState.userColor === 'w'
      ? 'You'
      : `Stockfish (${appState.elo})`;
  const bLabel =
    appState.mode === 'pvp'
      ? appState.pvpBlackName || 'Black'
      : appState.userColor === 'b'
      ? 'You'
      : `Stockfish (${appState.elo})`;

  const scoreStr = winner === 'w' ? '1 - 0' : winner === 'b' ? '0 - 1' : '1/2 - 1/2';
  playersEl.innerHTML = `<span>${escapeHtml(wLabel)}</span><span>${scoreStr}</span><span>${escapeHtml(bLabel)}</span>`;

  elGameOverOverlay.classList.remove('is-hidden');
}

function startClockLoop(): void {
  stopClockLoop();
  if (getTimeControl().baseSec === 0) return;
  appState.lastTickAt = performance.now();

  clockTimer = window.setInterval(() => {
    if (!appState.active || appState.game.history.length === 0) {
      appState.lastTickAt = performance.now();
      return;
    }
    const now = performance.now();
    const delta = now - appState.lastTickAt;
    appState.lastTickAt = now;

    if (appState.game.turn === 'w') {
      appState.whiteMs = Math.max(0, appState.whiteMs - delta);
      if (!appState.lowWarnedW && appState.whiteMs > 0 && appState.whiteMs <= 10000) {
        appState.lowWarnedW = true;
        sound.tenSeconds();
      }
      if (appState.whiteMs === 0) {
        finishMatch('b', 'Timeout');
        return;
      }
    } else {
      appState.blackMs = Math.max(0, appState.blackMs - delta);
      if (!appState.lowWarnedB && appState.blackMs > 0 && appState.blackMs <= 10000) {
        appState.lowWarnedB = true;
        sound.tenSeconds();
      }
      if (appState.blackMs === 0) {
        finishMatch('w', 'Timeout');
        return;
      }
    }
    syncClocks();
  }, 100);
}

function stopClockLoop(): void {
  if (clockTimer !== null) {
    window.clearInterval(clockTimer);
    clockTimer = null;
  }
}

// =========================================================
// SYNC PLAYER BARS, CLOCKS, EVAL BAR
// =========================================================
function syncPlayerBars(): void {
  const topAvatar = document.getElementById('top-avatar')!;
  const bottomAvatar = document.getElementById('bottom-avatar')!;
  const topName = document.getElementById('top-name')!;
  const bottomName = document.getElementById('bottom-name')!;
  const topElo = document.getElementById('top-elo')!;
  const bottomElo = document.getElementById('bottom-elo')!;
  const thinkingBadge = document.getElementById('thinking-badge')!;

  const topColor: Color = appState.flipped ? 'w' : 'b';
  const bottomColor: Color = appState.flipped ? 'b' : 'w';

  if (appState.mode === 'puzzle') {
    const puz = PUZZLES[appState.puzzleIdx];
    topAvatar.innerHTML = AVATAR_ENGINE;
    bottomAvatar.innerHTML = AVATAR_USER;
    topName.textContent = 'Opponent';
    topElo.textContent = `(${puz.rating})`;
    bottomName.textContent = 'You';
    bottomElo.textContent = `(${appState.puzzleRating})`;
    thinkingBadge.classList.add('is-hidden');
  } else if (appState.mode === 'pvp') {
    const wName = appState.pvpWhiteName || 'Player 1';
    const bName = appState.pvpBlackName || 'Player 2';
    topAvatar.innerHTML = topColor === 'w' ? AVATAR_WHITE : AVATAR_BLACK;
    bottomAvatar.innerHTML = bottomColor === 'w' ? AVATAR_WHITE : AVATAR_BLACK;
    topName.textContent = topColor === 'w' ? wName : bName;
    bottomName.textContent = bottomColor === 'w' ? wName : bName;
    topElo.textContent = topColor === 'w' ? '(White)' : '(Black)';
    bottomElo.textContent = bottomColor === 'w' ? '(White)' : '(Black)';
    thinkingBadge.classList.add('is-hidden');
  } else {
    const botColor: Color = appState.userColor === 'w' ? 'b' : 'w';
    const botOnTop = topColor === botColor;
    topAvatar.innerHTML = botOnTop ? AVATAR_ENGINE : AVATAR_USER;
    bottomAvatar.innerHTML = botOnTop ? AVATAR_USER : AVATAR_ENGINE;
    topName.textContent = botOnTop ? 'Stockfish 19' : 'You';
    topElo.textContent = botOnTop ? `(${appState.elo})` : '';
    bottomName.textContent = botOnTop ? 'You' : 'Stockfish 19';
    bottomElo.textContent = botOnTop ? '' : `(${appState.elo})`;
    thinkingBadge.classList.toggle('is-hidden', !(appState.thinking && botOnTop));
  }

  const viewed = getViewedState();
  const mat = appState.game.getMaterialInfo(viewed.board);

  const renderCapRow = (color: Color): string => {
    const pieces = color === 'w' ? mat.capturedByWhite : mat.capturedByBlack;
    const adv = color === 'w' ? mat.whiteAdvantage : mat.blackAdvantage;
    let html = pieces
      .map((p) => `<span class="cc-cap-piece">${renderPieceImg(p, appState.settings.pieceSet)}</span>`)
      .join('');
    if (adv > 0) html += `<span class="cc-cap-adv">+${adv}</span>`;
    return html;
  };

  document.getElementById('top-captured')!.innerHTML = renderCapRow(topColor);
  document.getElementById('bottom-captured')!.innerHTML = renderCapRow(bottomColor);
}

function syncClocks(): void {
  const tc = getTimeControl();
  const topEl = document.getElementById('top-clock')!;
  const bottomEl = document.getElementById('bottom-clock')!;

  if (appState.mode === 'puzzle' || tc.baseSec === 0 || appState.phase === 'setup') {
    topEl.classList.add('is-hidden');
    bottomEl.classList.add('is-hidden');
    return;
  }

  topEl.classList.remove('is-hidden');
  bottomEl.classList.remove('is-hidden');

  const topColor: Color = appState.flipped ? 'w' : 'b';
  const bottomColor: Color = appState.flipped ? 'b' : 'w';

  const topMs = topColor === 'w' ? appState.whiteMs : appState.blackMs;
  const bottomMs = bottomColor === 'w' ? appState.whiteMs : appState.blackMs;

  topEl.textContent = formatClock(topMs);
  bottomEl.textContent = formatClock(bottomMs);

  const updateClockCls = (el: HTMLElement, col: Color, ms: number) => {
    const isTurn = appState.active && appState.game.turn === col && appState.game.history.length > 0;
    const cls = ['cc-clock'];
    if (isTurn) cls.push(col === 'w' ? 'is-active-w' : 'is-active-b');
    else cls.push('is-idle');
    if (appState.active && ms > 0 && ms < 20000) cls.push('is-danger');
    el.className = cls.join(' ');
  };

  updateClockCls(topEl, topColor, topMs);
  updateClockCls(bottomEl, bottomColor, bottomMs);
}

function syncEvalBar(): void {
  const viewed = getViewedState();
  let score = appState.latestEval;
  if (!viewed.isLive && viewed.entry?.evalAfter) {
    score = viewed.entry.evalAfter;
  } else if (appState.viewIdx === -2) {
    score = { cp: 20, mate: null, depth: 0 };
  }

  const pct = evalToBarPercent(score);
  elEvalWhite.style.height = `${pct}%`;
  elEvalBar.classList.toggle('is-flipped', appState.flipped);

  const outcomeWinner =
    viewed.isLive && appState.resultOutcome ? appState.resultOutcome.winner : null;
  const lbl = formatBarEvalLabel(score, outcomeWinner);

  elEvalLabelTop.textContent = '';
  elEvalLabelBottom.textContent = '';

  if (lbl.favored === 'w') {
    if (appState.flipped) {
      elEvalLabelTop.textContent = lbl.text;
      elEvalLabelTop.className = 'cc-eval-label is-top on-light';
    } else {
      elEvalLabelBottom.textContent = lbl.text;
      elEvalLabelBottom.className = 'cc-eval-label is-bottom on-light';
    }
  } else {
    if (appState.flipped) {
      elEvalLabelBottom.textContent = lbl.text;
      elEvalLabelBottom.className = 'cc-eval-label is-bottom on-dark';
    } else {
      elEvalLabelTop.textContent = lbl.text;
      elEvalLabelTop.className = 'cc-eval-label is-top on-dark';
    }
  }
}

// =========================================================
// RIGHT SIDEBAR PANEL RENDERERS
// =========================================================
function syncPanel(): void {
  document.querySelectorAll<HTMLButtonElement>('.cc-nav-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === appState.nav);
  });

  if (appState.nav === 'play') {
    if (appState.phase === 'setup') {
      renderSetupPanel();
    } else {
      renderPlayingPanel();
    }
  } else if (appState.nav === 'review') {
    renderReviewPanel();
  } else if (appState.nav === 'puzzles') {
    renderPuzzlesPanel();
  } else if (appState.nav === 'openings') {
    renderOpeningsPanel();
  }
}

function renderSetupPanel(): void {
  elPanelTitleIcon.innerHTML = appState.setupMode === 'bot' ? UI_ICONS.cpu : UI_ICONS.pvp;
  elPanelTitle.textContent = appState.setupMode === 'bot' ? 'Play Computer' : '1v1 Local';

  const tier = getEloTierLabel(appState.elo);
  const pct = (((appState.elo - 250) / (3200 - 250)) * 100).toFixed(1);
  const coachMsg =
    appState.setupMode === 'bot'
      ? `Set my strength anywhere from 250 to 3200 Elo. Currently tuned to ${appState.elo} (${tier}).`
      : 'Pass & Play locally on the same board, with optional clocks and auto-flip.';

  const pSet = appState.settings.pieceSet;

  elPanelBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${appState.setupMode === 'bot' ? AVATAR_ENGINE : AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        <div class="cc-coach-text">${escapeHtml(coachMsg)}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-mode-tabs">
        <button type="button" class="cc-mode-tab ${appState.setupMode === 'bot' ? 'is-active' : ''}" id="setup-mode-bot">
          ${UI_ICONS.cpu}
          <span>vs Computer</span>
        </button>
        <button type="button" class="cc-mode-tab ${appState.setupMode === 'pvp' ? 'is-active' : ''}" id="setup-mode-pvp">
          ${UI_ICONS.pvp}
          <span>1v1 Local</span>
        </button>
      </div>

      ${
        appState.setupMode === 'bot'
          ? `
        <div class="cc-card">
          <div class="cc-elo-header">
            <span class="cc-section-label" style="margin-bottom:0;">Engine Rating</span>
            <div class="cc-elo-readout">
              <span class="cc-elo-num" id="elo-num-display">${appState.elo}</span>
              <span class="cc-elo-tier" id="elo-tier-display">${tier}</span>
            </div>
          </div>
          <input type="range" min="250" max="3200" step="25" value="${appState.elo}" class="cc-slider" id="elo-slider" style="--pct:${pct}%" aria-label="Engine Elo Rating" />
          <div class="cc-elo-presets">
            ${ELO_PRESETS.map(
              (p) =>
                `<button type="button" class="cc-elo-preset ${appState.elo === p ? 'is-active' : ''}" data-elo-preset="${p}">${p === 3200 ? 'Max' : p}</button>`
            ).join('')}
          </div>
        </div>

        <div>
          <div class="cc-section-label">I Play As</div>
          <div class="cc-color-grid">
            <button type="button" class="cc-color-btn ${appState.playAs === 'w' ? 'is-active' : ''}" data-play-as="w">
              ${renderPieceImg('wK', pSet)}
              <span>White</span>
            </button>
            <button type="button" class="cc-color-btn ${appState.playAs === 'random' ? 'is-active' : ''}" data-play-as="random">
              ${UI_ICONS.colorRandom}
              <span>Random</span>
            </button>
            <button type="button" class="cc-color-btn ${appState.playAs === 'b' ? 'is-active' : ''}" data-play-as="b">
              ${renderPieceImg('bK', pSet)}
              <span>Black</span>
            </button>
          </div>
        </div>
      `
          : `
        <div class="cc-card" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <div class="cc-section-label">White Player</div>
            <input type="text" class="cc-input" id="pvp-white-input" value="${escapeHtml(appState.pvpWhiteName)}" maxlength="24" />
          </div>
          <div>
            <div class="cc-section-label">Black Player</div>
            <input type="text" class="cc-input" id="pvp-black-input" value="${escapeHtml(appState.pvpBlackName)}" maxlength="24" />
          </div>
          <div class="cc-toggle-row">
            <span>Auto-Flip Board Each Turn</span>
            <button type="button" class="cc-switch ${appState.settings.autoFlipPvp ? 'is-on' : ''}" id="setup-autoflip-toggle" aria-label="Toggle Auto Flip"></button>
          </div>
        </div>
      `
      }

      <div>
        <div class="cc-section-label">Time Control</div>
        <div class="cc-tc-grid">
          ${TIME_CONTROLS.map(
            (tc) =>
              `<button type="button" class="cc-tc-btn ${appState.timeControlId === tc.id ? 'is-active' : ''}" data-tc-id="${tc.id}">${tc.label}</button>`
          ).join('')}
        </div>
      </div>

      <div class="cc-card">
        <div class="cc-toggle-row">
          <span>Instant Evaluation Bar</span>
          <button type="button" class="cc-switch ${appState.settings.showEvalBar ? 'is-on' : ''}" id="setup-eval-toggle" aria-label="Toggle Instant Evaluation"></button>
        </div>
        <div class="cc-toggle-row">
          <span>Move Classification Badges</span>
          <button type="button" class="cc-switch ${appState.settings.showBadges ? 'is-on' : ''}" id="setup-badges-toggle" aria-label="Toggle Move Badges"></button>
        </div>
      </div>
    </div>

    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="start-play-btn">Play</button>
    </div>
  `;

  document.getElementById('setup-mode-bot')?.addEventListener('click', () => {
    appState.setupMode = 'bot';
    syncPanel();
  });

  document.getElementById('setup-mode-pvp')?.addEventListener('click', () => {
    appState.setupMode = 'pvp';
    syncPanel();
  });

  const slider = document.getElementById('elo-slider') as HTMLInputElement | null;
  if (slider) {
    slider.addEventListener('input', () => {
      appState.elo = Number(slider.value);
      const p = (((appState.elo - 250) / (3200 - 250)) * 100).toFixed(1);
      slider.style.setProperty('--pct', `${p}%`);
      const numEl = document.getElementById('elo-num-display');
      const tierEl = document.getElementById('elo-tier-display');
      if (numEl) numEl.textContent = String(appState.elo);
      if (tierEl) tierEl.textContent = getEloTierLabel(appState.elo);
      document.querySelectorAll<HTMLButtonElement>('[data-elo-preset]').forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.eloPreset) === appState.elo);
      });
      syncPlayerBars();
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-elo-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.elo = Number(btn.dataset.eloPreset);
      syncPanel();
      syncPlayerBars();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-play-as]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.playAs = btn.dataset.playAs as 'w' | 'b' | 'random';
      syncPanel();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-tc-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.timeControlId = btn.dataset.tcId || 'untimed';
      syncPanel();
    });
  });

  const wInp = document.getElementById('pvp-white-input') as HTMLInputElement | null;
  const bInp = document.getElementById('pvp-black-input') as HTMLInputElement | null;
  wInp?.addEventListener('input', () => {
    appState.pvpWhiteName = wInp.value;
    syncPlayerBars();
  });
  bInp?.addEventListener('input', () => {
    appState.pvpBlackName = bInp.value;
    syncPlayerBars();
  });

  document.getElementById('setup-autoflip-toggle')?.addEventListener('click', () => {
    appState.settings.autoFlipPvp = !appState.settings.autoFlipPvp;
    saveSettings();
    syncPanel();
  });

  document.getElementById('setup-eval-toggle')?.addEventListener('click', () => {
    appState.settings.showEvalBar = !appState.settings.showEvalBar;
    saveSettings();
    applySettingsToDom();
    syncPanel();
  });

  document.getElementById('setup-badges-toggle')?.addEventListener('click', () => {
    appState.settings.showBadges = !appState.settings.showBadges;
    saveSettings();
    renderBoard();
    syncPanel();
  });

  document.getElementById('start-play-btn')?.addEventListener('click', startGameFromSetup);
}

function renderPlayingPanel(): void {
  elPanelTitleIcon.innerHTML = appState.mode === 'bot' ? UI_ICONS.cpu : UI_ICONS.pvp;
  elPanelTitle.textContent = appState.mode === 'bot' ? `Stockfish (${appState.elo})` : 'Pass & Play';

  const h = appState.game.history;
  const sanList = h.map((e) => e.san);
  const opening = detectOpening(sanList);
  const activeIdx = appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;
  const clsMeta = appState.coachStatus.classification
    ? CLASSIFICATION_META[appState.coachStatus.classification]
    : null;

  let movesHtml = '';
  if (!h.length) {
    movesHtml = `<div class="cc-moves-empty">Make a move on the board to begin the game.</div>`;
  } else {
    for (let i = 0; i < h.length; i += 2) {
      const num = Math.floor(i / 2) + 1;
      const wEntry = h[i];
      const bEntry = h[i + 1];
      const wBadge =
        appState.settings.showBadges && wEntry.classification
          ? `<span class="cc-move-badge-inline">${CLASSIFICATION_META[wEntry.classification].badgeSvg}</span>`
          : '';
      const bBadge =
        bEntry && appState.settings.showBadges && bEntry.classification
          ? `<span class="cc-move-badge-inline">${CLASSIFICATION_META[bEntry.classification].badgeSvg}</span>`
          : '';

      movesHtml += `
        <div class="cc-move-row ${num % 2 === 0 ? 'is-alt' : ''}">
          <span class="cc-move-num">${num}.</span>
          <button type="button" class="cc-move-cell ${activeIdx === i ? 'is-active' : ''}" data-jump-idx="${i}">
            ${renderSanWithFigurine(wEntry.san)}
            ${wBadge}
          </button>
          ${
            bEntry
              ? `<button type="button" class="cc-move-cell ${activeIdx === i + 1 ? 'is-active' : ''}" data-jump-idx="${i + 1}">
                  ${renderSanWithFigurine(bEntry.san)}
                  ${bBadge}
                </button>`
              : '<span></span>'
          }
        </div>
      `;
    }
  }

  const coachAvatar = appState.settings.showCoach ? AVATAR_COACH : AVATAR_ENGINE;

  elPanelBody.innerHTML = `
    ${
      appState.settings.showCoach
        ? `
      <div class="cc-coach-row">
        <div class="cc-coach-avatar">${coachAvatar}</div>
        <div class="cc-speech-bubble">
          ${
            clsMeta
              ? `<div class="cc-coach-badge-line" style="color:${clsMeta.color === '#f7c631' ? '#b88b00' : clsMeta.color}">
                  <span class="cc-coach-badge-icon">${clsMeta.badgeSvg}</span>
                  <span>${clsMeta.label}</span>
                </div>`
              : ''
          }
          <div class="cc-coach-text">${escapeHtml(appState.coachStatus.text)}</div>
        </div>
      </div>
    `
        : ''
    }

    <div class="cc-opening-bar">
      <div class="cc-opening-name" title="${escapeHtml(opening.name)}">
        ${opening.eco ? `<span class="cc-opening-eco">${opening.eco}</span>` : ''}
        <span>${escapeHtml(opening.name)}</span>
      </div>
      <div class="cc-opening-actions">
        <span style="font-size:11px;font-weight:700;color:#8b8987;">${formatSignedEval(appState.latestEval)}</span>
        <button type="button" class="cc-icon-mini" id="panel-share-btn" title="Export PGN / Load FEN">
          ${UI_ICONS.share}
        </button>
      </div>
    </div>

    <div class="cc-moves-list" id="moves-scroll-list">${movesHtml}</div>

    <div class="cc-nav-controls">
      <button type="button" class="cc-step-btn" id="step-first" title="First Move">${UI_ICONS.first}</button>
      <button type="button" class="cc-step-btn" id="step-prev" title="Previous Move">${UI_ICONS.prev}</button>
      <button type="button" class="cc-step-btn" id="step-next" title="Next Move">${UI_ICONS.next}</button>
      <button type="button" class="cc-step-btn" id="step-last" title="Latest Move">${UI_ICONS.last}</button>
      <button type="button" class="cc-step-btn" id="step-flip" title="Flip Board">${UI_ICONS.flip}</button>
    </div>

    <div class="cc-panel-footer">
      ${
        appState.active
          ? `
        <div class="cc-action-bar">
          <button type="button" class="cc-btn-secondary ${appState.resignConfirm ? 'is-danger-confirm' : ''}" id="act-resign">
            ${UI_ICONS.resign}
            <span>${appState.resignConfirm ? 'Confirm?' : 'Resign'}</span>
          </button>
          <button type="button" class="cc-btn-secondary" id="act-undo">
            ${UI_ICONS.undo}
            <span>Undo</span>
          </button>
          <button type="button" class="cc-btn-secondary" id="act-hint">
            ${UI_ICONS.hint}
            <span>Hint</span>
          </button>
        </div>
      `
          : `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="cc-btn-primary" id="act-review" style="height:40px;font-size:14px;">Game Review</button>
          <button type="button" class="cc-btn-secondary" id="act-rematch" style="height:40px;">Rematch</button>
        </div>
      `
      }
      <div class="cc-footer-sub">
        <button type="button" class="cc-text-link" id="act-new-setup">
          ${UI_ICONS.plus}
          <span>New Setup</span>
        </button>
        ${
          appState.mode === 'pvp' && appState.active
            ? `<button type="button" class="cc-text-link" id="act-draw">${UI_ICONS.handshake}<span>Agree Draw</span></button>`
            : `<button type="button" class="cc-text-link" id="act-open-review">${UI_ICONS.review}<span>Review</span></button>`
        }
      </div>
    </div>
  `;

  const listEl = document.getElementById('moves-scroll-list');
  if (listEl && appState.viewIdx === -1) {
    listEl.scrollTop = listEl.scrollHeight;
  }

  document.querySelectorAll<HTMLButtonElement>('[data-jump-idx]').forEach((b) => {
    b.addEventListener('click', () => jumpToPly(Number(b.dataset.jumpIdx)));
  });

  document.getElementById('step-first')?.addEventListener('click', () => stepHistory('first'));
  document.getElementById('step-prev')?.addEventListener('click', () => stepHistory('prev'));
  document.getElementById('step-next')?.addEventListener('click', () => stepHistory('next'));
  document.getElementById('step-last')?.addEventListener('click', () => stepHistory('last'));
  document.getElementById('step-flip')?.addEventListener('click', flipBoard);
  document.getElementById('panel-share-btn')?.addEventListener('click', openShareModal);

  document.getElementById('act-resign')?.addEventListener('click', handleResignClick);
  document.getElementById('act-undo')?.addEventListener('click', handleUndoClick);
  document.getElementById('act-hint')?.addEventListener('click', handleHintClick);
  document.getElementById('act-draw')?.addEventListener('click', () => {
    sound.drawOffer();
    finishMatch('draw', 'Mutual Agreement');
  });
  document.getElementById('act-rematch')?.addEventListener('click', startGameFromSetup);
  document.getElementById('act-review')?.addEventListener('click', () => openNav('review'));
  document.getElementById('act-open-review')?.addEventListener('click', () => openNav('review'));
  document.getElementById('act-new-setup')?.addEventListener('click', () => {
    appState.phase = 'setup';
    appState.active = false;
    stopClockLoop();
    botEngine.cancel();
    syncClocks();
    syncPanel();
  });
}

function renderReviewPanel(): void {
  elPanelTitleIcon.innerHTML = UI_ICONS.review;
  elPanelTitle.textContent = 'Game Review';

  const h = appState.game.history;
  if (!h.length) {
    elPanelBody.innerHTML = `
      <div class="cc-panel-scroll" style="justify-content:center;text-align:center;color:#a8a6a1;">
        <p style="font-size:14px;font-weight:600;margin:0 0 12px;">Play a game or load a position first to run Stockfish Game Review.</p>
        <button type="button" class="cc-btn-primary" id="review-to-play" style="height:42px;font-size:15px;">Go to Play</button>
      </div>
    `;
    document.getElementById('review-to-play')?.addEventListener('click', () => openNav('play'));
    return;
  }

  const caps = computeCAPS(h);
  const activeIdx = appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;
  const activeEntry = activeIdx >= 0 ? h[activeIdx] : null;
  const clsMeta = activeEntry?.classification ? CLASSIFICATION_META[activeEntry.classification] : null;

  const eps: number[] = [0.5];
  for (const e of h) {
    eps.push(e.evalAfter ? evalToWhiteEP(e.evalAfter) : 0.5);
  }
  const coords = eps.map((ep, idx) => {
    const x = eps.length > 1 ? (idx / (eps.length - 1)) * 300 : 150;
    const y = 76 - (ep * 68 + 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const cursorX = eps.length > 1 ? (((activeIdx + 1) / (eps.length - 1)) * 300).toFixed(1) : '0';

  const progressPct = appState.reviewTotal
    ? Math.round((appState.reviewProgress / appState.reviewTotal) * 100)
    : 100;

  elPanelBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        ${
          clsMeta
            ? `<div class="cc-coach-badge-line" style="color:${clsMeta.color === '#f7c631' ? '#b88b00' : clsMeta.color}">
                <span class="cc-coach-badge-icon">${clsMeta.badgeSvg}</span>
                <span>${escapeHtml(activeEntry!.san)} is ${clsMeta.label}</span>
              </div>`
            : ''
        }
        <div class="cc-coach-text">${escapeHtml(
          activeEntry?.coachText || 'Step through each move to inspect accuracy and engine lines.'
        )}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      ${
        appState.reviewRunning
          ? `
        <div class="cc-review-progress">
          <div>Analyzing game with Stockfish 19 (${appState.reviewProgress} / ${appState.reviewTotal} moves)...</div>
          <div class="cc-progress-track"><div class="cc-progress-fill" style="width:${progressPct}%"></div></div>
        </div>
      `
          : ''
      }

      <div class="cc-eval-graph-box">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#9e9d9a;margin-bottom:5px;">
          <span>Evaluation Graph</span>
          <span>Move ${activeIdx >= 0 ? Math.floor(activeIdx / 2) + 1 : 0} (${formatSignedEval(activeEntry?.evalAfter)})</span>
        </div>
        <svg class="cc-eval-graph-svg" id="review-graph-svg" viewBox="0 0 300 76" preserveAspectRatio="none">
          <rect x="0" y="0" width="300" height="76" fill="#2b2926" />
          <line x1="0" y1="38" x2="300" y2="38" stroke="#55524d" stroke-width="1" stroke-dasharray="3,3" />
          <polygon points="0,76 ${coords.join(' ')} 300,76" fill="rgba(255,255,255,0.88)" />
          <polyline points="${coords.join(' ')}" fill="none" stroke="#81b64c" stroke-width="1.6" />
          <line x1="${cursorX}" y1="0" x2="${cursorX}" y2="76" stroke="#81b64c" stroke-width="2" />
        </svg>
      </div>

      <div class="cc-acc-grid">
        <div class="cc-acc-card">
          <div class="cc-section-label" style="margin-bottom:4px;">White Accuracy</div>
          <div class="cc-acc-val is-white">${caps.whiteAccuracy.toFixed(1)}</div>
          <div class="cc-acc-est">Est. Rating: ${caps.whiteEstRating}</div>
        </div>
        <div class="cc-acc-card">
          <div class="cc-section-label" style="margin-bottom:4px;">Black Accuracy</div>
          <div class="cc-acc-val is-black">${caps.blackAccuracy.toFixed(1)}</div>
          <div class="cc-acc-est">Est. Rating: ${caps.blackEstRating}</div>
        </div>
      </div>

      <div class="cc-cls-table">
        ${CLASSIFICATION_ORDER.map((k) => {
          const m = CLASSIFICATION_META[k];
          return `
            <div class="cc-cls-row">
              <span class="cc-cls-count-l">${caps.counts.w[k]}</span>
              <span class="cc-cls-mid">
                <span class="cc-cls-mid-badge">${m.badgeSvg}</span>
                <span>${m.label}</span>
              </span>
              <span class="cc-cls-count-r">${caps.counts.b[k]}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="cc-nav-controls">
      <button type="button" class="cc-step-btn" id="rev-first">${UI_ICONS.first}</button>
      <button type="button" class="cc-step-btn" id="rev-prev">${UI_ICONS.prev}</button>
      <button type="button" class="cc-step-btn" id="rev-next">${UI_ICONS.next}</button>
      <button type="button" class="cc-step-btn" id="rev-last">${UI_ICONS.last}</button>
      <button type="button" class="cc-step-btn" id="rev-flip">${UI_ICONS.flip}</button>
    </div>

    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="rev-next-key" style="height:42px;font-size:15px;">Next Move</button>
    </div>
  `;

  const svg = document.getElementById('review-graph-svg');
  svg?.addEventListener('click', (ev) => {
    const rect = svg.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const idx = Math.min(h.length - 1, Math.max(0, Math.round(ratio * (h.length - 1))));
    jumpToPly(idx);
  });

  document.getElementById('rev-first')?.addEventListener('click', () => stepHistory('first'));
  document.getElementById('rev-prev')?.addEventListener('click', () => stepHistory('prev'));
  document.getElementById('rev-next')?.addEventListener('click', () => stepHistory('next'));
  document.getElementById('rev-last')?.addEventListener('click', () => stepHistory('last'));
  document.getElementById('rev-flip')?.addEventListener('click', flipBoard);
  document.getElementById('rev-next-key')?.addEventListener('click', () => {
    if (appState.viewIdx === -2) jumpToPly(0);
    else if (appState.viewIdx >= 0 && appState.viewIdx < h.length - 1) jumpToPly(appState.viewIdx + 1);
    else jumpToPly(0);
  });
}

function renderPuzzlesPanel(): void {
  elPanelTitleIcon.innerHTML = UI_ICONS.puzzles;
  elPanelTitle.textContent = 'Puzzles';

  const puz = PUZZLES[appState.puzzleIdx];
  const turnLabel = appState.game.turn === 'w' ? 'White to move' : 'Black to move';

  let bubbleMsg = `${turnLabel} — ${puz.theme}.`;
  let cls: Classification | null = null;
  if (appState.puzzleSolved) {
    cls = 'best';
    bubbleMsg = `Solved! Excellent tactical vision. Ready for the next puzzle.`;
  } else if (appState.puzzleFailed) {
    cls = 'mistake';
    bubbleMsg = `Not the winning line. Try another move!`;
  } else if (appState.puzzleHintLevel > 0) {
    bubbleMsg = puz.hint;
  }

  const clsMeta = cls ? CLASSIFICATION_META[cls] : null;

  elPanelBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        ${
          clsMeta
            ? `<div class="cc-coach-badge-line" style="color:${clsMeta.color}">
                <span class="cc-coach-badge-icon">${clsMeta.badgeSvg}</span>
                <span>${appState.puzzleSolved ? 'Puzzle Solved' : 'Try Again'}</span>
              </div>`
            : ''
        }
        <div class="cc-coach-text">${escapeHtml(bubbleMsg)}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-puzzle-meta">
        <div>
          <div style="font-size:14px;font-weight:700;color:#ffffff;">#${appState.puzzleIdx + 1}: ${escapeHtml(puz.title)}</div>
          <div style="font-size:12px;color:#9e9d9a;margin-top:2px;">${escapeHtml(puz.theme)} · ${turnLabel}</div>
        </div>
        <div style="text-align:right;">
          <div class="cc-puzzle-rating">${appState.puzzleRating}</div>
          <div style="font-size:11px;font-weight:700;color:#81b64c;">Streak: ${appState.puzzleStreak}</div>
        </div>
      </div>

      <div class="cc-card" style="font-size:12.5px;color:#c7c6c2;line-height:1.45;">
        Find the best tactical sequence on the board. Opponent replies are played automatically when forced.
      </div>
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <button type="button" class="cc-btn-secondary" id="puz-hint-btn">${UI_ICONS.hint}<span>Hint</span></button>
        <button type="button" class="cc-btn-secondary" id="puz-retry-btn">${UI_ICONS.undo}<span>Reset Puzzle</span></button>
      </div>
      <button type="button" class="cc-btn-primary" id="puz-next-btn" style="height:44px;font-size:15px;">Next Puzzle</button>
    </div>
  `;

  document.getElementById('puz-hint-btn')?.addEventListener('click', () => {
    const targetUci = puz.moves[appState.puzzleStep];
    if (!targetUci) return;
    appState.puzzleHintLevel++;
    if (appState.puzzleHintLevel === 1) {
      const sq = uciToSquares(targetUci);
      if (sq) {
        appState.selected = sq.from;
        appState.legalForSelected = appState.game.legalMovesFrom(sq.from.r, sq.from.c);
      }
    } else {
      appState.hintUci = targetUci;
    }
    renderBoard();
    syncPanel();
  });

  document.getElementById('puz-retry-btn')?.addEventListener('click', () => loadPuzzle(appState.puzzleIdx));
  document.getElementById('puz-next-btn')?.addEventListener('click', () => {
    loadPuzzle((appState.puzzleIdx + 1) % PUZZLES.length);
  });
}

function renderOpeningsPanel(): void {
  elPanelTitleIcon.innerHTML = UI_ICONS.openings;
  elPanelTitle.textContent = 'Openings Explorer';

  elPanelBody.innerHTML = `
    <div class="cc-panel-scroll">
      <div style="font-size:12.5px;color:#a8a6a1;">
        Select any opening to load its main line on the board and play against Stockfish 19 from that position.
      </div>
      ${FEATURED_OPENINGS.map(
        (op, idx) => `
        <button type="button" class="cc-opening-card" data-open-idx="${idx}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:13.5px;font-weight:700;color:#ffffff;">${escapeHtml(op.name)}</span>
            <span style="font-size:11px;font-weight:800;color:#81b64c;background:rgba(129,182,76,0.14);padding:2px 6px;border-radius:4px;">${op.eco}</span>
          </div>
          <div style="font-size:11.5px;color:#9e9d9a;line-height:1.35;">${escapeHtml(op.description)}</div>
          <div class="cc-wdl-bar">
            <div style="width:${op.w}%;background:#ffffff;"></div>
            <div style="width:${op.d}%;background:#7c7a77;"></div>
            <div style="width:${op.b}%;background:#181715;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;color:#8b8987;">
            <span>White ${op.w}%</span>
            <span>Draw ${op.d}%</span>
            <span>Black ${op.b}%</span>
          </div>
        </button>
      `
      ).join('')}
    </div>
  `;

  document.querySelectorAll<HTMLButtonElement>('[data-open-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.openIdx);
      loadOpeningIntoPlay(idx);
    });
  });
}

// =========================================================
// ACTIONS & NAVIGATION
// =========================================================
function openNav(section: NavSection): void {
  appState.nav = section;
  if (section === 'puzzles') {
    loadPuzzle(appState.puzzleIdx);
    return;
  }
  if (section === 'review') {
    applySettingsToDom();
    if (appState.game.history.length > 0) {
      appState.viewIdx = 0;
      renderBoard();
      syncPlayerBars();
      syncEvalBar();
      syncPanel();
      runFullGameReview();
      return;
    }
  }
  if (section === 'play' && appState.mode === 'puzzle') {
    appState.mode = appState.setupMode;
    appState.phase = 'setup';
    appState.game.reset();
    appState.flipped = false;
  }
  applySettingsToDom();
  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncEvalBar();
  syncPanel();
}

async function runFullGameReview(): Promise<void> {
  if (appState.reviewRunning) return;
  const h = appState.game.history;
  const pending = h.filter((e) => !e.evalAfter || !e.classification);
  if (!pending.length) {
    syncPanel();
    return;
  }

  appState.reviewRunning = true;
  appState.reviewProgress = 0;
  appState.reviewTotal = pending.length;
  syncPanel();

  for (let i = 0; i < h.length; i++) {
    if (appState.nav !== 'review') break;
    const e = h[i];
    if (e.evalAfter && e.classification) continue;

    const rulesBefore = new ChessRules(e.fenBefore);
    if (!e.evalBefore) {
      e.evalBefore = await evalEngine.analyzePosition(e.fenBefore, { depth: 12, movetime: 320 });
    }
    if (!e.evalAfter) {
      e.evalAfter = await evalEngine.analyzePosition(e.fenAfter, { depth: 12, movetime: 320 });
    }
    if (e.evalBefore?.bestMove) {
      e.bestMoveUci = e.evalBefore.bestMove;
      const bm = rulesBefore.uciToMove(e.evalBefore.bestMove);
      if (bm) e.bestMoveSan = rulesBefore.toSAN(bm);
    }

    const cls = classifyPlayedMove({
      fenBefore: e.fenBefore,
      fenAfter: e.fenAfter,
      move: e.move,
      uci: e.uci,
      san: e.san,
      evalBefore: e.evalBefore || null,
      evalAfter: e.evalAfter || null,
      sanHistory: h.slice(0, i + 1).map((x) => x.san),
    });

    e.classification = cls.classification;
    e.epBefore = cls.epBefore;
    e.epAfter = cls.epAfter;
    e.epLoss = cls.epLoss;
    e.coachText = generateCoachComment({
      san: e.san,
      classification: cls.classification,
      move: e.move,
      bestMoveSan: e.bestMoveSan,
      openingName: e.openingName,
    });

    appState.reviewProgress++;
    syncPanel();
    renderBoard();
  }

  appState.reviewRunning = false;
  syncPanel();
  renderBoard();
}

function loadPuzzle(idx: number): void {
  appState.nav = 'puzzles';
  appState.mode = 'puzzle';
  appState.phase = 'playing';
  appState.puzzleIdx = idx;
  appState.puzzleStep = 0;
  appState.puzzleSolved = false;
  appState.puzzleFailed = false;
  appState.puzzleHintLevel = 0;

  const puz = PUZZLES[idx];
  appState.game.loadFEN(puz.fen);
  appState.userColor = appState.game.turn;
  appState.flipped = appState.userColor === 'b';
  appState.active = true;
  appState.thinking = false;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.viewIdx = -1;
  appState.hintUci = null;
  appState.arrows = [];
  appState.markedSquares.clear();

  elGameOverOverlay.classList.add('is-hidden');
  applySettingsToDom();
  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncPanel();
}

function handlePuzzleAttempt(move: Move): void {
  const puz = PUZZLES[appState.puzzleIdx];
  const expectedUci = puz.moves[appState.puzzleStep];
  const playedUci = appState.game.moveToUCI(move);

  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;

  if (playedUci === expectedUci) {
    appState.puzzleFailed = false;
    const entry = appState.game.makeMove(move);
    entry.classification = 'best';
    playMoveSound(move, entry.san, false);
    appState.puzzleStep++;

    if (appState.puzzleStep >= puz.moves.length) {
      appState.puzzleSolved = true;
      appState.active = false;
      appState.puzzleRating += 14;
      appState.puzzleStreak += 1;
      sound.gameEnd();
      renderBoard();
      syncPlayerBars();
      syncPanel();
      return;
    }

    renderBoard();
    syncPlayerBars();
    syncPanel();

    const replyUci = puz.moves[appState.puzzleStep];
    setTimeout(() => {
      if (appState.mode !== 'puzzle') return;
      const replyMove = appState.game.uciToMove(replyUci);
      if (replyMove) {
        const rep = appState.game.makeMove(replyMove);
        playMoveSound(replyMove, rep.san, true);
        appState.puzzleStep++;
        renderBoard();
        syncPlayerBars();
        syncPanel();
      }
    }, 420);
  } else {
    appState.puzzleFailed = true;
    appState.puzzleStreak = 0;
    sound.illegal();
    renderBoard();
    syncPanel();
  }
}

function loadOpeningIntoPlay(idx: number): void {
  const op = FEATURED_OPENINGS[idx];
  if (!op) return;

  appState.gameSessionId++;
  botEngine.cancel();
  evalEngine.cancel();

  appState.nav = 'play';
  appState.mode = 'bot';
  appState.setupMode = 'bot';
  appState.phase = 'playing';
  appState.userColor = 'w';
  appState.flipped = false;
  appState.active = true;
  appState.thinking = false;
  appState.viewIdx = -1;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;
  appState.arrows = [];
  appState.markedSquares.clear();
  appState.game.reset();

  for (const san of op.moves) {
    const m = appState.game.sanToMove(san);
    if (!m) break;
    const entry = appState.game.makeMove(m);
    entry.classification = 'book';
    entry.openingEco = op.eco;
    entry.openingName = op.name;
    entry.coachText = `${entry.san} follows ${op.name}.`;
  }

  const tc = getTimeControl();
  appState.whiteMs = tc.baseSec * 1000;
  appState.blackMs = tc.baseSec * 1000;
  appState.lowWarnedW = false;
  appState.lowWarnedB = false;

  appState.coachStatus = {
    classification: 'book',
    text: `Loaded ${op.name} (${op.eco}). ${appState.game.turn === 'w' ? 'Your move!' : 'Stockfish is thinking...'}`,
  };

  sound.gameStart();
  applySettingsToDom();
  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncPanel();
  startClockLoop();

  evalEngine.analyzePosition(appState.game.toFEN(), {
    depth: 13,
    movetime: 400,
    onUpdate: (live) => {
      appState.latestEval = live;
      syncEvalBar();
    },
  });

  if (appState.game.turn !== appState.userColor) {
    triggerBotMove(appState.gameSessionId);
  }
}

function jumpToPly(idx: number): void {
  const h = appState.game.history;
  if (!h.length) return;
  appState.viewIdx = idx >= h.length - 1 ? -1 : idx;
  appState.selected = null;
  appState.legalForSelected = [];
  renderBoard();
  syncPlayerBars();
  syncEvalBar();
  syncPanel();
}

function stepHistory(dir: 'first' | 'prev' | 'next' | 'last'): void {
  const h = appState.game.history;
  if (!h.length) return;
  const cur = appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;

  if (dir === 'first') appState.viewIdx = -2;
  else if (dir === 'prev') appState.viewIdx = cur <= 0 ? -2 : cur - 1;
  else if (dir === 'next') {
    if (cur === -2) appState.viewIdx = 0;
    else if (cur >= h.length - 1) appState.viewIdx = -1;
    else appState.viewIdx = cur + 1;
  } else {
    appState.viewIdx = -1;
  }

  renderBoard();
  syncPlayerBars();
  syncEvalBar();
  syncPanel();
}

function flipBoard(): void {
  appState.flipped = !appState.flipped;
  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncEvalBar();
}

function handleResignClick(): void {
  if (!appState.active) return;
  if (!appState.resignConfirm) {
    appState.resignConfirm = true;
    syncPanel();
    return;
  }
  const loser: Color = appState.mode === 'pvp' ? appState.game.turn : appState.userColor;
  finishMatch(loser === 'w' ? 'b' : 'w', 'Resignation');
}

function handleUndoClick(): void {
  if (!appState.active || !appState.game.history.length) return;
  if (!appState.settings.allowTakebacks) {
    showToast('Takebacks are disabled in Settings.');
    return;
  }

  appState.gameSessionId++;
  botEngine.cancel();
  appState.thinking = false;
  appState.premove = null;
  appState.hintUci = null;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.viewIdx = -1;

  if (appState.mode === 'bot') {
    appState.game.undoMove();
    if (appState.game.turn !== appState.userColor && appState.game.history.length > 0) {
      appState.game.undoMove();
    }
  } else {
    appState.game.undoMove();
    if (appState.settings.autoFlipPvp) {
      appState.flipped = appState.game.turn === 'b';
    }
  }

  appState.coachStatus = {
    classification: null,
    text: 'Move taken back. Your turn to move.',
  };

  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncPanel();
  evalEngine.analyzePosition(appState.game.toFEN(), {
    depth: 12,
    movetime: 300,
    onUpdate: (live) => {
      appState.latestEval = live;
      syncEvalBar();
    },
  });
}

async function handleHintClick(): Promise<void> {
  if (!appState.active || (appState.mode === 'bot' && appState.thinking)) {
    showToast('Hint is available on your turn.');
    return;
  }
  const bestUci = await evalEngine.getHint(appState.game.toFEN());
  if (!bestUci) return;
  appState.hintUci = bestUci;
  const m = appState.game.uciToMove(bestUci);
  const san = m ? appState.game.toSAN(m) : bestUci;
  showToast(`Best move: ${san}`);
  renderBoard();
}

// =========================================================
// MODALS: SETTINGS, CREDITS & SHARE/FEN/PGN
// =========================================================
function openSettingsModal(): void {
  const modal = document.getElementById('settings-modal')!;
  const body = document.getElementById('settings-modal-body')!;
  const s = appState.settings;

  body.innerHTML = `
    <div>
      <div class="cc-section-label">Piece Set</div>
      <div class="cc-themes-grid">
        ${PIECE_SETS.map(
          (ps) => `
          <button type="button" class="cc-theme-btn ${s.pieceSet === ps.id ? 'is-active' : ''}" data-set-piece="${ps.id}">
            <img class="cc-piece-thumb" src="${getPieceImgUrl('wN', ps.id)}" alt="" />
            <span>${ps.name}</span>
          </button>
        `
        ).join('')}
      </div>
    </div>

    <div>
      <div class="cc-section-label">Board Theme</div>
      <div class="cc-themes-grid">
        ${BOARD_THEMES.map(
          (t) => `
          <button type="button" class="cc-theme-btn ${s.boardTheme === t.id ? 'is-active' : ''}" data-set-theme="${t.id}">
            <span class="cc-theme-swatch">
              <span style="background:${t.light}"></span>
              <span style="background:${t.dark}"></span>
              <span style="background:${t.dark}"></span>
              <span style="background:${t.light}"></span>
            </span>
            <span>${t.name}</span>
          </button>
        `
        ).join('')}
      </div>
    </div>

    <div>
      <div class="cc-section-label">Sound Pack</div>
      <div class="cc-tc-grid">
        ${SOUND_THEMES.map(
          (st) => `
          <button type="button" class="cc-tc-btn ${s.soundTheme === st.id ? 'is-active' : ''}" data-set-sound-theme="${st.id}">${st.name}</button>
        `
        ).join('')}
      </div>
    </div>

    <div>
      <div class="cc-section-label">Coordinates</div>
      <div class="cc-color-grid">
        ${(['inside', 'outside', 'off'] as const)
          .map(
            (m) => `
          <button type="button" class="cc-tc-btn ${s.coordsMode === m ? 'is-active' : ''}" data-set-coords="${m}" style="text-transform:capitalize;">${m}</button>
        `
          )
          .join('')}
      </div>
    </div>

    <div>
      <div class="cc-section-label">Piece Animation Speed</div>
      <div class="cc-color-grid">
        ${(['normal', 'fast', 'off'] as const)
          .map(
            (sp) => `
          <button type="button" class="cc-tc-btn ${s.animationSpeed === sp ? 'is-active' : ''}" data-set-anim="${sp}" style="text-transform:capitalize;">${sp}</button>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="cc-card">
      ${[
        ['soundEnabled', 'Move Sound Effects'],
        ['showEvalBar', 'Instant Evaluation Bar'],
        ['showBadges', 'Move Classification Badges'],
        ['showCoach', 'Coach Speech Bubble'],
        ['showLegalMoves', 'Show Legal Move Dots'],
        ['highlightLastMove', 'Highlight Last Move'],
        ['premovesEnabled', 'Enable Premoves'],
        ['allowTakebacks', 'Allow Takebacks / Undo'],
      ]
        .map(
          ([key, label]) => `
        <div class="cc-toggle-row">
          <span>${label}</span>
          <button type="button" class="cc-switch ${(s as unknown as Record<string, boolean>)[key] ? 'is-on' : ''}" data-set-toggle="${key}"></button>
        </div>
      `
        )
        .join('')}
    </div>

    <button type="button" class="cc-btn-secondary" id="settings-open-credits" style="width:100%;">
      ${UI_ICONS.info}
      <span>Credits &amp; Contributors</span>
    </button>
  `;

  body.querySelectorAll<HTMLButtonElement>('[data-set-piece]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.pieceSet = b.dataset.setPiece as PieceSetId;
      saveSettings();
      applySettingsToDom();
      renderBoard();
      syncPlayerBars();
      if (appState.phase === 'setup') syncPanel();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.boardTheme = b.dataset.setTheme as BoardThemeId;
      saveSettings();
      applySettingsToDom();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-sound-theme]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.soundTheme = b.dataset.setSoundTheme as SoundThemeId;
      saveSettings();
      applySettingsToDom();
      sound.moveSelf();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-coords]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.coordsMode = b.dataset.setCoords as ChessSettings['coordsMode'];
      saveSettings();
      applySettingsToDom();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-anim]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.animationSpeed = b.dataset.setAnim as ChessSettings['animationSpeed'];
      saveSettings();
      applySettingsToDom();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-toggle]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.setToggle as keyof ChessSettings;
      (appState.settings as unknown as Record<string, boolean>)[k] = !appState.settings[k];
      saveSettings();
      applySettingsToDom();
      renderBoard();
      syncPanel();
      openSettingsModal();
    });
  });

  document.getElementById('settings-open-credits')?.addEventListener('click', () => {
    modal.classList.add('is-hidden');
    openCreditsModal();
  });

  modal.classList.remove('is-hidden');
}

function openCreditsModal(): void {
  const modal = document.getElementById('credits-modal')!;
  const body = document.getElementById('credits-modal-body')!;

  const sources = [
    {
      name: 'GiorgioMegrelli / chess.com-boards-and-pieces',
      url: 'https://github.com/GiorgioMegrelli/chess.com-boards-and-pieces',
      desc: 'Neo, Classic, Wood, Glass, Icy Sea & Alpha piece sets plus board textures.',
      tag: 'Pieces & Boards',
    },
    {
      name: 'Orivoir / scraping-sound-effects-chess.com',
      url: 'https://github.com/Orivoir/scraping-sound-effects-chess.com',
      desc: 'Standard, Marble, Metal & Nature move, capture, check & game audio packs.',
      tag: 'Sound Effects',
    },
    {
      name: 'Stockfish 19 & nmrugg / stockfish.js',
      url: 'https://github.com/nmrugg/stockfish.js',
      desc: 'Single-threaded WebAssembly engine powering opponent Elo & live evaluation.',
      tag: 'GPLv3 Engine',
    },
    {
      name: 'wdeloo / Brilliant-Chess & T-Julsgaard / Chess-Review',
      url: 'https://github.com/wdeloo/Brilliant-Chess',
      desc: 'Open-source inspiration for expected-points move classification & review logic.',
      tag: 'MIT / GPLv3',
    },
    {
      name: 'Google Fonts — Montserrat',
      url: 'https://fonts.google.com/specimen/Montserrat',
      desc: 'Display typography used for ratings, headers, and action controls.',
      tag: 'SIL OFL',
    },
  ];

  body.innerHTML = `
    <div>
      <div class="cc-section-label">Contributor</div>
      <a href="https://masonmau.com" target="_blank" rel="noopener noreferrer" class="cc-credit-hero">
        <div>
          <div class="cc-credit-hero-name">Mason Mau</div>
          <div class="cc-credit-hero-url">masonmau.com</div>
          <div class="cc-credit-item-desc" style="color:#d6d5d3;margin-top:4px;">
            Chess interface redesign, Stockfish Elo calibration, live evaluation &amp; Game Review integration.
          </div>
        </div>
        <span style="width:18px;height:18px;color:#a3d160;flex-shrink:0;">${UI_ICONS.externalLink}</span>
      </a>
    </div>

    <div>
      <div class="cc-section-label">Assets, Engine &amp; Open-Source Credits</div>
      <div class="cc-credit-list">
        ${sources
          .map(
            (src) => `
          <a href="${src.url}" target="_blank" rel="noopener noreferrer" class="cc-credit-item">
            <div>
              <div class="cc-credit-item-title">${escapeHtml(src.name)}</div>
              <div class="cc-credit-item-desc">${escapeHtml(src.desc)}</div>
            </div>
            <span class="cc-credit-tag">${escapeHtml(src.tag)}</span>
          </a>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  modal.classList.remove('is-hidden');
}

function openShareModal(): void {
  const modal = document.getElementById('share-modal')!;
  const body = document.getElementById('share-modal-body')!;
  const fen = appState.game.toFEN();
  const pgn = appState.game.toPGN({
    white: appState.mode === 'bot' ? (appState.userColor === 'w' ? 'You' : `Stockfish ${appState.elo}`) : appState.pvpWhiteName,
    black: appState.mode === 'bot' ? (appState.userColor === 'b' ? 'You' : `Stockfish ${appState.elo}`) : appState.pvpBlackName,
  });

  body.innerHTML = `
    <div>
      <div class="cc-section-label">Current FEN</div>
      <div style="display:flex;gap:8px;">
        <input type="text" class="cc-input" id="share-fen-input" value="${escapeHtml(fen)}" />
        <button type="button" class="cc-btn-secondary" id="copy-fen-btn" style="flex-shrink:0;">Copy</button>
      </div>
      <button type="button" class="cc-btn-secondary" id="load-fen-btn" style="width:100%;margin-top:8px;">Load FEN Position</button>
    </div>

    <div>
      <div class="cc-section-label">PGN</div>
      <textarea class="cc-input" id="share-pgn-text" rows="6" readonly style="resize:none;font-family:monospace;font-size:12px;">${escapeHtml(pgn)}</textarea>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
        <button type="button" class="cc-btn-secondary" id="copy-pgn-btn">Copy PGN</button>
        <button type="button" class="cc-btn-secondary" id="dl-pgn-btn">Download .pgn</button>
      </div>
    </div>
  `;

  document.getElementById('copy-fen-btn')?.addEventListener('click', () => {
    const val = (document.getElementById('share-fen-input') as HTMLInputElement).value;
    navigator.clipboard?.writeText(val).then(() => showToast('FEN copied to clipboard.')).catch(() => showToast('Copy failed.'));
  });

  document.getElementById('load-fen-btn')?.addEventListener('click', () => {
    const val = (document.getElementById('share-fen-input') as HTMLInputElement).value.trim();
    const test = new ChessRules();
    if (!test.loadFEN(val)) {
      showToast('Invalid FEN string.');
      return;
    }
    appState.gameSessionId++;
    botEngine.cancel();
    appState.game.loadFEN(val);
    appState.phase = 'playing';
    appState.active = true;
    appState.thinking = false;
    appState.viewIdx = -1;
    appState.selected = null;
    appState.legalForSelected = [];
    modal.classList.add('is-hidden');
    renderBoard();
    syncPlayerBars();
    syncPanel();
    evalEngine.analyzePosition(appState.game.toFEN(), {
      depth: 13,
      movetime: 400,
      onUpdate: (live) => {
        appState.latestEval = live;
        syncEvalBar();
      },
    });
    showToast('FEN position loaded.');
  });

  document.getElementById('copy-pgn-btn')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(pgn).then(() => showToast('PGN copied to clipboard.')).catch(() => showToast('Copy failed.'));
  });

  document.getElementById('dl-pgn-btn')?.addEventListener('click', () => {
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessnova-${Date.now()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  });

  modal.classList.remove('is-hidden');
}

// =========================================================
// INITIALIZATION
// =========================================================
function mountStaticIcons(): void {
  const brandSlot = document.getElementById('brand-icon-slot');
  if (brandSlot) brandSlot.innerHTML = UI_ICONS.brandPawn;

  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    const key = el.dataset.icon as keyof typeof UI_ICONS;
    if (key && UI_ICONS[key]) {
      el.innerHTML = UI_ICONS[key];
    }
  });
}

function bindGlobalEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('.cc-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.nav as NavSection;
      if (target) openNav(target);
    });
  });

  document.getElementById('rail-eval-btn')?.addEventListener('click', () => {
    appState.settings.showEvalBar = !appState.settings.showEvalBar;
    saveSettings();
    applySettingsToDom();
    if (appState.phase === 'setup') syncPanel();
  });

  document.getElementById('rail-sound-btn')?.addEventListener('click', () => {
    appState.settings.soundEnabled = !appState.settings.soundEnabled;
    saveSettings();
    applySettingsToDom();
  });

  document.getElementById('rail-settings-btn')?.addEventListener('click', openSettingsModal);
  document.getElementById('board-gear-btn')?.addEventListener('click', openSettingsModal);
  document.getElementById('rail-credits-btn')?.addEventListener('click', openCreditsModal);

  document.getElementById('settings-close-btn')?.addEventListener('click', () => {
    document.getElementById('settings-modal')?.classList.add('is-hidden');
  });
  document.getElementById('settings-modal')?.addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) {
      document.getElementById('settings-modal')?.classList.add('is-hidden');
    }
  });

  document.getElementById('credits-close-btn')?.addEventListener('click', () => {
    document.getElementById('credits-modal')?.classList.add('is-hidden');
  });
  document.getElementById('credits-modal')?.addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) {
      document.getElementById('credits-modal')?.classList.add('is-hidden');
    }
  });

  document.getElementById('share-close-btn')?.addEventListener('click', () => {
    document.getElementById('share-modal')?.classList.add('is-hidden');
  });
  document.getElementById('share-modal')?.addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) {
      document.getElementById('share-modal')?.classList.add('is-hidden');
    }
  });

  document.getElementById('gameover-close-btn')?.addEventListener('click', () => {
    elGameOverOverlay.classList.add('is-hidden');
  });
  document.getElementById('gameover-rematch-btn')?.addEventListener('click', startGameFromSetup);
  document.getElementById('gameover-review-btn')?.addEventListener('click', () => {
    elGameOverOverlay.classList.add('is-hidden');
    openNav('review');
  });

  window.addEventListener('keydown', (ev) => {
    const tag = (ev.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (ev.key === 'Escape') {
      document.getElementById('settings-modal')?.classList.add('is-hidden');
      document.getElementById('credits-modal')?.classList.add('is-hidden');
      document.getElementById('share-modal')?.classList.add('is-hidden');
      elPromoBackdrop.classList.add('is-hidden');
      appState.pendingPromo = null;
    } else if (ev.key === 'ArrowLeft') {
      stepHistory('prev');
    } else if (ev.key === 'ArrowRight') {
      stepHistory('next');
    } else if (ev.key === 'ArrowUp') {
      stepHistory('first');
    } else if (ev.key === 'ArrowDown') {
      stepHistory('last');
    } else if (ev.key.toLowerCase() === 'f') {
      flipBoard();
    }
  });
}

function bootstrap(): void {
  mountStaticIcons();
  initBoardGrid();
  applySettingsToDom();
  bindGlobalEvents();
  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncEvalBar();
  syncPanel();

  evalEngine.warmUp().catch(() => {
    showToast('Engine loading delayed — retrying on first move.');
  });
  botEngine.warmUp().catch(() => {});
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
