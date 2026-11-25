import type {
  CastlingRights,
  Color,
  GameOutcome,
  HistoryEntry,
  MaterialInfo,
  Move,
  PieceCode,
  PieceType,
  PromoPieceType,
  Square,
} from './types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FILES = 'abcdefgh';
const RANKS = '87654321';
const PIECE_VALUES: Record<PieceType, number> = {
  P: 1,
  N: 3,
  B: 3,
  R: 5,
  Q: 9,
  K: 0,
};

interface GameSnapshot {
  board: (PieceCode | null)[][];
  turn: Color;
  castling: CastlingRights;
  enPassant: Square | null;
  halfmoveClock: number;
  fullmoveNumber: number;
  positionKey: string;
}

/**
 * Complete FIDE-compliant chess rules engine with FEN, SAN, UCI, PGN,
 * repetition tracking, 50-move rule, insufficient material, and undo support.
 */
export class ChessRules {
  board: (PieceCode | null)[][] = [];
  turn: Color = 'w';
  castling: CastlingRights = { wK: true, wQ: true, bK: true, bQ: true };
  enPassant: Square | null = null;
  halfmoveClock = 0;
  fullmoveNumber = 1;
  initialFEN = START_FEN;
  history: HistoryEntry[] = [];
  private snapshots: GameSnapshot[] = [];
  private positionCounts = new Map<string, number>();

  constructor(fen: string = START_FEN) {
    if (!this.loadFEN(fen)) {
      this.reset();
    }
  }

  static parseSquare(alg: string): Square | null {
    if (!alg || alg.length !== 2) return null;
    const c = FILES.indexOf(alg[0]);
    const r = RANKS.indexOf(alg[1]);
    if (c < 0 || r < 0) return null;
    return { r, c };
  }

  static squareToAlg(sq: Square): string {
    return FILES[sq.c] + RANKS[sq.r];
  }

  reset(): void {
    this.loadFEN(START_FEN);
  }

  clone(): ChessRules {
    const copy = new ChessRules(this.initialFEN);
    for (const entry of this.history) {
      const m = copy.uciToMove(entry.uci);
      if (m) copy.makeMove(m);
    }
    return copy;
  }

  private captureSnapshot(): GameSnapshot {
    return {
      board: this.board.map((row) => [...row]),
      turn: this.turn,
      castling: { ...this.castling },
      enPassant: this.enPassant ? { ...this.enPassant } : null,
      halfmoveClock: this.halfmoveClock,
      fullmoveNumber: this.fullmoveNumber,
      positionKey: this.positionKey(),
    };
  }

  private restoreSnapshot(snap: GameSnapshot): void {
    this.board = snap.board.map((row) => [...row]);
    this.turn = snap.turn;
    this.castling = { ...snap.castling };
    this.enPassant = snap.enPassant ? { ...snap.enPassant } : null;
    this.halfmoveClock = snap.halfmoveClock;
    this.fullmoveNumber = snap.fullmoveNumber;
  }

  loadFEN(fen: string): boolean {
    const trimmed = fen.trim();
    const parts = trimmed.split(/\s+/);
    if (parts.length < 4) return false;

    const rows = parts[0].split('/');
    if (rows.length !== 8) return false;

    const nextBoard: (PieceCode | null)[][] = [];
    const validPieces: Record<string, PieceType> = {
      p: 'P',
      n: 'N',
      b: 'B',
      r: 'R',
      q: 'Q',
      k: 'K',
    };

    for (const rowStr of rows) {
      const rowArr: (PieceCode | null)[] = [];
      for (const ch of rowStr) {
        if (/[1-8]/.test(ch)) {
          const empty = Number(ch);
          for (let i = 0; i < empty; i++) rowArr.push(null);
        } else {
          const type = validPieces[ch.toLowerCase()];
          if (!type) return false;
          const color: Color = ch === ch.toUpperCase() ? 'w' : 'b';
          rowArr.push(`${color}${type}` as PieceCode);
        }
      }
      if (rowArr.length !== 8) return false;
      nextBoard.push(rowArr);
    }

    const turn: Color = parts[1] === 'b' ? 'b' : parts[1] === 'w' ? 'w' : 'w';
    if (parts[1] !== 'w' && parts[1] !== 'b') return false;

    const castleStr = parts[2];
    const castling: CastlingRights = {
      wK: castleStr.includes('K'),
      wQ: castleStr.includes('Q'),
      bK: castleStr.includes('k'),
      bQ: castleStr.includes('q'),
    };

    let ep: Square | null = null;
    if (parts[3] !== '-') {
      ep = ChessRules.parseSquare(parts[3]);
      if (!ep) return false;
    }

    const halfmove = parts[4] !== undefined ? Math.max(0, parseInt(parts[4], 10) || 0) : 0;
    const fullmove = parts[5] !== undefined ? Math.max(1, parseInt(parts[5], 10) || 1) : 1;

    this.board = nextBoard;
    this.turn = turn;
    this.castling = castling;
    this.enPassant = ep;
    this.halfmoveClock = halfmove;
    this.fullmoveNumber = fullmove;
    this.history = [];
    this.snapshots = [];
    this.positionCounts.clear();

    // Ensure both kings exist
    if (!this.findKing('w') || !this.findKing('b')) return false;

    this.initialFEN = this.toFEN();
    this.positionCounts.set(this.positionKey(), 1);
    return true;
  }

  private boardToPlacement(): string {
    const rows: string[] = [];
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      let rowStr = '';
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p) {
          empty++;
        } else {
          if (empty > 0) {
            rowStr += String(empty);
            empty = 0;
          }
          rowStr += p[0] === 'w' ? p[1].toUpperCase() : p[1].toLowerCase();
        }
      }
      if (empty > 0) rowStr += String(empty);
      rows.push(rowStr);
    }
    return rows.join('/');
  }

  private castlingString(): string {
    let s = '';
    if (this.castling.wK) s += 'K';
    if (this.castling.wQ) s += 'Q';
    if (this.castling.bK) s += 'k';
    if (this.castling.bQ) s += 'q';
    return s || '-';
  }

  positionKey(): string {
    const ep = this.enPassant ? ChessRules.squareToAlg(this.enPassant) : '-';
    return `${this.boardToPlacement()} ${this.turn} ${this.castlingString()} ${ep}`;
  }

  toFEN(): string {
    return `${this.positionKey()} ${this.halfmoveClock} ${this.fullmoveNumber}`;
  }

  onBoard(r: number, c: number): boolean {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  findKing(color: Color): Square | null {
    const target = `${color}K`;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (this.board[r][c] === target) return { r, c };
      }
    }
    return null;
  }

  isAttacked(r: number, c: number, byColor: Color): boolean {
    const pawnRow = r + (byColor === 'w' ? 1 : -1);
    for (const dc of [-1, 1]) {
      const pc = c + dc;
      if (this.onBoard(pawnRow, pc) && this.board[pawnRow][pc] === `${byColor}P`) {
        return true;
      }
    }

    const knights = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];
    for (const [dr, dc] of knights) {
      const nr = r + dr;
      const nc = c + dc;
      if (this.onBoard(nr, nc) && this.board[nr][nc] === `${byColor}N`) {
        return true;
      }
    }

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = r + dr;
        const kc = c + dc;
        if (this.onBoard(kr, kc) && this.board[kr][kc] === `${byColor}K`) {
          return true;
        }
      }
    }

    const ortho = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of ortho) {
      let nr = r + dr;
      let nc = c + dc;
      while (this.onBoard(nr, nc)) {
        const p = this.board[nr][nc];
        if (p) {
          if (p === `${byColor}R` || p === `${byColor}Q`) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    const diag = [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    for (const [dr, dc] of diag) {
      let nr = r + dr;
      let nc = c + dc;
      while (this.onBoard(nr, nc)) {
        const p = this.board[nr][nc];
        if (p) {
          if (p === `${byColor}B` || p === `${byColor}Q`) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    return false;
  }

  inCheck(color: Color): boolean {
    const king = this.findKing(color);
    if (!king) return false;
    return this.isAttacked(king.r, king.c, color === 'w' ? 'b' : 'w');
  }

  private pseudoMoves(color: Color): Move[] {
    const moves: Move[] = [];
    const enemy: Color = color === 'w' ? 'b' : 'w';
    const promoPieces: PromoPieceType[] = ['Q', 'R', 'B', 'N'];

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.board[r][c];
        if (!piece || piece[0] !== color) continue;
        const type = piece[1] as PieceType;

        if (type === 'P') {
          const dir = color === 'w' ? -1 : 1;
          const startR = color === 'w' ? 6 : 1;
          const promoR = color === 'w' ? 0 : 7;
          const r1 = r + dir;

          if (this.onBoard(r1, c) && !this.board[r1][c]) {
            if (r1 === promoR) {
              for (const promo of promoPieces) {
                moves.push({ from: { r, c }, to: { r: r1, c }, piece, promotion: promo });
              }
            } else {
              moves.push({ from: { r, c }, to: { r: r1, c }, piece });
              const r2 = r + dir * 2;
              if (r === startR && !this.board[r2][c]) {
                moves.push({ from: { r, c }, to: { r: r2, c }, piece, doublePawn: true });
              }
            }
          }

          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (!this.onBoard(r1, nc)) continue;
            const target = this.board[r1][nc];
            if (target && target[0] === enemy) {
              if (r1 === promoR) {
                for (const promo of promoPieces) {
                  moves.push({
                    from: { r, c },
                    to: { r: r1, c: nc },
                    piece,
                    captured: target,
                    promotion: promo,
                  });
                }
              } else {
                moves.push({
                  from: { r, c },
                  to: { r: r1, c: nc },
                  piece,
                  captured: target,
                });
              }
            } else if (this.enPassant && this.enPassant.r === r1 && this.enPassant.c === nc) {
              moves.push({
                from: { r, c },
                to: { r: r1, c: nc },
                piece,
                captured: `${enemy}P` as PieceCode,
                enPassant: true,
              });
            }
          }
        } else if (type === 'N') {
          const deltas = [
            [-2, -1],
            [-2, 1],
            [-1, -2],
            [-1, 2],
            [1, -2],
            [1, 2],
            [2, -1],
            [2, 1],
          ];
          for (const [dr, dc] of deltas) {
            const nr = r + dr;
            const nc = c + dc;
            if (!this.onBoard(nr, nc)) continue;
            const t = this.board[nr][nc];
            if (!t || t[0] === enemy) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, piece, captured: t || null });
            }
          }
        } else if (type === 'B' || type === 'R' || type === 'Q') {
          const dirs: number[][] = [];
          if (type === 'R' || type === 'Q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
          if (type === 'B' || type === 'Q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
          for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (this.onBoard(nr, nc)) {
              const t = this.board[nr][nc];
              if (!t) {
                moves.push({ from: { r, c }, to: { r: nr, c: nc }, piece });
              } else {
                if (t[0] === enemy) {
                  moves.push({ from: { r, c }, to: { r: nr, c: nc }, piece, captured: t });
                }
                break;
              }
              nr += dr;
              nc += dc;
            }
          }
        } else if (type === 'K') {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (!this.onBoard(nr, nc)) continue;
              const t = this.board[nr][nc];
              if (!t || t[0] === enemy) {
                moves.push({ from: { r, c }, to: { r: nr, c: nc }, piece, captured: t || null });
              }
            }
          }

          const homeR = color === 'w' ? 7 : 0;
          if (r === homeR && c === 4 && !this.inCheck(color)) {
            if (
              this.castling[`${color}K` as keyof CastlingRights] &&
              !this.board[homeR][5] &&
              !this.board[homeR][6] &&
              this.board[homeR][7] === `${color}R` &&
              !this.isAttacked(homeR, 5, enemy) &&
              !this.isAttacked(homeR, 6, enemy)
            ) {
              moves.push({ from: { r, c }, to: { r: homeR, c: 6 }, piece, castle: 'K' });
            }
            if (
              this.castling[`${color}Q` as keyof CastlingRights] &&
              !this.board[homeR][3] &&
              !this.board[homeR][2] &&
              !this.board[homeR][1] &&
              this.board[homeR][0] === `${color}R` &&
              !this.isAttacked(homeR, 3, enemy) &&
              !this.isAttacked(homeR, 2, enemy)
            ) {
              moves.push({ from: { r, c }, to: { r: homeR, c: 2 }, piece, castle: 'Q' });
            }
          }
        }
      }
    }

    return moves;
  }

  legalMoves(color: Color = this.turn): Move[] {
    const res: Move[] = [];
    const saved = this.captureSnapshot();
    for (const m of this.pseudoMoves(color)) {
      this.applyRaw(m);
      if (!this.inCheck(color)) res.push(m);
      this.restoreSnapshot(saved);
    }
    return res;
  }

  legalMovesFrom(r: number, c: number): Move[] {
    const piece = this.board[r]?.[c];
    if (!piece || piece[0] !== this.turn) return [];
    return this.legalMoves(this.turn).filter((m) => m.from.r === r && m.from.c === c);
  }

  private applyRaw(m: Move): void {
    const { from, to, piece, promotion, enPassant, castle, doublePawn, captured } = m;
    const color = piece[0] as Color;
    const type = piece[1] as PieceType;

    this.board[from.r][from.c] = null;

    if (enPassant) {
      const capR = color === 'w' ? to.r + 1 : to.r - 1;
      this.board[capR][to.c] = null;
    }

    if (castle) {
      const row = from.r;
      if (castle === 'K') {
        this.board[row][5] = `${color}R` as PieceCode;
        this.board[row][7] = null;
      } else {
        this.board[row][3] = `${color}R` as PieceCode;
        this.board[row][0] = null;
      }
    }

    this.board[to.r][to.c] = promotion ? (`${color}${promotion}` as PieceCode) : piece;

    if (type === 'K') {
      this.castling[`${color}K` as keyof CastlingRights] = false;
      this.castling[`${color}Q` as keyof CastlingRights] = false;
    }
    if (piece === 'wR' && from.r === 7 && from.c === 0) this.castling.wQ = false;
    if (piece === 'wR' && from.r === 7 && from.c === 7) this.castling.wK = false;
    if (piece === 'bR' && from.r === 0 && from.c === 0) this.castling.bQ = false;
    if (piece === 'bR' && from.r === 0 && from.c === 7) this.castling.bK = false;

    if (to.r === 7 && to.c === 0) this.castling.wQ = false;
    if (to.r === 7 && to.c === 7) this.castling.wK = false;
    if (to.r === 0 && to.c === 0) this.castling.bQ = false;
    if (to.r === 0 && to.c === 7) this.castling.bK = false;

    this.enPassant = doublePawn ? { r: (from.r + to.r) / 2, c: from.c } : null;
    this.halfmoveClock = type === 'P' || Boolean(captured) ? 0 : this.halfmoveClock + 1;
    if (color === 'b') this.fullmoveNumber += 1;
    this.turn = color === 'w' ? 'b' : 'w';
  }

  moveToUCI(m: Move): string {
    return (
      ChessRules.squareToAlg(m.from) +
      ChessRules.squareToAlg(m.to) +
      (m.promotion ? m.promotion.toLowerCase() : '')
    );
  }

  uciToMove(uci: string): Move | null {
    const clean = uci.trim();
    if (clean.length < 4) return null;
    const from = ChessRules.parseSquare(clean.slice(0, 2));
    const to = ChessRules.parseSquare(clean.slice(2, 4));
    if (!from || !to) return null;
    const promo = clean.length >= 5 ? (clean[4].toUpperCase() as PromoPieceType) : undefined;
    const moves = this.legalMoves(this.turn);
    return (
      moves.find(
        (m) =>
          m.from.r === from.r &&
          m.from.c === from.c &&
          m.to.r === to.r &&
          m.to.c === to.c &&
          (promo ? m.promotion === promo : !m.promotion)
      ) || null
    );
  }

  toSAN(m: Move): string {
    if (m.castle === 'K') return 'O-O';
    if (m.castle === 'Q') return 'O-O-O';

    const type = m.piece[1] as PieceType;
    const dest = ChessRules.squareToAlg(m.to);

    if (type === 'P') {
      let s = m.captured ? `${FILES[m.from.c]}x` : '';
      s += dest;
      if (m.promotion) s += `=${m.promotion}`;
      return s;
    }

    const peers = this.legalMoves(m.piece[0] as Color).filter(
      (x) =>
        x.piece === m.piece &&
        x.to.r === m.to.r &&
        x.to.c === m.to.c &&
        (x.from.r !== m.from.r || x.from.c !== m.from.c)
    );

    let dis = '';
    if (peers.length > 0) {
      if (!peers.some((x) => x.from.c === m.from.c)) dis = FILES[m.from.c];
      else if (!peers.some((x) => x.from.r === m.from.r)) dis = RANKS[m.from.r];
      else dis = FILES[m.from.c] + RANKS[m.from.r];
    }

    return `${type}${dis}${m.captured ? 'x' : ''}${dest}`;
  }

  sanToMove(san: string): Move | null {
    const targetClean = san.trim().replace(/[+#?!]+$/, '');
    const moves = this.legalMoves(this.turn);
    for (const m of moves) {
      if (this.toSAN(m) === targetClean) return m;
    }
    return null;
  }

  makeMove(m: Move): HistoryEntry {
    const fenBefore = this.toFEN();
    const snap = this.captureSnapshot();
    let san = this.toSAN(m);
    const uci = this.moveToUCI(m);

    this.applyRaw(m);

    const oppMoves = this.legalMoves(this.turn);
    const inCheckNow = this.inCheck(this.turn);
    if (oppMoves.length === 0 && inCheckNow) san += '#';
    else if (inCheckNow) san += '+';

    const key = this.positionKey();
    this.positionCounts.set(key, (this.positionCounts.get(key) || 0) + 1);

    const entry: HistoryEntry = {
      move: m,
      san,
      uci,
      fenBefore,
      fenAfter: this.toFEN(),
      boardAfter: this.board.map((row) => [...row]),
    };

    this.snapshots.push(snap);
    this.history.push(entry);
    return entry;
  }

  undoMove(): HistoryEntry | null {
    const entry = this.history.pop();
    const snap = this.snapshots.pop();
    if (!entry || !snap) return null;

    const currentKey = this.positionKey();
    const cnt = this.positionCounts.get(currentKey) || 0;
    if (cnt <= 1) this.positionCounts.delete(currentKey);
    else this.positionCounts.set(currentKey, cnt - 1);

    this.restoreSnapshot(snap);
    return entry;
  }

  getOutcome(): GameOutcome {
    const moves = this.legalMoves(this.turn);
    if (moves.length === 0) {
      if (this.inCheck(this.turn)) {
        return {
          over: true,
          winner: this.turn === 'w' ? 'b' : 'w',
          reason: 'Checkmate',
        };
      }
      return { over: true, winner: 'draw', reason: 'Stalemate' };
    }

    if ((this.positionCounts.get(this.positionKey()) || 0) >= 3) {
      return { over: true, winner: 'draw', reason: 'Threefold Repetition' };
    }

    if (this.halfmoveClock >= 100) {
      return { over: true, winner: 'draw', reason: '50-Move Rule' };
    }

    // Insufficient material check
    const minors: { color: Color; type: PieceType; sqColor: number }[] = [];
    let hasMajorOrPawn = false;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p || p[1] === 'K') continue;
        if (p[1] === 'P' || p[1] === 'R' || p[1] === 'Q') {
          hasMajorOrPawn = true;
          break;
        }
        minors.push({ color: p[0] as Color, type: p[1] as PieceType, sqColor: (r + c) % 2 });
      }
      if (hasMajorOrPawn) break;
    }

    if (!hasMajorOrPawn) {
      if (minors.length <= 1) {
        return { over: true, winner: 'draw', reason: 'Insufficient Material' };
      }
      if (
        minors.length === 2 &&
        minors[0].type === 'B' &&
        minors[1].type === 'B' &&
        minors[0].color !== minors[1].color &&
        minors[0].sqColor === minors[1].sqColor
      ) {
        return { over: true, winner: 'draw', reason: 'Insufficient Material' };
      }
    }

    return { over: false };
  }

  getMaterialInfo(board: (PieceCode | null)[][] = this.board): MaterialInfo {
    const startCounts: Record<Exclude<PieceType, 'K'>, number> = { Q: 1, R: 2, B: 2, N: 2, P: 8 };
    const wRem: Record<Exclude<PieceType, 'K'>, number> = { Q: 0, R: 0, B: 0, N: 0, P: 0 };
    const bRem: Record<Exclude<PieceType, 'K'>, number> = { Q: 0, R: 0, B: 0, N: 0, P: 0 };

    let whiteScore = 0;
    let blackScore = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p || p[1] === 'K') continue;
        const type = p[1] as Exclude<PieceType, 'K'>;
        if (p[0] === 'w') {
          wRem[type]++;
          whiteScore += PIECE_VALUES[type];
        } else {
          bRem[type]++;
          blackScore += PIECE_VALUES[type];
        }
      }
    }

    const capturedByWhite: PieceCode[] = [];
    const capturedByBlack: PieceCode[] = [];
    const order: Exclude<PieceType, 'K'>[] = ['Q', 'R', 'B', 'N', 'P'];

    for (const t of order) {
      const lostB = Math.max(0, startCounts[t] - bRem[t]);
      for (let i = 0; i < lostB; i++) capturedByWhite.push(`b${t}` as PieceCode);
      const lostW = Math.max(0, startCounts[t] - wRem[t]);
      for (let i = 0; i < lostW; i++) capturedByBlack.push(`w${t}` as PieceCode);
    }

    return {
      capturedByWhite,
      capturedByBlack,
      whiteScore,
      blackScore,
      whiteAdvantage: Math.max(0, whiteScore - blackScore),
      blackAdvantage: Math.max(0, blackScore - whiteScore),
    };
  }

  toPGN(meta?: { white?: string; black?: string; result?: string; event?: string }): string {
    const headers: string[] = [
      `[Event "${meta?.event || 'Casual Game'}"]`,
      `[Site "Chess.nova"]`,
      `[Date "${new Date().toISOString().slice(0, 10).replace(/-/g, '.')}"]`,
      `[White "${meta?.white || 'White'}"]`,
      `[Black "${meta?.black || 'Black'}"]`,
      `[Result "${meta?.result || '*'}"]`,
    ];

    if (this.initialFEN !== START_FEN) {
      headers.push(`[SetUp "1"]`, `[FEN "${this.initialFEN}"]`);
    }

    const tokens: string[] = [];
    for (let i = 0; i < this.history.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const wSan = this.history[i].san;
      const bSan = this.history[i + 1]?.san;
      tokens.push(bSan ? `${moveNum}. ${wSan} ${bSan}` : `${moveNum}. ${wSan}`);
    }
    if (meta?.result) tokens.push(meta.result);

    return `${headers.join('\n')}\n\n${tokens.join(' ') || '*'}`;
  }
}
