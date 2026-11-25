import type { Color, EvalScore, Move } from './types';

interface CandidateLine {
  multipv: number;
  depth: number;
  cp: number | null;
  mate: number | null;
  wdl?: [number, number, number];
  pv: string[];
}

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
  onUpdate?: (score: EvalScore) => void;
}

/**
 * Low-level synchronized UCI Web Worker wrapper around Stockfish 19 WASM.
 */
class UciWorker {
  private worker: Worker | null = null;
  private initPromise: Promise<void> | null = null;
  private supportsWdl = false;
  private supportsElo = false;
  private currentSearchId = 0;
  private queue: Promise<void> = Promise.resolve();
  private activeHandler: ((line: string) => void) | null = null;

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
    this.currentSearchId++;
    if (this.worker) {
      this.worker.postMessage('stop');
    }
  }

  search(fen: string, opts: SearchOptions): Promise<SearchResult | null> {
    const myId = ++this.currentSearchId;

    const run = async (): Promise<SearchResult | null> => {
      await this.init();
      if (myId !== this.currentSearchId || !this.worker) return null;
      const w = this.worker;

      await this.waitReady(w);
      if (myId !== this.currentSearchId) return null;

      const sideToMove: Color = fen.trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
      const multipv = Math.max(1, opts.multipv ?? 1);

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

      return new Promise<SearchResult | null>((resolve) => {
        let lastEmittedDepth = 0;

        this.activeHandler = (line: string) => {
          if (myId !== this.currentSearchId) {
            // Drain until bestmove? No, stop will be issued by next waitReady.
            resolve(null);
            return;
          }

          if (line.startsWith('info ') && line.includes(' pv ')) {
            const parsed = parseInfoLine(line, sideToMove);
            if (parsed) {
              pvMap.set(parsed.multipv, parsed);
              if (parsed.multipv === 1 && parsed.depth >= 4 && parsed.depth > lastEmittedDepth) {
                lastEmittedDepth = parsed.depth;
                if (opts.onUpdate) opts.onUpdate(buildScore());
              }
            }
          } else if (line.startsWith('bestmove ')) {
            this.activeHandler = null;
            const tokens = line.split(/\s+/);
            const bestMove = tokens[1] && tokens[1] !== '(none)' ? tokens[1] : '';
            const candidates = Array.from(pvMap.values()).sort((a, b) => a.multipv - b.multipv);
            const evalScore = buildScore();
            if (!evalScore.bestMove && bestMove) evalScore.bestMove = bestMove;
            resolve({ bestMove, evalScore, candidates });
          }
        };

        const goParts = ['go'];
        if (opts.depth) goParts.push('depth', String(opts.depth));
        if (opts.movetime) goParts.push('movetime', String(opts.movetime));
        if (!opts.depth && !opts.movetime) goParts.push('depth', '14');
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
    this.currentSearchId++;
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
    // Flip W/L when side to move is Black so wdl[0] is always White win probability
    wdl = sideToMove === 'b' ? [l, d, w] : [w, d, l];
  }

  const pvIdx = line.indexOf(' pv ');
  if (pvIdx < 0) return null;
  const pv = line.slice(pvIdx + 4).trim().split(/\s+/);

  return { multipv, depth, cp, mate, wdl, pv };
}

/**
 * Dedicated full-strength Stockfish worker for live instant evaluation, hints, and Game Review.
 */
class EvalEngineController {
  private worker = new UciWorker();
  private cache = new Map<string, EvalScore>();

  async warmUp(): Promise<void> {
    await this.worker.init();
  }

  getCached(fen: string): EvalScore | null {
    return this.cache.get(fen) || null;
  }

  cancel(): void {
    this.worker.cancel();
  }

  async analyzePosition(
    fen: string,
    opts?: { depth?: number; movetime?: number; force?: boolean; onUpdate?: (score: EvalScore) => void }
  ): Promise<EvalScore | null> {
    const targetDepth = opts?.depth ?? 14;
    const cached = this.cache.get(fen);
    if (!opts?.force && cached && cached.depth >= targetDepth) {
      opts?.onUpdate?.(cached);
      return cached;
    }

    const res = await this.worker.search(fen, {
      depth: targetDepth,
      movetime: opts?.movetime ?? 700,
      multipv: 2,
      limitStrength: false,
      onUpdate: opts?.onUpdate,
    });

    if (res) {
      this.cache.set(fen, res.evalScore);
      return res.evalScore;
    }
    return null;
  }

  async getHint(fen: string): Promise<string | null> {
    const cached = this.cache.get(fen);
    if (cached && cached.depth >= 12 && cached.bestMove) {
      return cached.bestMove;
    }
    const res = await this.worker.search(fen, {
      depth: 13,
      movetime: 550,
      multipv: 1,
      limitStrength: false,
    });
    if (res) {
      if (!cached || res.evalScore.depth >= cached.depth) {
        this.cache.set(fen, res.evalScore);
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

    // Stronger bots take slightly longer in complex middlegames
    const eloScale = 0.85 + ((ctx.elo - 250) / 2950) * 0.35;
    let target = (minMs + Math.random() * (maxMs - minMs)) * eloScale;

    // Speed up realistically in bullet or low time trouble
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

    // Normalize candidate score to bot's own perspective (positive = good for bot)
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
      .map((c) => ({ move: c.pv[0], cp: toBotCp(c), mate: c.mate !== null ? (botColor === 'w' ? c.mate : -c.mate) : null }));

    if (!scored.length) return null;
    scored.sort((a, b) => b.cp - a.cp);

    // At 650+, always play obvious mate-in-1
    if (elo >= 650 && scored[0].mate === 1) {
      return scored[0].move;
    }

    // At 950+, avoid walking into mate-in-1 if a safe alternative exists
    let pool = scored;
    if (elo >= 950) {
      const nonMate = scored.filter((s) => s.mate === null || s.mate > 0 || s.mate < -1);
      if (nonMate.length > 0) pool = nonMate;
    }

    const bestCp = pool[0].cp;
    // Smooth temperature from 340cp at 250 Elo down to 36cp at 1319 Elo
    const tNorm = Math.max(0, Math.min(1, (elo - 250) / 1069));
    const temperature = 340 * Math.pow(36 / 340, tNorm);

    // Small chance of a pure random oversight below 500 Elo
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

    let chosenMove: string | null = null;

    if (opts.elo < 1320) {
      const multipv =
        opts.elo <= 450 ? 10 : opts.elo <= 700 ? 8 : opts.elo <= 950 ? 6 : opts.elo <= 1150 ? 5 : 4;
      const depth = opts.elo <= 500 ? 2 : opts.elo <= 800 ? 3 : opts.elo <= 1050 ? 4 : 5;

      const res = await this.worker.search(fen, {
        depth,
        movetime: 450,
        multipv,
        limitStrength: false,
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
      });
      chosenMove = res?.bestMove || null;
    } else {
      const res = await this.worker.search(fen, {
        depth: 18,
        movetime: 1050,
        multipv: 1,
        limitStrength: false,
      });
      chosenMove = res?.bestMove || null;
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
