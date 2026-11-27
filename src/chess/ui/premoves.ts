import { appState, hooks } from '../state';
import type { Color, PieceCode, Square } from '../types';

/**
 * Multiple premoves, modelled on chess.com: up to five moves queued during the
 * opponent's turn, played one per turn of yours, in the order they were made.
 * Later premoves are picked from the board as it will look once the earlier
 * ones have been played. Each premove is only checked for real when its turn
 * comes; if it has become illegal, it and everything queued after it are dropped.
 */
export const MAX_PREMOVES = 5;

type Board = (PieceCode | null)[][];

const sameSquare = (a: Square, b: Square): boolean => a.r === b.r && a.c === b.c;

function pathClear(board: Board, from: Square, to: Square): boolean {
  const dr = Math.sign(to.r - from.r);
  const dc = Math.sign(to.c - from.c);
  let r = from.r + dr;
  let c = from.c + dc;
  while (r !== to.r || c !== to.c) {
    if (board[r][c]) return false;
    r += dr;
    c += dc;
  }
  return true;
}

/** Piece geometry only: ignores checks, pins and whose turn it is (the real rules run at play time). */
export function isPseudoLegal(board: Board, from: Square, to: Square): boolean {
  const piece = board[from.r][from.c];
  if (!piece || sameSquare(from, to)) return false;
  const color = piece[0] as Color;
  const type = piece[1];
  const target = board[to.r][to.c];
  if (target && target[0] === color) return false;
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);

  switch (type) {
    case 'N':
      return (adr === 1 && adc === 2) || (adr === 2 && adc === 1);
    case 'B':
      return adr === adc && pathClear(board, from, to);
    case 'R':
      return (dr === 0 || dc === 0) && pathClear(board, from, to);
    case 'Q':
      return (adr === adc || dr === 0 || dc === 0) && pathClear(board, from, to);
    case 'K': {
      if (Math.max(adr, adc) === 1) return true;
      const homeRank = color === 'w' ? 7 : 0;
      return (
        dr === 0 &&
        adc === 2 &&
        from.r === homeRank &&
        from.c === 4 &&
        pathClear(board, from, { r: homeRank, c: dc > 0 ? 7 : 0 })
      );
    }
    case 'P': {
      const dir = color === 'w' ? -1 : 1;
      const startRank = color === 'w' ? 6 : 1;
      const epRank = color === 'w' ? 3 : 4;
      if (dc === 0 && dr === dir) return !target;
      if (dc === 0 && dr === 2 * dir) return from.r === startRank && !target && !board[from.r + dir][from.c];
      if (adc === 1 && dr === dir) return Boolean(target) || from.r === epRank; // may be en passant
      return false;
    }
    default:
      return false;
  }
}

/** The live board with the queued premoves played out (promotions become queens). */
export function virtualBoard(base: Board = appState.game.board, premoves = appState.premoves): Board {
  const board: Board = base.map((row) => row.slice());
  for (const pm of premoves) {
    const piece = board[pm.from.r][pm.from.c];
    if (!piece) continue;
    const color = piece[0] as Color;
    const dc = pm.to.c - pm.from.c;
    if (piece[1] === 'K' && Math.abs(dc) === 2) {
      const rookFrom = dc > 0 ? 7 : 0;
      const rookTo = dc > 0 ? 5 : 3;
      board[pm.from.r][rookTo] = board[pm.from.r][rookFrom];
      board[pm.from.r][rookFrom] = null;
    }
    if (piece[1] === 'P' && dc !== 0 && !board[pm.to.r][pm.to.c]) {
      board[pm.from.r][pm.to.c] = null; // en passant capture
    }
    const lastRank = color === 'w' ? 0 : 7;
    board[pm.to.r][pm.to.c] = piece[1] === 'P' && pm.to.r === lastRank ? (`${color}Q` as PieceCode) : piece;
    board[pm.from.r][pm.from.c] = null;
  }
  return board;
}

export type PremoveResult = 'queued' | 'full' | 'invalid';

export function queuePremoveMove(from: Square, to: Square, color: Color): PremoveResult {
  if (appState.premoves.length >= MAX_PREMOVES) return 'full';
  const board = virtualBoard();
  const piece = board[from.r][from.c];
  if (!piece || piece[0] !== color || !isPseudoLegal(board, from, to)) return 'invalid';
  appState.premoves = [...appState.premoves, { from, to }];
  return 'queued';
}

/** Drop the premove that ends on this square, along with every one queued after it. */
export function cancelPremovesFrom(sq: Square): boolean {
  const i = appState.premoves.findIndex((pm) => sameSquare(pm.to, sq));
  if (i < 0) return false;
  appState.premoves = appState.premoves.slice(0, i);
  return true;
}

/**
 * Play the first queued premove if it is `color`'s turn. If it is no longer legal,
 * the whole queue is cleared. `stillCurrent` guards against the game ending or being
 * replaced during the short delay.
 */
export function runNextPremove(color: Color, stillCurrent: () => boolean): void {
  const pm = appState.premoves[0];
  if (!pm || !appState.active || appState.game.turn !== color) return;
  const matches = appState.game
    .legalMoves(color)
    .filter((m) => sameSquare(m.from, pm.from) && sameSquare(m.to, pm.to));
  const chosen = matches.find((m) => m.promotion === 'Q') ?? matches[0];
  if (!chosen) {
    appState.premoves = [];
    hooks.renderBoard();
    return;
  }
  appState.premoves = appState.premoves.slice(1);
  window.setTimeout(() => {
    if (stillCurrent() && appState.active && appState.game.turn === color) hooks.commitMove(chosen);
  }, 90);
}
