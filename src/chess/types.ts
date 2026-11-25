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

export interface Move {
  from: Square;
  to: Square;
  piece: PieceCode;
  captured?: PieceCode | null;
  promotion?: PromoPieceType;
  enPassant?: boolean;
  castle?: 'K' | 'Q';
  doublePawn?: boolean;
}

export type Classification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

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

export type GameMode = 'bot' | 'pvp' | 'puzzle';
export type NavSection = 'play' | 'puzzles' | 'review' | 'openings';
export type BoardThemeId = 'green' | 'brown' | 'walnut' | 'icy_sea' | 'glass' | 'purple';
export type PieceSetId = 'neo' | 'classic' | 'wood' | 'glass' | 'icy_sea' | 'alpha';
export type SoundThemeId = 'default' | 'marble' | 'metal' | 'nature';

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
