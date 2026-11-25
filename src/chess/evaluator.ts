import { ChessRules } from './chess-rules';
import { isBookMove } from './openings';
import { CLASSIFICATION_META } from './icons';
import type { Classification, Color, EvalScore, HistoryEntry, Move, PieceType } from './types';

const PIECE_CP: Record<PieceType, number> = {
  P: 100,
  N: 320,
  B: 330,
  R: 500,
  Q: 900,
  K: 0,
};

/**
 * Convert Stockfish evaluation (White perspective) into White Expected Points [0, 1].
 */
export function evalToWhiteEP(score: EvalScore | null | undefined): number {
  if (!score) return 0.5;
  if (score.mate !== null) {
    return score.mate > 0 ? 1 : 0;
  }
  if (score.wdl) {
    const [w, d, l] = score.wdl;
    const total = w + d + l;
    if (total > 0) {
      return (w + 0.5 * d) / total;
    }
  }
  const cp = score.cp ?? 0;
  return 1 / (1 + Math.exp(-0.00368208 * cp));
}

export function secondLineToWhiteEP(score: EvalScore | null | undefined): number | null {
  if (!score || !score.secondBestMove) return null;
  if (score.secondMate !== null && score.secondMate !== undefined) {
    return score.secondMate > 0 ? 1 : 0;
  }
  if (score.secondWdl) {
    const [w, d, l] = score.secondWdl;
    const total = w + d + l;
    if (total > 0) return (w + 0.5 * d) / total;
  }
  if (score.secondCp !== null && score.secondCp !== undefined) {
    return 1 / (1 + Math.exp(-0.00368208 * score.secondCp));
  }
  return null;
}

/**
 * Map evaluation to White's visual percentage height [0, 100] on the eval bar.
 */
export function evalToBarPercent(score: EvalScore | null | undefined): number {
  if (!score) return 50;
  if (score.mate !== null) {
    return score.mate > 0 ? 100 : 0;
  }
  const ep = evalToWhiteEP(score);
  return Math.max(4, Math.min(96, ep * 100));
}

export function formatBarEvalLabel(score: EvalScore | null | undefined, gameOutcomeWinner?: Color | 'draw' | null): {
  text: string;
  favored: Color;
} {
  if (gameOutcomeWinner === 'w') return { text: '1-0', favored: 'w' };
  if (gameOutcomeWinner === 'b') return { text: '0-1', favored: 'b' };
  if (gameOutcomeWinner === 'draw') return { text: '0.0', favored: 'w' };

  if (!score) return { text: '0.0', favored: 'w' };

  if (score.mate !== null) {
    return {
      text: `M${Math.abs(score.mate)}`,
      favored: score.mate > 0 ? 'w' : 'b',
    };
  }

  const cp = score.cp ?? 0;
  const favored: Color = cp >= 0 ? 'w' : 'b';
  const pawns = (Math.abs(cp) / 100).toFixed(1);
  return {
    text: pawns === '0.0' ? '0.0' : pawns,
    favored,
  };
}

export function formatSignedEval(score: EvalScore | null | undefined): string {
  if (!score) return '0.0';
  if (score.mate !== null) {
    return score.mate > 0 ? `+M${score.mate}` : `-M${Math.abs(score.mate)}`;
  }
  const cp = score.cp ?? 0;
  const val = (cp / 100).toFixed(1);
  if (cp > 0 && val !== '0.0') return `+${val}`;
  return val;
}

function isSoundSacrifice(fenBefore: string, fenAfter: string, move: Move): boolean {
  const mover = move.piece[0] as Color;
  const enemy: Color = mover === 'w' ? 'b' : 'w';
  const movedType = move.piece[1] as PieceType;

  // Non-pawn sacrifice check: piece lands on a square attacked by opponent and is worth more than captured piece (or worth >= 300)
  const rulesAfter = new ChessRules(fenAfter);
  const movedVal = PIECE_CP[move.promotion || movedType];
  const capturedVal = move.captured ? PIECE_CP[move.captured[1] as PieceType] : 0;

  if (movedVal >= 300 && movedVal > capturedVal + 100 && rulesAfter.isAttacked(move.to.r, move.to.c, enemy)) {
    return true;
  }

  // Or another higher-value friendly piece was left en prise while making an attacking move
  const rulesBefore = new ChessRules(fenBefore);
  const beforePieceCount = countMaterialFor(rulesBefore, mover);
  const afterPieceCount = countMaterialFor(rulesAfter, mover);
  if (beforePieceCount > afterPieceCount && movedVal >= 300) return true;

  return false;
}

function countMaterialFor(rules: ChessRules, color: Color): number {
  let sum = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = rules.board[r][c];
      if (p && p[0] === color) sum += PIECE_CP[p[1] as PieceType];
    }
  }
  return sum;
}

export function classifyPlayedMove(params: {
  fenBefore: string;
  fenAfter: string;
  move: Move;
  uci: string;
  san: string;
  evalBefore: EvalScore | null;
  evalAfter: EvalScore | null;
  sanHistory: string[];
}): { classification: Classification; epBefore: number; epAfter: number; epLoss: number } {
  const mover = params.move.piece[0] as Color;
  const epBeforeWhite = evalToWhiteEP(params.evalBefore);
  const epAfterWhite = evalToWhiteEP(params.evalAfter);

  const epBefore = mover === 'w' ? epBeforeWhite : 1 - epBeforeWhite;
  const epAfter = mover === 'w' ? epAfterWhite : 1 - epAfterWhite;
  const epLoss = Math.max(0, epBefore - epAfter);

  // 1. Opening Book
  if (isBookMove(params.sanHistory) && epLoss <= 0.08) {
    return { classification: 'book', epBefore, epAfter, epLoss };
  }

  const isTopMove = Boolean(params.evalBefore?.bestMove && params.evalBefore.bestMove === params.uci);
  const secondWhiteEP = secondLineToWhiteEP(params.evalBefore);
  const secondMoverEP =
    secondWhiteEP !== null ? (mover === 'w' ? secondWhiteEP : 1 - secondWhiteEP) : null;

  // Check forced mate transitions
  const mateBefore = params.evalBefore?.mate ?? null;
  const mateAfter = params.evalAfter?.mate ?? null;
  const hadForcedWin = mateBefore !== null && (mover === 'w' ? mateBefore > 0 : mateBefore < 0);
  const hasForcedWin = mateAfter !== null && (mover === 'w' ? mateAfter > 0 : mateAfter < 0);
  const walkedIntoMate = mateAfter !== null && (mover === 'w' ? mateAfter < 0 : mateAfter > 0);

  if (walkedIntoMate && !hadForcedWin && epBefore > 0.25) {
    return { classification: 'blunder', epBefore, epAfter, epLoss: Math.max(epLoss, 0.35) };
  }

  if (hadForcedWin && !hasForcedWin && epAfter < 0.72) {
    return { classification: 'miss', epBefore, epAfter, epLoss };
  }

  // 2. Brilliant (!!) - sound material sacrifice that keeps strong position
  if (
    (isTopMove || epLoss <= 0.025) &&
    epAfter >= 0.48 &&
    epBefore < 0.94 &&
    isSoundSacrifice(params.fenBefore, params.fenAfter, params.move)
  ) {
    return { classification: 'brilliant', epBefore, epAfter, epLoss };
  }

  // 3. Great (!) - only good move in a critical position
  if (
    (isTopMove || epLoss <= 0.012) &&
    secondMoverEP !== null &&
    epBefore - secondMoverEP >= 0.15 &&
    epAfter >= 0.42
  ) {
    return { classification: 'great', epBefore, epAfter, epLoss };
  }

  // 4. Best / Excellent / Good / Inaccuracy / Miss / Mistake / Blunder
  if (isTopMove || epLoss <= 0.006) {
    return { classification: 'best', epBefore, epAfter, epLoss };
  }
  if (epLoss <= 0.02) {
    return { classification: 'excellent', epBefore, epAfter, epLoss };
  }
  if (epLoss <= 0.05) {
    return { classification: 'good', epBefore, epAfter, epLoss };
  }
  if (epLoss <= 0.1) {
    return { classification: 'inaccuracy', epBefore, epAfter, epLoss };
  }
  if (epBefore >= 0.74 && epAfter >= 0.42 && epLoss >= 0.14) {
    return { classification: 'miss', epBefore, epAfter, epLoss };
  }
  if (epLoss <= 0.2) {
    return { classification: 'mistake', epBefore, epAfter, epLoss };
  }

  return { classification: 'blunder', epBefore, epAfter, epLoss };
}

export function generateCoachComment(params: {
  san: string;
  classification: Classification;
  move: Move;
  bestMoveSan?: string;
  openingName?: string;
}): string {
  const { san, classification, move, bestMoveSan, openingName } = params;

  if (san.endsWith('#')) {
    return `${san} delivers checkmate and seals the game.`;
  }

  switch (classification) {
    case 'book':
      return openingName && openingName !== 'Custom Play'
        ? `${san} follows ${openingName} theory.`
        : `${san} is a solid opening book move.`;
    case 'brilliant':
      return `${san} is a brilliant sacrifice that seizes the initiative!`;
    case 'great':
      return `${san} finds the critical move the position demanded.`;
    case 'best':
      if (move.castle) return `${san} castles the king to safety and connects the rooks.`;
      if (move.captured) return `${san} is the top engine choice, winning key material.`;
      return `${san} is the strongest move in this position.`;
    case 'excellent':
      return `${san} is an accurate move that keeps the pressure on.`;
    case 'good':
      return `${san} is a reasonable, solid continuation.`;
    case 'inaccuracy':
      return bestMoveSan && bestMoveSan !== san
        ? `${san} is slightly imprecise. ${bestMoveSan} kept a tighter grip.`
        : `${san} gives up a small edge in the position.`;
    case 'mistake':
      return bestMoveSan && bestMoveSan !== san
        ? `${san} is a mistake that concedes ground. ${bestMoveSan} was much better.`
        : `${san} drops a noticeable share of your advantage.`;
    case 'miss':
      return bestMoveSan && bestMoveSan !== san
        ? `${san} misses a winning chance! ${bestMoveSan} punished the position.`
        : `${san} misses a critical tactical opportunity.`;
    case 'blunder':
      return bestMoveSan && bestMoveSan !== san
        ? `${san} is a blunder! ${bestMoveSan} was needed to hold the position.`
        : `${san} severely damages the position.`;
  }
}

export interface CapsSummary {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteEstRating: number;
  blackEstRating: number;
  counts: {
    w: Record<Classification, number>;
    b: Record<Classification, number>;
  };
}

function emptyCounts(): Record<Classification, number> {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    book: 0,
    inaccuracy: 0,
    mistake: 0,
    miss: 0,
    blunder: 0,
  };
}

/**
 * Compute Chess.com-style CAPS accuracy & estimated game rating from analyzed move history.
 */
export function computeCAPS(history: HistoryEntry[]): CapsSummary {
  const counts = { w: emptyCounts(), b: emptyCounts() };
  const wScores: number[] = [];
  const bScores: number[] = [];

  history.forEach((entry, idx) => {
    const color: Color = idx % 2 === 0 ? 'w' : 'b';
    const cls: Classification = entry.classification || 'good';
    counts[color][cls]++;

    let moveAcc = 92;
    if (entry.epLoss !== undefined) {
      const lossPct = Math.max(0, entry.epLoss * 100);
      moveAcc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * lossPct) - 3.1669));
    } else {
      const fallback: Record<Classification, number> = {
        brilliant: 100,
        great: 99,
        best: 98,
        book: 97,
        excellent: 93,
        good: 85,
        inaccuracy: 68,
        miss: 46,
        mistake: 42,
        blunder: 14,
      };
      moveAcc = fallback[cls];
    }

    if (color === 'w') wScores.push(moveAcc);
    else bScores.push(moveAcc);
  });

  const calcSideAcc = (arr: number[]): number => {
    if (!arr.length) return 100;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const clamped = arr.map((v) => Math.max(8, v));
    const harm = clamped.length / clamped.reduce((a, b) => a + 1 / b, 0);
    return Number((0.65 * mean + 0.35 * harm).toFixed(1));
  };

  const whiteAccuracy = calcSideAcc(wScores);
  const blackAccuracy = calcSideAcc(bScores);

  const accToRating = (acc: number): number => {
    const r = 350 + Math.pow(Math.max(0, acc) / 100, 2.25) * 2450;
    return Math.round(r / 50) * 50;
  };

  return {
    whiteAccuracy,
    blackAccuracy,
    whiteEstRating: wScores.length ? accToRating(whiteAccuracy) : 1200,
    blackEstRating: bScores.length ? accToRating(blackAccuracy) : 1200,
    counts,
  };
}

export const CLASSIFICATION_ORDER: Classification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'miss',
  'blunder',
];

export { CLASSIFICATION_META };
