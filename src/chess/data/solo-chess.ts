import type { PieceCode, PieceType, Square } from '../types';

export interface SoloChessPuzzle {
  id: string;
  level: number;
  tier: 'Beginner' | 'Intermediate' | 'Advanced';
  boardFen: string;
  solutionUcis: string[];
}

export interface SoloPieceState {
  code: PieceCode;
  r: number;
  c: number;
  movesLeft: number;
}

export interface SoloMove {
  from: Square;
  to: Square;
}

const FILES = 'abcdefgh';
const RANKS = '87654321';

export const SOLO_CHESS_PUZZLES: SoloChessPuzzle[] = [
  {
    id: 'solo-1',
    level: 1,
    tier: 'Beginner',
    boardFen: '8/8/8/4n3/8/8/4R3/4Q3',
    solutionUcis: ['e2e5', 'e1e5'],
  },
  {
    id: 'solo-2',
    level: 2,
    tier: 'Beginner',
    boardFen: '8/8/8/3n4/2B5/8/Q7/8',
    solutionUcis: ['c4d5', 'a2d5'],
  },
  {
    id: 'solo-3',
    level: 3,
    tier: 'Beginner',
    boardFen: '8/8/8/3K4/4r3/2N5/8/8',
    solutionUcis: ['c3e4', 'd5e4'],
  },
  {
    id: 'solo-4',
    level: 4,
    tier: 'Beginner',
    boardFen: '8/6B1/8/4n3/3P4/8/8/8',
    solutionUcis: ['d4e5', 'g7e5'],
  },
  {
    id: 'solo-5',
    level: 5,
    tier: 'Beginner',
    boardFen: '8/8/8/B1n5/8/8/8/R1Q5',
    solutionUcis: ['a1a5', 'a5c5', 'c1c5'],
  },
  {
    id: 'solo-6',
    level: 6,
    tier: 'Beginner',
    boardFen: '8/8/5b2/8/3n4/8/1B3Q2/8',
    solutionUcis: ['b2d4', 'd4f6', 'f2f6'],
  },
  {
    id: 'solo-7',
    level: 7,
    tier: 'Beginner',
    boardFen: '4R3/8/8/8/4b3/2n5/8/1N6',
    solutionUcis: ['b1c3', 'c3e4', 'e8e4'],
  },
  {
    id: 'solo-8',
    level: 8,
    tier: 'Intermediate',
    boardFen: '4R3/8/8/2p5/N3b3/8/8/7Q',
    solutionUcis: ['a4c5', 'c5e4', 'e8e4', 'h1e4'],
  },
  {
    id: 'solo-9',
    level: 9,
    tier: 'Intermediate',
    boardFen: '4R3/3K4/4p3/8/2n5/8/B7/8',
    solutionUcis: ['a2c4', 'c4e6', 'e8e6', 'd7e6'],
  },
  {
    id: 'solo-10',
    level: 10,
    tier: 'Intermediate',
    boardFen: '8/8/2r5/7B/8/5n2/3p4/1N6',
    solutionUcis: ['b1d2', 'd2f3', 'h5f3', 'f3c6'],
  },
  {
    id: 'solo-11',
    level: 11,
    tier: 'Intermediate',
    boardFen: '7B/8/p4n2/8/8/1Rq5/8/R7',
    solutionUcis: ['a1a6', 'a6f6', 'h8f6', 'f6c3', 'b3c3'],
  },
  {
    id: 'solo-12',
    level: 12,
    tier: 'Intermediate',
    boardFen: '8/6nR/8/8/3b4/8/6p1/3Q1K2',
    solutionUcis: ['d1d4', 'd4g7', 'h7g7', 'g7g2', 'f1g2'],
  },
  {
    id: 'solo-13',
    level: 13,
    tier: 'Intermediate',
    boardFen: 'Q6r/B7/8/8/3n4/2p5/1P6/8',
    solutionUcis: ['b2c3', 'c3d4', 'a7d4', 'd4h8', 'a8h8'],
  },
  {
    id: 'solo-14',
    level: 14,
    tier: 'Intermediate',
    boardFen: '8/8/8/1R2p3/8/5b2/8/Q3q1N1',
    solutionUcis: ['g1f3', 'f3e5', 'b5e5', 'e5e1', 'a1e1'],
  },
  {
    id: 'solo-15',
    level: 15,
    tier: 'Advanced',
    boardFen: '3R4/8/7B/8/2p2n2/8/1Q1p4/2R5',
    solutionUcis: ['c1c4', 'c4f4', 'h6f4', 'f4d2', 'd8d2', 'b2d2'],
  },
  {
    id: 'solo-16',
    level: 16,
    tier: 'Advanced',
    boardFen: '8/8/B7/8/2b5/3n4/4PK2/5r1R',
    solutionUcis: ['e2d3', 'd3c4', 'a6c4', 'c4f1', 'h1f1', 'f2f1'],
  },
  {
    id: 'solo-17',
    level: 17,
    tier: 'Advanced',
    boardFen: '4R3/8/8/B7/1r2n3/8/3p4/1N2q3',
    solutionUcis: ['b1d2', 'd2e4', 'e8e4', 'e4b4', 'a5b4', 'b4e1'],
  },
  {
    id: 'solo-18',
    level: 18,
    tier: 'Advanced',
    boardFen: '8/1B1r3b/8/8/4n3/5p2/6PR/3Q4',
    solutionUcis: ['g2f3', 'f3e4', 'b7e4', 'e4h7', 'h2h7', 'h7d7', 'd1d7'],
  },
  {
    id: 'solo-19',
    level: 19,
    tier: 'Advanced',
    boardFen: '1R6/8/n3p3/8/6B1/1b3qK1/R7/8',
    solutionUcis: ['a2a6', 'a6e6', 'g4e6', 'e6b3', 'b8b3', 'b3f3', 'g3f3'],
  },
  {
    id: 'solo-20',
    level: 20,
    tier: 'Advanced',
    boardFen: '8/1BB5/R6b/8/5n2/6p1/7P/4Q2r',
    solutionUcis: ['h2g3', 'g3f4', 'c7f4', 'f4h6', 'a6h6', 'h6h1', 'b7h1', 'e1h1'],
  },
];

export function parseSoloBoard(boardFen: string): SoloPieceState[] {
  const rows = boardFen.trim().split(/\s+/)[0].split('/');
  const valid: Record<string, PieceType> = { p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' };
  const list: SoloPieceState[] = [];
  for (let r = 0; r < 8 && r < rows.length; r++) {
    let c = 0;
    for (const ch of rows[r]) {
      if (/[1-8]/.test(ch)) {
        c += Number(ch);
      } else {
        const type = valid[ch.toLowerCase()];
        if (type && c < 8) {
          const color = ch === ch.toUpperCase() ? 'w' : 'b';
          list.push({ code: `${color}${type}` as PieceCode, r, c, movesLeft: 2 });
          c++;
        }
      }
    }
  }
  return list;
}

export function getSoloBoardGrid(pieces: SoloPieceState[]): (PieceCode | null)[][] {
  const grid: (PieceCode | null)[][] = Array.from({ length: 8 }, () => new Array<PieceCode | null>(8).fill(null));
  for (const p of pieces) {
    grid[p.r][p.c] = p.code;
  }
  return grid;
}

export function getSoloLegalCaptures(pieces: SoloPieceState[], r: number, c: number): Square[] {
  const src = pieces.find((p) => p.r === r && p.c === c);
  if (!src || src.movesLeft <= 0) return [];
  const grid = getSoloBoardGrid(pieces);
  const type = src.code[1] as PieceType;
  const results: Square[] = [];

  const isCapturableTarget = (tr: number, tc: number): boolean => {
    const target = grid[tr]?.[tc];
    if (!target) return false;
    return target[1] !== 'K'; // Kings can never be captured in Solo Chess
  };

  if (type === 'P') {
    const dir = src.code[0] === 'w' ? -1 : 1;
    const nr = r + dir;
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && isCapturableTarget(nr, nc)) {
        results.push({ r: nr, c: nc });
      }
    }
  } else if (type === 'N') {
    const deltas = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of deltas) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && isCapturableTarget(nr, nc)) {
        results.push({ r: nr, c: nc });
      }
    }
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && isCapturableTarget(nr, nc)) {
          results.push({ r: nr, c: nc });
        }
      }
    }
  } else {
    const dirs: number[][] = [];
    if (type === 'R' || type === 'Q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    if (type === 'B' || type === 'Q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        if (grid[nr][nc]) {
          if (isCapturableTarget(nr, nc)) results.push({ r: nr, c: nc });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  return results;
}

export function applySoloCapture(
  pieces: SoloPieceState[],
  from: Square,
  to: Square
): SoloPieceState[] | null {
  const legal = getSoloLegalCaptures(pieces, from.r, from.c);
  if (!legal.some((sq) => sq.r === to.r && sq.c === to.c)) return null;
  const next: SoloPieceState[] = [];
  for (const p of pieces) {
    if (p.r === to.r && p.c === to.c) continue;
    if (p.r === from.r && p.c === from.c) {
      next.push({ code: p.code, r: to.r, c: to.c, movesLeft: p.movesLeft - 1 });
    } else {
      next.push({ ...p });
    }
  }
  return next;
}

export function soloMoveToUCI(from: Square, to: Square): string {
  return FILES[from.c] + RANKS[from.r] + FILES[to.c] + RANKS[to.r];
}
