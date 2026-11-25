import type {
  BoardThemeId,
  ChessSettings,
  PieceSetId,
  PlayerProfile,
  SavedGame,
  SoundThemeId,
  UserStats,
} from './types';

const SETTINGS_KEY = 'chessnova_settings_v4';
const LEGACY_SETTINGS_KEY = 'chessnova_settings_v3';
const PROFILE_KEY = 'chessnova_profile_v1';
const ARCHIVE_KEY = 'chessnova_archive_v1';
const STATS_KEY = 'chessnova_stats_v1';

const VALID_BOARDS: BoardThemeId[] = [
  'green',
  'brown',
  'walnut',
  'icy_sea',
  'glass',
  'purple',
  'tournament',
  'blue',
  'dark_wood',
  'marble',
];

const VALID_PIECES: PieceSetId[] = [
  'neo',
  'classic',
  'wood',
  'glass',
  'icy_sea',
  'alpha',
  'neo_wood',
  'tournament',
  'vintage',
  'marble',
];

const VALID_SOUNDS: SoundThemeId[] = [
  'default',
  'marble',
  'metal',
  'nature',
  'newspaper',
  'space',
];

export const DEFAULT_SETTINGS: ChessSettings = {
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
  autoPromoteQueen: false,
  confirmMoves: false,
  showThreatArrow: false,
  showBestArrow: false,
  focusMode: false,
  analysisMultiPV: 3,
  analysisDepth: 16,
  botChatEnabled: true,
};

export function loadSettings(): ChessSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) || localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (raw) {
      const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      if (!VALID_BOARDS.includes(merged.boardTheme)) merged.boardTheme = 'green';
      if (!VALID_PIECES.includes(merged.pieceSet)) merged.pieceSet = 'neo';
      if (!VALID_SOUNDS.includes(merged.soundTheme)) merged.soundTheme = 'default';
      merged.analysisMultiPV = Math.max(1, Math.min(5, Number(merged.analysisMultiPV) || 3));
      merged.analysisDepth = Math.max(12, Math.min(20, Number(merged.analysisDepth) || 16));
      return merged;
    }
  } catch {
    // Ignore storage failures
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: ChessSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Ignore
  }
}

export function getDefaultProfile(): PlayerProfile {
  return {
    name: 'Guest',
    avatar: 'user',
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      return { ...getDefaultProfile(), ...JSON.parse(raw) };
    }
  } catch {
    // Ignore
  }
  return getDefaultProfile();
}

export function saveProfile(p: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    // Ignore
  }
}

export function getDefaultStats(): UserStats {
  const today = new Date().toISOString().slice(0, 10);
  return {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    adaptiveElo: 1100,
    puzzleRating: 1150,
    puzzleSolved: 0,
    puzzleFailed: 0,
    puzzleStreak: 0,
    bestPuzzleStreak: 0,
    solvedPuzzleIds: [],
    failedPuzzleIds: [],
    dailySolvedDates: [],
    rushBest3: 0,
    rushBest5: 0,
    rushBestSurvival: 0,
    rushTodayDate: today,
    rushTodayBest: 0,
    visionBestCoords: 0,
    visionBestMoves: 0,
    visionBestBoth: 0,
    completedLessons: [],
    completedDrills: [],
    completedSolo: [],
  };
}

export function loadStats(): UserStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    const today = new Date().toISOString().slice(0, 10);
    if (raw) {
      const merged: UserStats = { ...getDefaultStats(), ...JSON.parse(raw) };
      if (merged.rushTodayDate !== today) {
        merged.rushTodayDate = today;
        merged.rushTodayBest = 0;
      }
      return merged;
    }
  } catch {
    // Ignore
  }
  return getDefaultStats();
}

export function saveStats(stats: UserStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore
  }
}

export function getGamesArchive(): SavedGame[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveGameToArchive(game: SavedGame): void {
  try {
    const list = getGamesArchive();
    const filtered = list.filter((g) => g.id !== game.id);
    filtered.unshift(game);
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(filtered.slice(0, 100)));
  } catch {
    // Ignore
  }
}

export function deleteArchivedGame(id: string): void {
  try {
    const list = getGamesArchive().filter((g) => g.id !== id);
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(list));
  } catch {
    // Ignore
  }
}

export function clearGamesArchive(): void {
  try {
    localStorage.removeItem(ARCHIVE_KEY);
  } catch {
    // Ignore
  }
}

export function recordGameResult(
  stats: UserStats,
  winner: 'w' | 'b' | 'draw',
  userColor: 'w' | 'b',
  wasBotGame: boolean,
  isAdaptiveBot: boolean
): UserStats {
  const next = { ...stats };
  next.gamesPlayed += 1;
  if (winner === 'draw') {
    next.draws += 1;
  } else if (winner === userColor) {
    next.wins += 1;
    if (wasBotGame && isAdaptiveBot) {
      next.adaptiveElo = Math.min(3000, next.adaptiveElo + 50);
    }
  } else {
    next.losses += 1;
    if (wasBotGame && isAdaptiveBot) {
      next.adaptiveElo = Math.max(250, next.adaptiveElo - 50);
    }
  }
  saveStats(next);
  return next;
}

export function recordPuzzleOutcome(
  stats: UserStats,
  puzzleId: string,
  puzzleRating: number,
  solved: boolean
): UserStats {
  const next = {
    ...stats,
    solvedPuzzleIds: [...stats.solvedPuzzleIds],
    failedPuzzleIds: [...stats.failedPuzzleIds],
  };

  // Elo adjustment
  const expected = 1 / (1 + Math.pow(10, (puzzleRating - next.puzzleRating) / 400));
  const delta = Math.round(28 * ((solved ? 1 : 0) - expected));
  next.puzzleRating = Math.max(400, Math.min(3200, next.puzzleRating + delta));

  if (solved) {
    next.puzzleSolved += 1;
    next.puzzleStreak += 1;
    next.bestPuzzleStreak = Math.max(next.bestPuzzleStreak, next.puzzleStreak);
    if (!next.solvedPuzzleIds.includes(puzzleId)) {
      next.solvedPuzzleIds.push(puzzleId);
    }
  } else {
    next.puzzleFailed += 1;
    next.puzzleStreak = 0;
    if (!next.failedPuzzleIds.includes(puzzleId)) {
      next.failedPuzzleIds.push(puzzleId);
    }
  }
  saveStats(next);
  return next;
}

export function recordDailySolved(stats: UserStats, dateStr: string): UserStats {
  if (stats.dailySolvedDates.includes(dateStr)) return stats;
  const next = {
    ...stats,
    dailySolvedDates: [...stats.dailySolvedDates, dateStr],
  };
  saveStats(next);
  return next;
}

export function recordRushScore(
  stats: UserStats,
  mode: '3min' | '5min' | 'survival',
  score: number
): UserStats {
  const today = new Date().toISOString().slice(0, 10);
  const next = { ...stats };
  if (next.rushTodayDate !== today) {
    next.rushTodayDate = today;
    next.rushTodayBest = 0;
  }
  next.rushTodayBest = Math.max(next.rushTodayBest, score);
  if (mode === '3min') next.rushBest3 = Math.max(next.rushBest3, score);
  else if (mode === '5min') next.rushBest5 = Math.max(next.rushBest5, score);
  else next.rushBestSurvival = Math.max(next.rushBestSurvival, score);
  saveStats(next);
  return next;
}

export function recordVisionScore(
  stats: UserStats,
  mode: 'coords' | 'moves' | 'both',
  score: number
): UserStats {
  const next = { ...stats };
  if (mode === 'coords') next.visionBestCoords = Math.max(next.visionBestCoords, score);
  else if (mode === 'moves') next.visionBestMoves = Math.max(next.visionBestMoves, score);
  else next.visionBestBoth = Math.max(next.visionBestBoth, score);
  saveStats(next);
  return next;
}

export function markLessonCompleted(stats: UserStats, lessonId: string): UserStats {
  if (stats.completedLessons.includes(lessonId)) return stats;
  const next = { ...stats, completedLessons: [...stats.completedLessons, lessonId] };
  saveStats(next);
  return next;
}

export function markDrillCompleted(stats: UserStats, drillId: string): UserStats {
  if (stats.completedDrills.includes(drillId)) return stats;
  const next = { ...stats, completedDrills: [...stats.completedDrills, drillId] };
  saveStats(next);
  return next;
}

export function markSoloCompleted(stats: UserStats, soloId: string): UserStats {
  if (stats.completedSolo.includes(soloId)) return stats;
  const next = { ...stats, completedSolo: [...stats.completedSolo, soloId] };
  saveStats(next);
  return next;
}

export function exportAllBackupJson(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      profile: loadProfile(),
      settings: loadSettings(),
      stats: loadStats(),
      games: getGamesArchive(),
    },
    null,
    2
  );
}

export function resetAllProgress(): UserStats {
  const fresh = getDefaultStats();
  saveStats(fresh);
  clearGamesArchive();
  return fresh;
}
