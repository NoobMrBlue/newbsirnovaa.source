import { ChessRules } from './chess-rules';
import type { CandidateLine, Color, EvalScore, GameVariant, Move } from './types';

export type { CandidateLine };

export interface SearchResult {
  bestMove: string;
  evalScore: EvalScore;
  candidates: CandidateLine[];
}

interface SearchOptions {
  depth?: number;
  movetime?: number;
  multipv?: number;
  limitStrength?: boolean;
  elo?: number;
  chess960?: boolean;
  preempt?: boolean;
  onUpdate?: (score: EvalScore, candidates: CandidateLine[]) => void;
}

/**
 * Low-level synchronized UCI Web Worker wrapper around Stockfish 19 WASM.
 */
class UciWorker {
  private worker: Worker | null = null;
  private initPromise: Promise<void> | null = null;
  private supportsWdl = false;
  private supportsElo = false;
  private supports960 = false;
  private liveGen = 0;
  private cancelGen = 0;
  private queue: Promise<void> = Promise.resolve();
  private activeHandler: ((line: string) => void) | null = null;
  private activeStopCb: (() => void) | null = null;

  init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = new Promise<void>((resolve, reject) => {
      try {
        const w = new Worker('/chess/engine/stockfish-19-lite-single.js');
        this.worker = w;

        const initListener = (ev: MessageEvent) => {
          const line = typeof ev.data === 'string' ? ev.data : '';
          if (!line) return;
          if (line.includes('option name UCI_ShowWDL')) this.supportsWdl = true;
          if (line.includes('option name UCI_Elo')) this.supportsElo = true;
          if (line.includes('option name UCI_Chess960')) this.supports960 = true;

          if (line === 'uciok') {
            w.postMessage('setoption name Hash value 16');
            if (this.supportsWdl) {
              w.postMessage('setoption name UCI_ShowWDL value true');
            }
            w.postMessage('isready');
          } else if (line === 'readyok') {
            w.onmessage = (msg: MessageEvent) => {
              const text = typeof msg.data === 'string' ? msg.data : '';
              if (text && this.activeHandler) this.activeHandler(text);
            };
            resolve();
          }
        };

        w.onmessage = initListener;
        w.onerror = (err) => {
          reject(new Error(err.message || 'Failed to load Stockfish WASM worker'));
        };
        w.postMessage('uci');
      } catch (err) {
        reject(err);
      }
    });
    return this.initPromise;
  }

  private waitReady(w: Worker): Promise<void> {
    return new Promise((resolve) => {
      const prev = this.activeHandler;
      this.activeHandler = (line: string) => {
        if (line === 'readyok') {
          this.activeHandler = prev;
          resolve();
        }
      };
      w.postMessage('stop');
      w.postMessage('isready');
    });
  }

  cancel(): void {
    this.liveGen++;
    this.cancelGen++;
    if (this.activeStopCb) {
      this.activeStopCb();
    }
    if (this.worker) {
      this.worker.postMessage('stop');
    }
  }

  search(fen: string, opts: SearchOptions): Promise<SearchResult | null> {
    const preempt = opts.preempt !== false;
    const myCancelGen = this.cancelGen;
    const myLiveGen = preempt ? ++this.liveGen : null;
    if (preempt && this.activeStopCb) {
      this.activeStopCb();
      this.worker?.postMessage('stop');
    }

    const run = async (): Promise<SearchResult | null> => {
      await this.init();
      if (!this.worker) return null;
      if (myCancelGen !== this.cancelGen) return null;
      if (myLiveGen !== null && myLiveGen !== this.liveGen) return null;
      const w = this.worker;

      await this.waitReady(w);
      if (myCancelGen !== this.cancelGen) return null;
      if (myLiveGen !== null && myLiveGen !== this.liveGen) return null;

      const sideToMove: Color = fen.trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
      const multipv = Math.max(1, Math.min(5, opts.multipv ?? 1));

      if (this.supports960) {
        w.postMessage(`setoption name UCI_Chess960 value ${opts.chess960 ? 'true' : 'false'}`);
      }

      if (this.supportsElo) {
        if (opts.limitStrength && opts.elo !== undefined) {
          const clampedElo = Math.max(1320, Math.min(3190, Math.round(opts.elo)));
          w.postMessage('setoption name UCI_LimitStrength value true');
          w.postMessage(`setoption name UCI_Elo value ${clampedElo}`);
        } else {
          w.postMessage('setoption name UCI_LimitStrength value false');
        }
      }
      w.postMessage(`setoption name MultiPV value ${multipv}`);
      w.postMessage(`position fen ${fen}`);

      const pvMap = new Map<number, CandidateLine>();

      const buildScore = (): EvalScore => {
        const primary = pvMap.get(1);
        const secondary = pvMap.get(2);
        return {
          cp: primary?.cp ?? 0,
          mate: primary?.mate ?? null,
          depth: primary?.depth ?? 0,
          wdl: primary?.wdl,
          bestMove: primary?.pv[0],
          pv: primary?.pv,
          secondBestMove: secondary?.pv[0],
          secondCp: secondary?.cp ?? null,
          secondMate: secondary?.mate ?? null,
          secondWdl: secondary?.wdl,
        };
      };

      const sortedCandidates = (): CandidateLine[] =>
        Array.from(pvMap.values()).sort((a, b) => a.multipv - b.multipv);

      return new Promise<SearchResult | null>((resolve) => {
        let lastEmittedDepth = 0;
        let aborted = false;

        this.activeStopCb = () => {
          aborted = true;
        };

        this.activeHandler = (line: string) => {
          if (line.startsWith('info ') && line.includes(' pv ') && !aborted) {
            const parsed = parseInfoLine(line, sideToMove);
            if (parsed) {
              pvMap.set(parsed.multipv, parsed);
              if (parsed.multipv === 1 && parsed.depth >= 8 && parsed.depth > lastEmittedDepth) {
                lastEmittedDepth = parsed.depth;
                if (opts.onUpdate) opts.onUpdate(buildScore(), sortedCandidates());
              } else if (parsed.depth >= 8 && opts.onUpdate && multipv > 1) {
                opts.onUpdate(buildScore(), sortedCandidates());
              }
            }
          } else if (line.startsWith('bestmove ')) {
            this.activeHandler = null;
            this.activeStopCb = null;
            if (aborted || myCancelGen !== this.cancelGen || (myLiveGen !== null && myLiveGen !== this.liveGen)) {
              resolve(null);
              return;
            }
            const tokens = line.split(/\s+/);
            const bestMove = tokens[1] && tokens[1] !== '(none)' ? tokens[1] : '';
            const candidates = sortedCandidates();
            const evalScore = buildScore();
            if (!evalScore.bestMove && bestMove) evalScore.bestMove = bestMove;
            resolve({ bestMove, evalScore, candidates });
          }
        };

        const goParts = ['go'];
        if (opts.depth) goParts.push('depth', String(opts.depth));
        if (opts.movetime) goParts.push('movetime', String(opts.movetime));
        if (!opts.depth && !opts.movetime) goParts.push('depth', '13');
        w.postMessage(goParts.join(' '));
      });
    };

    const task = this.queue.then(run, run);
    this.queue = task.then(
      () => undefined,
      () => undefined
    );
    return task;
  }

  terminate(): void {
    this.cancel();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.initPromise = null;
  }
}

function parseInfoLine(line: string, sideToMove: Color): CandidateLine | null {
  if (line.includes('upperbound') || line.includes('lowerbound')) return null;

  const depthMatch = line.match(/\bdepth\s+(\d+)/);
  const depth = depthMatch ? parseInt(depthMatch[1], 10) : 0;
  if (depth === 0) return null;

  const mpvMatch = line.match(/\bmultipv\s+(\d+)/);
  const multipv = mpvMatch ? parseInt(mpvMatch[1], 10) : 1;

  let cp: number | null = null;
  let mate: number | null = null;

  const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
  const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);

  if (mateMatch) {
    const rawMate = parseInt(mateMatch[1], 10);
    mate = sideToMove === 'b' ? -rawMate : rawMate;
  } else if (cpMatch) {
    const rawCp = parseInt(cpMatch[1], 10);
    cp = sideToMove === 'b' ? -rawCp : rawCp;
  } else {
    return null;
  }

  let wdl: [number, number, number] | undefined;
  const wdlMatch = line.match(/\bwdl\s+(\d+)\s+(\d+)\s+(\d+)/);
  if (wdlMatch) {
    const w = parseInt(wdlMatch[1], 10);
    const d = parseInt(wdlMatch[2], 10);
    const l = parseInt(wdlMatch[3], 10);
    wdl = sideToMove === 'b' ? [l, d, w] : [w, d, l];
  }

  const pvIdx = line.indexOf(' pv ');
  if (pvIdx < 0) return null;
  const pv = line.slice(pvIdx + 4).trim().split(/\s+/);

  return { multipv, depth, cp, mate, wdl, pv };
}

/**
 * Dedicated full-strength Stockfish worker for live evaluation, MultiPV analysis, threats, hints, and Game Review.
 */
class EvalEngineController {
  private worker = new UciWorker();
  private cache = new Map<string, EvalScore>();
  private inflight = new Map<string, Promise<EvalScore | null>>();

  async warmUp(): Promise<void> {
    await this.worker.init();
  }

  getCached(fen: string): EvalScore | null {
    return this.cache.get(fen) || null;
  }

  setCached(fen: string, score: EvalScore): void {
    this.cache.set(fen, score);
  }

  cancel(): void {
    this.inflight.clear();
    this.worker.cancel();
  }

  async analyzePosition(
    fen: string,
    opts?: {
      depth?: number;
      movetime?: number;
      force?: boolean;
      preempt?: boolean;
      chess960?: boolean;
      onUpdate?: (score: EvalScore) => void;
    }
  ): Promise<EvalScore | null> {
    const targetDepth = opts?.depth ?? 13;
    const cacheKey = opts?.chess960 ? `960:${fen}` : fen;
    const cached = this.cache.get(cacheKey);
    if (!opts?.force && cached && cached.depth >= targetDepth) {
      opts?.onUpdate?.(cached);
      return cached;
    }

    if (!opts?.force && this.inflight.has(cacheKey)) {
      const existing = await this.inflight.get(cacheKey)!;
      if (existing) {
        opts?.onUpdate?.(existing);
        return existing;
      }
    }

    const p = this.worker
      .search(fen, {
        depth: targetDepth,
        movetime: opts?.movetime ?? 380,
        multipv: 2,
        limitStrength: false,
        chess960: opts?.chess960,
        preempt: opts?.preempt,
        onUpdate: (score) => opts?.onUpdate?.(score),
      })
      .then((res) => {
        if (res) {
          this.cache.set(cacheKey, res.evalScore);
          return res.evalScore;
        }
        return null;
      })
      .finally(() => {
        if (this.inflight.get(cacheKey) === p) {
          this.inflight.delete(cacheKey);
        }
      });

    this.inflight.set(cacheKey, p);
    return p;
  }

  async analyzeMultiPV(
    fen: string,
    opts: {
      multipv: number;
      depth?: number;
      movetime?: number;
      chess960?: boolean;
      onLines?: (lines: CandidateLine[], score: EvalScore) => void;
    }
  ): Promise<{ evalScore: EvalScore; candidates: CandidateLine[] } | null> {
    const res = await this.worker.search(fen, {
      depth: opts.depth ?? 16,
      movetime: opts.movetime ?? 950,
      multipv: Math.max(1, Math.min(3, opts.multipv)),
      limitStrength: false,
      chess960: opts.chess960,
      preempt: true,
      onUpdate: (score, candidates) => opts.onLines?.(candidates, score),
    });
    if (!res) return null;
    const cacheKey = opts.chess960 ? `960:${fen}` : fen;
    this.cache.set(cacheKey, res.evalScore);
    return { evalScore: res.evalScore, candidates: res.candidates };
  }

  /**
   * Find the opponent's strongest immediate threat via a safe null-move swap.
   */
  async analyzeThreat(fen: string, chess960 = false): Promise<string | null> {
    const rules = new ChessRules(fen, chess960 ? 'chess960' : 'standard');
    if (rules.inCheck(rules.turn)) return null;

    const parts = fen.trim().split(/\s+/);
    if (parts.length < 4) return null;
    const swappedTurn: Color = parts[1] === 'w' ? 'b' : 'w';
    const nullFen = `${parts[0]} ${swappedTurn} ${parts[2]} - ${parts[4] || '0'} ${parts[5] || '1'}`;

    const checkValid = new ChessRules();
    if (!checkValid.loadFEN(nullFen, chess960 ? 'chess960' : 'standard')) return null;

    const res = await this.worker.search(nullFen, {
      depth: 10,
      movetime: 200,
      multipv: 1,
      limitStrength: false,
      chess960,
      preempt: false,
    });
    return res?.bestMove || null;
  }

  async getHint(fen: string, chess960 = false): Promise<string | null> {
    const cacheKey = chess960 ? `960:${fen}` : fen;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.depth >= 12 && cached.bestMove) {
      return cached.bestMove;
    }
    const res = await this.worker.search(fen, {
      depth: 13,
      movetime: 450,
      multipv: 1,
      limitStrength: false,
      chess960,
      preempt: false,
    });
    if (res) {
      if (!cached || res.evalScore.depth >= cached.depth) {
        this.cache.set(cacheKey, res.evalScore);
      }
      return res.bestMove || null;
    }
    return null;
  }
}

export function getEloTierLabel(elo: number): string {
  if (elo < 600) return 'New to Chess';
  if (elo < 1000) return 'Beginner';
  if (elo < 1400) return 'Intermediate';
  if (elo < 1800) return 'Advanced';
  if (elo < 2200) return 'Master';
  if (elo < 2700) return 'Grandmaster';
  return 'Maximum Engine';
}

/**
 * Dedicated Stockfish opponent worker with 250-3200 Elo calibration and realistic human-like pacing.
 */
class BotEngineController {
  private worker = new UciWorker();

  async warmUp(): Promise<void> {
    await this.worker.init();
  }

  cancel(): void {
    this.worker.cancel();
  }

  private computeTargetThinkMs(ctx: {
    plyCount: number;
    legalMoveCount: number;
    isInCheck: boolean;
    lastWasCapture: boolean;
    timeControlSec: number;
    botRemainingMs: number;
    elo: number;
  }): number {
    if (ctx.legalMoveCount <= 2) {
      return 620 + Math.random() * 380;
    }

    let minMs = 950;
    let maxMs = 1850;

    if (ctx.plyCount <= 6) {
      minMs = 780;
      maxMs = 1420;
    } else if (ctx.isInCheck || ctx.lastWasCapture || ctx.legalMoveCount >= 30) {
      minMs = 1280;
      maxMs = 2350;
    }

    const eloScale = 0.85 + ((ctx.elo - 250) / 2950) * 0.35;
    let target = (minMs + Math.random() * (maxMs - minMs)) * eloScale;

    if (ctx.timeControlSec > 0) {
      if (ctx.timeControlSec <= 60 || ctx.botRemainingMs < 20000) {
        target = Math.min(target, 420 + Math.random() * 440);
      } else if (ctx.botRemainingMs < 45000) {
        target = Math.min(target, 680 + Math.random() * 520);
      }
    }

    return Math.max(420, Math.round(target));
  }

  private pickLowEloCandidate(
    candidates: CandidateLine[],
    elo: number,
    botColor: Color,
    legalMoves: Move[]
  ): string | null {
    if (!candidates.length) return null;

    const toBotCp = (c: CandidateLine): number => {
      if (c.mate !== null) {
        const m = botColor === 'w' ? c.mate : -c.mate;
        return m > 0 ? 15000 - Math.abs(m) * 100 : -15000 + Math.abs(m) * 100;
      }
      const raw = c.cp ?? 0;
      return botColor === 'w' ? raw : -raw;
    };

    const scored = candidates
      .filter((c) => c.pv.length > 0)
      .map((c) => ({
        move: c.pv[0],
        cp: toBotCp(c),
        mate: c.mate !== null ? (botColor === 'w' ? c.mate : -c.mate) : null,
      }));

    if (!scored.length) return null;
    scored.sort((a, b) => b.cp - a.cp);

    if (elo >= 650 && scored[0].mate === 1) {
      return scored[0].move;
    }

    let pool = scored;
    if (elo >= 950) {
      const nonMate = scored.filter((s) => s.mate === null || s.mate > 0 || s.mate < -1);
      if (nonMate.length > 0) pool = nonMate;
    }

    const bestCp = pool[0].cp;
    const tNorm = Math.max(0, Math.min(1, (elo - 250) / 1069));
    const temperature = 340 * Math.pow(36 / 340, tNorm);

    if (elo < 500 && legalMoves.length > 2 && Math.random() < ((500 - elo) / 250) * 0.22) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      return pick.move;
    }

    const weights = pool.map((c) => {
      const loss = Math.max(0, bestCp - c.cp);
      return Math.exp(-loss / temperature);
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i].move;
    }
    return pool[0].move;
  }

  async chooseMove(
    fen: string,
    opts: {
      elo: number;
      botColor: Color;
      legalMoves: Move[];
      plyCount: number;
      isInCheck: boolean;
      lastWasCapture: boolean;
      timeControlSec: number;
      botRemainingMs: number;
      variant?: GameVariant;
      checksGiven?: { w: number; b: number };
    }
  ): Promise<string | null> {
    const startTime = performance.now();
    const targetThinkMs = this.computeTargetThinkMs({
      plyCount: opts.plyCount,
      legalMoveCount: opts.legalMoves.length,
      isInCheck: opts.isInCheck,
      lastWasCapture: opts.lastWasCapture,
      timeControlSec: opts.timeControlSec,
      botRemainingMs: opts.botRemainingMs,
      elo: opts.elo,
    });

    const variant = opts.variant || 'standard';
    const is960 = variant === 'chess960';
    let chosenMove: string | null = null;

    // Variant-aware immediate tactical wins for King of the Hill & Three-Check
    if (variant === 'koth') {
      const hillWin = opts.legalMoves.find(
        (m) =>
          m.piece[1] === 'K' &&
          (m.to.r === 3 || m.to.r === 4) &&
          (m.to.c === 3 || m.to.c === 4)
      );
      if (hillWin) {
        const rules = new ChessRules(fen, 'koth');
        chosenMove = rules.moveToUCI(hillWin, false);
      }
    } else if (variant === 'threecheck' && opts.checksGiven && opts.checksGiven[opts.botColor] >= 2) {
      const rules = new ChessRules(fen, 'threecheck');
      const opp: Color = opts.botColor === 'w' ? 'b' : 'w';
      for (const m of opts.legalMoves) {
        const clone = rules.clone();
        const clonedMove = clone.uciToMove(rules.moveToUCI(m, false));
        if (clonedMove) {
          clone.makeMove(clonedMove);
          if (clone.inCheck(opp)) {
            chosenMove = rules.moveToUCI(m, false);
            break;
          }
        }
      }
    }

    if (!chosenMove) {
      if (opts.elo < 1320) {
        const multipv =
          opts.elo <= 450 ? 10 : opts.elo <= 700 ? 8 : opts.elo <= 950 ? 6 : opts.elo <= 1150 ? 5 : 4;
        const depth = opts.elo <= 500 ? 2 : opts.elo <= 800 ? 3 : opts.elo <= 1050 ? 4 : 5;

        const res = await this.worker.search(fen, {
          depth,
          movetime: 450,
          multipv,
          limitStrength: false,
          chess960: is960,
        });

        if (res) {
          chosenMove =
            this.pickLowEloCandidate(res.candidates, opts.elo, opts.botColor, opts.legalMoves) ||
            res.bestMove;
        }
      } else if (opts.elo < 3195) {
        const tNorm = (opts.elo - 1320) / (3190 - 1320);
        const depth = Math.round(10 + tNorm * 6);
        const movetime = Math.round(350 + tNorm * 550);
        const res = await this.worker.search(fen, {
          depth,
          movetime,
          multipv: 1,
          limitStrength: true,
          elo: opts.elo,
          chess960: is960,
        });
        chosenMove = res?.bestMove || null;
      } else {
        const res = await this.worker.search(fen, {
          depth: 18,
          movetime: 1050,
          multipv: 1,
          limitStrength: false,
          chess960: is960,
        });
        chosenMove = res?.bestMove || null;
      }
    }

    const elapsed = performance.now() - startTime;
    const remainingDelay = Math.max(0, targetThinkMs - elapsed);
    if (remainingDelay > 0) {
      await new Promise((r) => setTimeout(r, remainingDelay));
    }

    return chosenMove;
  }
}

export const evalEngine = new EvalEngineController();
export const botEngine = new BotEngineController();
