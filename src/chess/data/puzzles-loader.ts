import { PUZZLES as BUILTIN_PUZZLES } from '../puzzles';
import type { PuzzleData } from '../types';

export const PUZZLE_THEME_LABELS: Record<string, string> = {
  mateIn1: 'Mate in 1',
  mateIn2: 'Mate in 2',
  mateIn3: 'Mate in 3',
  backRankMate: 'Back Rank Mate',
  smotheredMate: 'Smothered Mate',
  fork: 'Fork',
  pin: 'Pin',
  skewer: 'Skewer',
  discoveredAttack: 'Discovered Attack',
  deflection: 'Deflection',
  sacrifice: 'Sacrifice',
  hangingPiece: 'Hanging Piece',
  endgame: 'Endgame',
  promotion: 'Promotion',
  crushing: 'Crushing Tactic',
  trappedPiece: 'Trapped Piece',
  interference: 'Interference',
  xRayAttack: 'X-Ray Attack',
};

export function formatPuzzleTheme(theme: string): string {
  if (!theme) return 'Tactic';
  if (PUZZLE_THEME_LABELS[theme]) return PUZZLE_THEME_LABELS[theme];
  return theme
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

let cachedPuzzles: PuzzleData[] | null = null;
let loadPromise: Promise<PuzzleData[]> | null = null;

function fallbackList(): PuzzleData[] {
  return BUILTIN_PUZZLES.map((p) => ({
    id: p.id,
    fen: p.fen,
    moves: p.moves,
    rating: p.rating,
    theme: p.theme,
    themes: [p.theme],
    title: p.title,
    hint: p.hint,
  }));
}

export async function loadPuzzlesLibrary(): Promise<PuzzleData[]> {
  if (cachedPuzzles) return cachedPuzzles;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const res = await fetch('/chess/data/puzzles.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const arr = Array.isArray(json.puzzles) ? (json.puzzles as PuzzleData[]) : [];
      if (arr.length > 0) {
        cachedPuzzles = arr;
        return arr;
      }
    } catch {
      // Fallback safely to built-in curated puzzles
    }
    cachedPuzzles = fallbackList();
    return cachedPuzzles;
  })();

  return loadPromise;
}

export function getSyncPuzzles(): PuzzleData[] {
  return cachedPuzzles || fallbackList();
}

export function getRatedPuzzle(
  list: PuzzleData[],
  userRating: number,
  excludeIds: Set<string>
): PuzzleData {
  const candidates = list.filter(
    (p) => !excludeIds.has(p.id) && Math.abs(p.rating - userRating) <= 180
  );
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const near = [...list]
    .filter((p) => !excludeIds.has(p.id))
    .sort((a, b) => Math.abs(a.rating - userRating) - Math.abs(b.rating - userRating));
  if (near.length > 0) return near[0];
  return list[Math.floor(Math.random() * list.length)];
}

export function getDailyPuzzle(list: PuzzleData[], dateStr: string): PuzzleData {
  const pool = list.filter((p) => p.rating >= 950 && p.rating <= 1750);
  const src = pool.length ? pool : list;
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = Math.abs(hash) % src.length;
  return src[idx];
}

export function buildRushQueue(list: PuzzleData[]): PuzzleData[] {
  const sorted = [...list].sort((a, b) => a.rating - b.rating);
  const used = new Set<string>();
  const queue: PuzzleData[] = [];

  // Sample smoothly escalating difficulty across 75 rounds
  const step = Math.max(1, Math.floor(sorted.length / 75));
  for (let i = 0; i < sorted.length && queue.length < 75; i += step) {
    const windowSlice = sorted.slice(i, Math.min(sorted.length, i + step));
    const pick = windowSlice[Math.floor(Math.random() * windowSlice.length)];
    if (pick && !used.has(pick.id)) {
      used.add(pick.id);
      queue.push(pick);
    }
  }
  return queue;
}

export function filterCustomPuzzles(
  list: PuzzleData[],
  opts: {
    themes: string[];
    minRating: number;
    maxRating: number;
    include: 'all' | 'failed' | 'unsolved';
    failedIds: string[];
    solvedIds: string[];
  }
): PuzzleData[] {
  const failedSet = new Set(opts.failedIds);
  const solvedSet = new Set(opts.solvedIds);

  return list.filter((p) => {
    if (p.rating < opts.minRating || p.rating > opts.maxRating) return false;
    if (opts.include === 'failed' && !failedSet.has(p.id)) return false;
    if (opts.include === 'unsolved' && solvedSet.has(p.id)) return false;
    if (opts.themes.length > 0) {
      const hasTheme = opts.themes.some((th) => p.theme === th || p.themes.includes(th));
      if (!hasTheme) return false;
    }
    return true;
  });
}
