import { ChessRules } from './chess-rules';
import { botEngine, evalEngine } from './engine';
import type { CandidateLine } from './engine';
import {
  loadProfile,
  loadSettings,
  loadStats,
  saveProfile,
  saveSettings,
  saveStats,
} from './storage';
import { SOUND_THEMES, sound } from './sound';
import { PIECE_SETS, preloadPieceSet } from './pieces';
import type {
  BoardThemeId,
  Classification,
  Color,
  EvalScore,
  GameMode,
  GameVariant,
  Move,
  NavSection,
  PieceCode,
  PlayerProfile,
  PuzzleData,
  RouteId,
  Square,
  UserStats,
} from './types';
import type { SoloPieceState } from './data/solo-chess';

export interface ThemeDef {
  id: BoardThemeId;
  name: string;
  light: string;
  dark: string;
  img: string;
}

export const BOARD_THEMES: ThemeDef[] = [
  { id: 'green', name: 'Green', light: '#ebecd0', dark: '#739552', img: '/chess/boards/green.webp' },
  { id: 'brown', name: 'Brown', light: '#f0d9b5', dark: '#b58863', img: '/chess/boards/brown.webp' },
  { id: 'walnut', name: 'Walnut', light: '#d6bd99', dark: '#8d5b36', img: '/chess/boards/walnut.webp' },
  { id: 'icy_sea', name: 'Icy Sea', light: '#dde6ee', dark: '#62839e', img: '/chess/boards/icy_sea.webp' },
  { id: 'glass', name: 'Glass', light: '#b4c2d0', dark: '#546476', img: '/chess/boards/glass.png' },
  { id: 'purple', name: 'Purple', light: '#e8e0f0', dark: '#7b589c', img: '/chess/boards/purple.webp' },
  { id: 'tournament', name: 'Tournament', light: '#dcded8', dark: '#4f6d5c', img: '/chess/boards/tournament.webp' },
  { id: 'blue', name: 'Blue', light: '#dee3e6', dark: '#5d84ab', img: '/chess/boards/blue.webp' },
  { id: 'dark_wood', name: 'Dark Wood', light: '#b58b64', dark: '#6b4528', img: '/chess/boards/dark_wood.webp' },
  { id: 'marble', name: 'Marble', light: '#dcdcdc', dark: '#7b7c80', img: '/chess/boards/marble.webp' },
];

export interface TimeControlDef {
  id: string;
  label: string;
  baseSec: number;
  incSec: number;
  category: 'untimed' | 'bullet' | 'blitz' | 'rapid';
}

export const TIME_CONTROLS: TimeControlDef[] = [
  { id: 'untimed', label: 'No Timer', baseSec: 0, incSec: 0, category: 'untimed' },
  { id: '1+0', label: '1 min', baseSec: 60, incSec: 0, category: 'bullet' },
  { id: '1+1', label: '1 | 1', baseSec: 60, incSec: 1, category: 'bullet' },
  { id: '3+0', label: '3 min', baseSec: 180, incSec: 0, category: 'blitz' },
  { id: '3+2', label: '3 | 2', baseSec: 180, incSec: 2, category: 'blitz' },
  { id: '5+0', label: '5 min', baseSec: 300, incSec: 0, category: 'blitz' },
  { id: '10+0', label: '10 min', baseSec: 600, incSec: 0, category: 'rapid' },
  { id: '15+10', label: '15 | 10', baseSec: 900, incSec: 10, category: 'rapid' },
  { id: '30+0', label: '30 min', baseSec: 1800, incSec: 0, category: 'rapid' },
];

export interface Arrow {
  from: Square;
  to: Square;
  color: string;
}

export interface VariationBranch {
  anchorIdx: number; // Mainline ply index BEFORE the variation starts (-1 = from start)
  baseFen: string;
  moves: { san: string; uci: string; fenAfter: string; boardAfter: (PieceCode | null)[][] }[];
  cursor: number;
}

export const appState = {
  route: 'play-bots' as RouteId,
  nav: 'play' as NavSection,
  phase: 'setup' as 'setup' | 'playing',
  mode: 'bot' as GameMode,
  variant: 'standard' as GameVariant,
  oddsType: 'none' as 'none' | 'pawn' | 'knight' | 'rook' | 'queen',
  chess960Id: 518,

  selectedBotId: 'custom',
  elo: 1200,
  playAs: 'w' as 'w' | 'b' | 'random',
  userColor: 'w' as Color,
  /** Set while playing a room-code online game (see online.ts); null otherwise. */
  online: null as null | {
    code: string;
    token: string;
    color: Color;
    status: 'waiting' | 'playing' | 'over';
    drawOffer: Color | null;
  },
  timeControlId: 'untimed',
  pvpWhiteName: 'Player 1',
  pvpBlackName: 'Player 2',
  /** Player names for the game being reviewed (from the archive or PGN headers). */
  reviewNames: null as { white?: string; black?: string } | null,
  botOptionsExpanded: false,
  expandedBotCategory: 'new',

  game: new ChessRules(),
  flipped: false,
  selected: null as Square | null,
  legalForSelected: [] as Move[],
  viewIdx: -1, // -2 = initialFEN, -1 = live end, >= 0 = history[idx]
  active: false,
  thinking: false,
  gameSessionId: 0,
  resultOutcome: null as { winner: Color | 'draw'; reason: string } | null,

  // Fog of War turn curtain (in 1v1 pass & play)
  fogRevealReady: true,

  // Variation sandbox when analyzing a past ply in Analysis mode
  variation: null as VariationBranch | null,

  whiteMs: 0,
  blackMs: 0,
  lastTickAt: 0,
  lowWarnedW: false,
  lowWarnedB: false,

  premove: null as { from: Square; to: Square } | null,
  hintUci: null as string | null,
  threatUci: null as string | null,
  pendingPromo: null as Move[] | null,
  pendingConfirmMove: null as Move | null,
  resignConfirm: false,

  arrows: [] as Arrow[],
  markedSquares: new Set<string>(),
  rightDragStart: null as Square | null,

  latestEval: { cp: 20, mate: null, depth: 0 } as EvalScore | null,
  analysisEnabled: true,
  analysisTab: 'analysis' as 'analysis' | 'explore' | 'setup' | 'import',
  analysisLines: [] as CandidateLine[],
  analysisToken: 0,

  // Board Editor state
  editorMode: false,
  editorTool: 'wQ' as PieceCode | 'trash' | 'move',
  editorBoard: Array.from({ length: 8 }, () => new Array<PieceCode | null>(8).fill(null)),
  editorTurn: 'w' as Color,
  editorCastling: { wK: true, wQ: true, bK: true, bQ: true },

  // Review state
  reviewRunning: false,
  reviewProgress: 0,
  reviewTotal: 0,
  retryMistakeIdx: null as number | null,

  // Coach mode retry state
  coachRetryPending: false,
  coachPrevBadSan: '' as string,

  // Puzzles state (Rated, Daily, Rush, Custom)
  puzzleSubMode: 'rated' as 'rated' | 'daily' | 'rush' | 'custom',
  currentPuzzle: null as PuzzleData | null,
  puzzleStep: 0,
  puzzleSolved: false,
  puzzleFailed: false,
  puzzleHintLevel: 0,
  puzzleSetupPending: false,

  dailyDateStr: new Date().toISOString().slice(0, 10),
  dailyHearts: 5,

  rushMode: '3min' as '3min' | '5min' | 'survival',
  rushActive: false,
  rushFinished: false,
  rushTimeMs: 180000,
  rushStrikes: 0,
  rushScore: 0,
  rushQueue: [] as PuzzleData[],
  rushIdx: 0,
  rushResults: [] as { puzzle: PuzzleData; passed: boolean }[],
  rushInspectIdx: null as number | null,

  customFilter: {
    themes: [] as string[],
    minRating: 600,
    maxRating: 2200,
    include: 'all' as 'all' | 'failed' | 'unsolved',
  },
  customQueue: [] as PuzzleData[],
  customSessionCount: 0,
  customSessionCorrect: 0,

  // Lessons state
  activeLessonId: null as string | null,
  lessonStepIdx: 0,
  lessonPlyOffset: 0,
  lessonSolvedStep: false,
  lessonFailedStep: false,
  lessonHintShown: false,

  // Practice Drills state
  activeDrillId: null as string | null,

  // Vision Trainer state
  visionMode: 'coords' as 'coords' | 'moves' | 'both',
  visionColorMode: 'w' as 'w' | 'b' | 'random',
  visionShowCoords: true,
  visionActive: false,
  visionFinished: false,
  visionTimeMs: 30000,
  visionScore: 0,
  visionTotal: 0,
  visionTargetPrompt: '',
  visionTargetSquare: null as Square | null,
  visionFlash: null as { sq: Square; ok: boolean } | null,

  // Solo Chess state
  soloIdx: 0,
  soloPieces: [] as SoloPieceState[],
  soloHistory: [] as SoloPieceState[][],
  soloSolved: false,
  soloHintMove: null as { from: Square; to: Square } | null,

  coachStatus: {
    classification: null as Classification | null,
    text: 'Choose your opponent strength and hit Play to start!',
  },

  settings: loadSettings(),
  profile: loadProfile(),
  stats: loadStats(),
};

let toastTimer: number | null = null;
let clockTimer: number | null = null;
let rushTimer: number | null = null;
let visionTimer: number | null = null;

export function showToast(msg: string): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('is-hidden');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.add('is-hidden'), 2400);
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function uciToSquares(uci: string): { from: Square; to: Square } | null {
  if (!uci || uci.length < 4) return null;
  const from = ChessRules.parseSquare(uci.slice(0, 2));
  const to = ChessRules.parseSquare(uci.slice(2, 4));
  if (!from || !to) return null;
  return { from, to };
}

export function getTimeControl(): TimeControlDef {
  return TIME_CONTROLS.find((t) => t.id === appState.timeControlId) || TIME_CONTROLS[0];
}

export function formatClock(ms: number): string {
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

export function stopAllTimers(): void {
  if (clockTimer !== null) {
    window.clearInterval(clockTimer);
    clockTimer = null;
  }
  if (rushTimer !== null) {
    window.clearInterval(rushTimer);
    rushTimer = null;
  }
  if (visionTimer !== null) {
    window.clearInterval(visionTimer);
    visionTimer = null;
  }
}

export function setClockTimer(fn: () => void, ms: number): void {
  if (clockTimer !== null) window.clearInterval(clockTimer);
  clockTimer = window.setInterval(fn, ms);
}

export function clearClockTimer(): void {
  if (clockTimer !== null) {
    window.clearInterval(clockTimer);
    clockTimer = null;
  }
}

export function setRushTimer(fn: () => void, ms: number): void {
  if (rushTimer !== null) window.clearInterval(rushTimer);
  rushTimer = window.setInterval(fn, ms);
}

export function clearRushTimer(): void {
  if (rushTimer !== null) {
    window.clearInterval(rushTimer);
    rushTimer = null;
  }
}

export function setVisionTimer(fn: () => void, ms: number): void {
  if (visionTimer !== null) window.clearInterval(visionTimer);
  visionTimer = window.setInterval(fn, ms);
}

export function clearVisionTimer(): void {
  if (visionTimer !== null) {
    window.clearInterval(visionTimer);
    visionTimer = null;
  }
}

export function getTerminalEval(fen: string, variant: GameVariant = 'standard'): EvalScore | null {
  if (variant === 'fogofwar') return null;
  const rules = new ChessRules(fen, variant);
  const out = rules.getOutcome();
  if (!out.over) return null;
  if (out.reason === 'Checkmate' || out.reason === 'King of the Hill' || out.reason === 'Three-Check') {
    return {
      cp: null,
      mate: out.winner === 'w' ? 1 : -1,
      depth: 99,
      bestMove: '',
    };
  }
  return { cp: 0, mate: null, depth: 99, bestMove: '' };
}

export function persistSettings(): void {
  saveSettings(appState.settings);
}

export function persistProfile(p: PlayerProfile): void {
  appState.profile = p;
  saveProfile(p);
}

export function persistStats(s: UserStats): void {
  appState.stats = s;
  saveStats(s);
}

export function applySettingsToDom(): void {
  const s = appState.settings;
  sound.enabled = s.soundEnabled;
  sound.setTheme(s.soundTheme);
  if (PIECE_SETS.some((p) => p.id === s.pieceSet)) {
    preloadPieceSet(s.pieceSet);
  }
  if (!SOUND_THEMES.some((st) => st.id === s.soundTheme)) {
    s.soundTheme = 'default';
  }

  const theme = BOARD_THEMES.find((t) => t.id === s.boardTheme) || BOARD_THEMES[0];
  document.documentElement.style.setProperty('--sq-light', theme.light);
  document.documentElement.style.setProperty('--sq-dark', theme.dark);
  document.documentElement.style.setProperty('--coord-light', theme.light);
  document.documentElement.style.setProperty('--coord-dark', theme.dark);
  document.documentElement.style.setProperty('--board-img', `url('${theme.img}')`);

  const animMs = s.animationSpeed === 'fast' ? '85ms' : s.animationSpeed === 'off' ? '0ms' : '145ms';
  document.documentElement.style.setProperty('--piece-anim', animMs);

  const stage = document.getElementById('board-stage');
  if (stage) {
    stage.classList.toggle('coords-outside', s.coordsMode === 'outside');
    const forceHideCoords = appState.mode === 'vision' && !appState.visionShowCoords;
    stage.classList.toggle('coords-off', s.coordsMode === 'off' || forceHideCoords);
  }

  document.body.classList.toggle('is-focus-mode', s.focusMode);

  const railSoundBtn = document.getElementById('rail-sound-btn');
  if (railSoundBtn) railSoundBtn.classList.toggle('is-on', s.soundEnabled);

  const railEvalBtn = document.getElementById('rail-eval-btn');
  if (railEvalBtn) railEvalBtn.classList.toggle('is-on', s.showEvalBar);

  const railFocusBtn = document.getElementById('rail-focus-btn');
  if (railFocusBtn) railFocusBtn.classList.toggle('is-on', s.focusMode);

  const evalBar = document.getElementById('eval-bar');
  if (evalBar) {
    const isFullPage = isFullPageRoute(appState.route);
    const hideEval =
      isFullPage ||
      !s.showEvalBar ||
      appState.mode === 'puzzle' ||
      appState.mode === 'rush' ||
      appState.mode === 'daily' ||
      appState.mode === 'vision' ||
      appState.mode === 'solo' ||
      appState.editorMode ||
      appState.variant === 'fogofwar';
    evalBar.classList.toggle('is-hidden', hideEval);
  }
}

export function isFullPageRoute(route: RouteId): boolean {
  return (
    route === 'home' ||
    route === 'learn-openings' ||
    route === 'learn-rules' ||
    route === 'more-archive' ||
    route === 'more-stats'
  );
}

// Shared UI hook registry so views don't form cyclic static dependencies
export interface AppHooks {
  navigateTo: (route: RouteId, payload?: unknown) => void;
  renderBoard: () => void;
  syncPlayerBars: () => void;
  syncClocks: () => void;
  syncEvalBar: () => void;
  syncPanel: () => void;
  openSettingsModal: () => void;
  openCreditsModal: () => void;
  openShareModal: () => void;
  commitMove: (move: Move) => void;
  handleEditorSquareClick: (r: number, c: number) => void;
  handleVisionSquareClick: (r: number, c: number) => void;
  handleSoloSquareClick: (r: number, c: number) => void;
  onBranchMove?: (move: Move) => void;
  loadAnalysisFen?: (fen: string) => void;
  loadAnalysisPgn?: (pgn: string) => void;
  loadReviewPgn?: (pgn: string, meta?: { white?: string; black?: string }) => void;
  launchPositionVsBot?: (fen: string) => void;
  updateAnalysisEngine?: () => void;
}

export const hooks: AppHooks = {
  navigateTo: () => {},
  renderBoard: () => {},
  syncPlayerBars: () => {},
  syncClocks: () => {},
  syncEvalBar: () => {},
  syncPanel: () => {},
  openSettingsModal: () => {},
  openCreditsModal: () => {},
  openShareModal: () => {},
  commitMove: () => {},
  handleEditorSquareClick: () => {},
  handleVisionSquareClick: () => {},
  handleSoloSquareClick: () => {},
};

export function routeToNavSection(route: RouteId): NavSection {
  if (route === 'home') return 'home';
  if (route.startsWith('play-')) return 'play';
  if (route.startsWith('puzzles-')) return 'puzzles';
  if (route.startsWith('learn-')) return 'learn';
  if (route.startsWith('train-')) return 'train';
  return 'more';
}

export function cancelEngines(): void {
  botEngine.cancel();
  evalEngine.cancel();
}
