export type Color = 'w' | 'b';
export type PieceType = 'P' | 'N' | 'B' | 'R' | 'Q' | 'K';
export type PromoPieceType = 'Q' | 'R' | 'B' | 'N';
export type PieceCode = `${Color}${PieceType}`;

export interface Square {
  r: number; // 0 = rank 8, 7 = rank 1
  c: number; // 0 = file a, 7 = file h
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface CastlingRookFiles {
  wK: number;
  wQ: number;
  bK: number;
  bQ: number;
}

export interface Move {
  from: Square;
  to: Square;
  piece: PieceCode;
  captured?: PieceCode | null;
  promotion?: PromoPieceType;
  enPassant?: boolean;
  castle?: 'K' | 'Q';
  castleRookCol?: number;
  doublePawn?: boolean;
}

export type Classification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'forced'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

export interface CandidateLine {
  multipv: number;
  depth: number;
  cp: number | null;
  mate: number | null;
  wdl?: [number, number, number];
  pv: string[];
}

export interface EvalScore {
  cp: number | null;
  mate: number | null;
  depth: number;
  wdl?: [number, number, number]; // [whiteWin, draw, blackWin] per mille (0-1000), White perspective
  bestMove?: string;
  pv?: string[];
  secondBestMove?: string;
  secondCp?: number | null;
  secondMate?: number | null;
  secondWdl?: [number, number, number];
}

export interface HistoryEntry {
  move: Move;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  boardAfter: (PieceCode | null)[][];
  evalBefore?: EvalScore | null;
  evalAfter?: EvalScore | null;
  bestMoveUci?: string;
  bestMoveSan?: string;
  classification?: Classification;
  coachText?: string;
  openingName?: string;
  openingEco?: string;
  epBefore?: number;
  epAfter?: number;
  epLoss?: number;
}

export type GameMode =
  | 'bot'
  | 'coach'
  | 'pvp'
  | 'puzzle'
  | 'rush'
  | 'daily'
  | 'analysis'
  | 'lesson'
  | 'drill'
  | 'vision'
  | 'solo';

export type NavSection = 'home' | 'play' | 'puzzles' | 'learn' | 'train' | 'more';

export type RouteId =
  | 'home'
  | 'play-hub'
  | 'play-bots'
  | 'play-coach'
  | 'play-pvp'
  | 'play-variants'
  | 'puzzles-hub'
  | 'puzzles-rated'
  | 'puzzles-daily'
  | 'puzzles-rush'
  | 'puzzles-custom'
  | 'learn-lessons'
  | 'learn-openings'
  | 'learn-rules'
  | 'train-analysis'
  | 'train-review'
  | 'train-practice'
  | 'train-endgames'
  | 'train-vision'
  | 'train-editor'
  | 'more-solo'
  | 'more-archive'
  | 'more-stats';

export type GameVariant = 'standard' | 'chess960' | 'koth' | 'threecheck' | 'fogofwar' | 'odds';

export type BoardThemeId =
  | 'green'
  | 'brown'
  | 'walnut'
  | 'icy_sea'
  | 'glass'
  | 'purple'
  | 'tournament'
  | 'blue'
  | 'dark_wood'
  | 'marble';

export type PieceSetId =
  | 'neo'
  | 'classic'
  | 'wood'
  | 'glass'
  | 'icy_sea'
  | 'alpha'
  | 'neo_wood'
  | 'tournament'
  | 'vintage'
  | 'marble';

export type SoundThemeId = 'default' | 'marble' | 'metal' | 'nature' | 'newspaper' | 'space';

export interface ChessSettings {
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  soundTheme: SoundThemeId;
  soundEnabled: boolean;
  showEvalBar: boolean;
  showBadges: boolean;
  showCoach: boolean;
  showLegalMoves: boolean;
  highlightLastMove: boolean;
  premovesEnabled: boolean;
  coordsMode: 'inside' | 'outside' | 'off';
  animationSpeed: 'fast' | 'normal' | 'off';
  autoFlipPvp: boolean;
  allowTakebacks: boolean;
  autoPromoteQueen: boolean;
  confirmMoves: boolean;
  showThreatArrow: boolean;
  showBestArrow: boolean;
  focusMode: boolean;
  analysisMultiPV: number;
  analysisDepth: number;
  botChatEnabled: boolean;
}

export type GameOutcome =
  | { over: false }
  | { over: true; winner: Color | 'draw'; reason: string };

export interface MaterialInfo {
  capturedByWhite: PieceCode[];
  capturedByBlack: PieceCode[];
  whiteScore: number;
  blackScore: number;
  whiteAdvantage: number;
  blackAdvantage: number;
}

export interface PuzzleData {
  id: string;
  fen: string;
  setupFen?: string;
  setupMove?: string;
  moves: string[];
  rating: number;
  theme: string;
  themes: string[];
  phase?: string;
  title?: string;
  hint?: string;
}

export interface SavedGame {
  id: string;
  date: string;
  mode: 'bot' | 'coach' | 'pvp' | 'drill';
  variant: GameVariant;
  whiteName: string;
  blackName: string;
  userColor: Color;
  opponentElo?: number;
  result: '1-0' | '0-1' | '1/2-1/2';
  winner: Color | 'draw';
  reason: string;
  openingEco: string;
  openingName: string;
  movesCount: number;
  whiteAccuracy?: number;
  blackAccuracy?: number;
  timeControl: string;
  pgn: string;
}

export type AvatarId = 'user' | 'white' | 'black' | 'coach' | 'engine';

export interface PlayerProfile {
  name: string;
  avatar: AvatarId;
  createdAt: string;
}

export interface UserStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  adaptiveElo: number;
  puzzleRating: number;
  puzzleSolved: number;
  puzzleFailed: number;
  puzzleStreak: number;
  bestPuzzleStreak: number;
  solvedPuzzleIds: string[];
  failedPuzzleIds: string[];
  dailySolvedDates: string[];
  rushBest3: number;
  rushBest5: number;
  rushBestSurvival: number;
  rushTodayDate: string;
  rushTodayBest: number;
  visionBestCoords: number;
  visionBestMoves: number;
  visionBestBoth: number;
  completedLessons: string[];
  completedDrills: string[];
  completedSolo: string[];
}
