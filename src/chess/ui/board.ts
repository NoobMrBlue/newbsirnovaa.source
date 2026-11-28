import { ChessRules } from '../chess-rules';
import { getBotById } from '../data/bots';
import { getSoloBoardGrid, getSoloLegalCaptures } from '../data/solo-chess';
import { evalToBarPercent, formatBarEvalLabel } from '../evaluator';
import { CLASSIFICATION_META, UI_ICONS } from '../icons';
import { AVATAR_BLACK, AVATAR_COACH, AVATAR_ENGINE, AVATAR_USER, AVATAR_WHITE, renderPieceImg } from '../pieces';
import {
  appState,
  formatClock,
  getTimeControl,
  hooks,
  showToast,
  uciToSquares,
} from '../state';
import { cancelPremovesFrom, MAX_PREMOVES, queuePremoveMove, virtualBoard } from './premoves';
import { sound } from '../sound';
import type { Arrow } from '../state';
import type { Color, HistoryEntry, Move, PieceCode, PieceSetId, Square } from '../types';

interface ActivePieceDom {
  el: HTMLDivElement;
  code: PieceCode;
  r: number;
  c: number;
}

let squareElements: HTMLDivElement[][] = [];
let activePieces: ActivePieceDom[] = [];
let renderedPieceSet: PieceSetId = appState.settings.pieceSet;

let dragCtx: {
  pointerId: number;
  from: Square;
  startX: number;
  startY: number;
  moved: boolean;
  lastHoverKey: string | null;
} | null = null;

function el(id: string): HTMLElement | null {
  return document.getElementById(id);
}

export function initBoardGrid(): void {
  const elSquares = el('board-squares');
  if (!elSquares) return;
  elSquares.innerHTML = '';
  squareElements = Array.from({ length: 8 }, () => new Array<HTMLDivElement>(8));

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const sq = document.createElement('div');
      sq.className = 'cc-sq';
      sq.dataset.vr = String(vr);
      sq.dataset.vc = String(vc);

      sq.addEventListener('pointerdown', (ev) => onSquarePointerDown(ev, vr, vc));
      sq.addEventListener('pointerenter', () => {
        if (appState.editorMode && dragCtx) {
          const r = appState.flipped ? 7 - vr : vr;
          const c = appState.flipped ? 7 - vc : vc;
          hooks.handleEditorSquareClick(r, c);
        }
      });
      sq.addEventListener('contextmenu', (ev) => ev.preventDefault());

      elSquares.appendChild(sq);
      squareElements[vr][vc] = sq;
    }
  }
}

export function getViewedState(): {
  isLive: boolean;
  isBranch: boolean;
  board: (PieceCode | null)[][];
  entry: HistoryEntry | null;
  turn: Color;
  inCheck: boolean;
  kingSq: Square | null;
  lastMove?: { from: Square; to: Square };
} {
  // Board Editor override
  if (appState.editorMode) {
    return {
      isLive: true,
      isBranch: false,
      board: appState.editorBoard,
      entry: null,
      turn: appState.editorTurn,
      inCheck: false,
      kingSq: null,
    };
  }

  // Solo Chess override
  if (appState.mode === 'solo') {
    return {
      isLive: true,
      isBranch: false,
      board: getSoloBoardGrid(appState.soloPieces),
      entry: null,
      turn: 'w',
      inCheck: false,
      kingSq: null,
    };
  }

  // Active variation branch inside Analysis
  if (appState.mode === 'analysis' && appState.variation && appState.variation.moves.length > 0) {
    const v = appState.variation;
    const node = v.moves[Math.max(0, Math.min(v.moves.length - 1, v.cursor))];
    const rules = new ChessRules(node.fenAfter, appState.variant);
    const inCheck = rules.inCheck(rules.turn);
    const parsed = uciToSquares(node.uci);
    return {
      isLive: v.cursor === v.moves.length - 1,
      isBranch: true,
      board: node.boardAfter,
      entry: null,
      turn: rules.turn,
      inCheck,
      kingSq: inCheck ? rules.findKing(rules.turn) : null,
      lastMove: parsed || undefined,
    };
  }

  const h = appState.game.history;
  const isLive = appState.viewIdx === -1 || appState.viewIdx === h.length - 1;
  if (isLive) {
    const turn = appState.game.turn;
    const inCheck = appState.variant !== 'fogofwar' && appState.game.inCheck(turn);
    return {
      isLive: true,
      isBranch: false,
      board: appState.game.board,
      entry: h.length ? h[h.length - 1] : null,
      turn,
      inCheck,
      kingSq: inCheck ? appState.game.findKing(turn) : null,
    };
  }

  if (appState.viewIdx === -2) {
    const initGame = new ChessRules(appState.game.initialFEN, appState.variant);
    return {
      isLive: false,
      isBranch: false,
      board: initGame.board,
      entry: null,
      turn: initGame.turn,
      inCheck: false,
      kingSq: null,
    };
  }

  const entry = h[appState.viewIdx];
  const rules = new ChessRules(entry.fenAfter, appState.variant);
  const inCheck = appState.variant !== 'fogofwar' && rules.inCheck(rules.turn);
  return {
    isLive: false,
    isBranch: false,
    board: entry.boardAfter,
    entry,
    turn: rules.turn,
    inCheck,
    kingSq: inCheck ? rules.findKing(rules.turn) : null,
  };
}

export function renderBoard(): void {
  if (!squareElements.length) return;
  const viewed = getViewedState();
  const files = 'abcdefgh';
  const ranks = '87654321';
  const s = appState.settings;
  const hintSq = viewed.isLive && appState.hintUci ? uciToSquares(appState.hintUci) : null;

  // Fog of war visibility mask
  let fogVisible: Set<string> | null = null;
  if (appState.variant === 'fogofwar' && appState.active && viewed.isLive) {
    const fogPerspective: Color = appState.mode === 'pvp' ? appState.game.turn : appState.userColor;
    fogVisible = appState.game.getVisibleSquares(fogPerspective);
  }

  // Solo chess pips map
  const soloMap = new Map<string, number>();
  let soloLegalTargets: Square[] = [];
  if (appState.mode === 'solo') {
    for (const p of appState.soloPieces) {
      soloMap.set(`${p.r},${p.c}`, p.movesLeft);
    }
    if (appState.selected) {
      soloLegalTargets = getSoloLegalCaptures(appState.soloPieces, appState.selected.r, appState.selected.c);
    }
  }

  const premoveBoard = appState.premoves.length ? virtualBoard() : null;

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const r = appState.flipped ? 7 - vr : vr;
      const c = appState.flipped ? 7 - vc : vc;
      const sq = squareElements[vr][vc];
      const key = `${r},${c}`;

      const isLight = (r + c) % 2 === 0;
      const cls = ['cc-sq', isLight ? 'light' : 'dark'];

      const lastFrom = viewed.lastMove?.from || viewed.entry?.move.from;
      const lastTo = viewed.lastMove?.to || viewed.entry?.move.to;

      if (
        s.highlightLastMove &&
        lastFrom &&
        lastTo &&
        (!fogVisible || fogVisible.has(key)) &&
        ((lastFrom.r === r && lastFrom.c === c) || (lastTo.r === r && lastTo.c === c))
      ) {
        cls.push('is-last');
      }

      if (viewed.isLive && appState.selected && appState.selected.r === r && appState.selected.c === c) {
        cls.push('is-selected');
      }

      if (viewed.kingSq && viewed.kingSq.r === r && viewed.kingSq.c === c) {
        cls.push('is-check');
      }

      const premoveHere =
        viewed.isLive &&
        appState.premoves.some(
          (pm) => (pm.from.r === r && pm.from.c === c) || (pm.to.r === r && pm.to.c === c)
        );
      if (premoveHere) {
        cls.push('is-premove');
      }

      if (hintSq && ((hintSq.from.r === r && hintSq.from.c === c) || (hintSq.to.r === r && hintSq.to.c === c))) {
        cls.push('is-hint');
      }

      if (appState.variant === 'koth' && (r === 3 || r === 4) && (c === 3 || c === 4)) {
        cls.push('is-koth-hill');
      }

      if (appState.visionFlash && appState.visionFlash.sq.r === r && appState.visionFlash.sq.c === c) {
        cls.push(appState.visionFlash.ok ? 'is-vision-ok' : 'is-vision-bad');
      }

      if (appState.markedSquares.has(key)) {
        cls.push('is-marked');
      }

      const isFogged = Boolean(fogVisible && !fogVisible.has(key));
      if (isFogged) {
        cls.push('is-fog');
      }

      sq.className = cls.join(' ');
      sq.dataset.r = String(r);
      sq.dataset.c = String(c);

      let inner = '';
      if (vc === 0) {
        inner += `<span class="cc-coord-rank">${ranks[r]}</span>`;
      }
      if (vr === 7) {
        inner += `<span class="cc-coord-file">${files[c]}</span>`;
      }

      if (appState.mode === 'solo') {
        if (soloLegalTargets.some((t) => t.r === r && t.c === c)) {
          inner += '<div class="cc-capture-ring"></div>';
        }
        const rem = soloMap.get(key);
        if (rem !== undefined) {
          inner += `<span class="cc-solo-pip ${rem === 0 ? 'is-zero' : ''}">${rem}</span>`;
        }
      } else if (viewed.isLive && s.showLegalMoves && appState.selected && !isFogged) {
        const match = appState.legalForSelected.find((m) => m.to.r === r && m.to.c === c);
        if (match) {
          inner += match.captured ? '<div class="cc-capture-ring"></div>' : '<div class="cc-move-dot"></div>';
        }
      }

      // Ghost of each premoved piece on its destination square.
      if (viewed.isLive && premoveBoard && appState.premoves.some((pm) => pm.to.r === r && pm.to.c === c)) {
        const ghost = premoveBoard[r][c];
        if (ghost) inner += `<div class="cc-premove-ghost">${renderPieceImg(ghost, s.pieceSet)}</div>`;
      }

      sq.innerHTML = inner;
    }
  }

  // Filter pieces when Fog of War is active
  const visibleBoard: (PieceCode | null)[][] = viewed.board.map((row, r) =>
    row.map((cell, c) => {
      if (!cell) return null;
      if (fogVisible && !fogVisible.has(`${r},${c}`)) return null;
      return cell;
    })
  );

  syncPieceLayer(visibleBoard);
  renderBoardBadge(viewed.isBranch ? null : viewed.entry);
  renderArrowsLayer(viewed);
  syncBoardOverlays();
}

function syncBoardOverlays(): void {
  // Vision Trainer prompt overlay
  const visionEl = el('vision-overlay');
  if (visionEl) {
    if (appState.mode === 'vision' && appState.visionActive && appState.visionTargetPrompt) {
      visionEl.classList.remove('is-hidden');
      visionEl.textContent = appState.visionTargetPrompt;
    } else {
      visionEl.classList.add('is-hidden');
    }
  }

  // Fog of War pass-device veil
  const fogCurtain = el('fog-curtain');
  if (fogCurtain) {
    if (
      appState.variant === 'fogofwar' &&
      appState.mode === 'pvp' &&
      appState.active &&
      !appState.fogRevealReady
    ) {
      const turnLabel = appState.game.turn === 'w' ? 'White' : 'Black';
      const titleEl = el('fog-curtain-title');
      if (titleEl) titleEl.textContent = `Pass Device to ${turnLabel}`;
      fogCurtain.classList.remove('is-hidden');
    } else {
      fogCurtain.classList.add('is-hidden');
    }
  }

  // Move Confirmation overlay
  const confirmEl = el('confirm-move-bar');
  if (confirmEl) {
    confirmEl.classList.toggle('is-hidden', !appState.pendingConfirmMove);
  }
}

function syncPieceLayer(board: (PieceCode | null)[][]): void {
  const elPieces = el('board-pieces');
  if (!elPieces) return;

  const currentSet = appState.settings.pieceSet;
  if (renderedPieceSet !== currentSet) {
    for (const old of activePieces) old.el.remove();
    activePieces = [];
    renderedPieceSet = currentSet;
  }

  const targets: { code: PieceCode; r: number; c: number }[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p) targets.push({ code: p, r, c });
    }
  }

  const nextActive: ActivePieceDom[] = [];
  const usedOld = new Set<ActivePieceDom>();
  const remainingTargets: { code: PieceCode; r: number; c: number }[] = [];

  for (const t of targets) {
    const exact = activePieces.find(
      (a) => !usedOld.has(a) && a.code === t.code && a.r === t.r && a.c === t.c
    );
    if (exact) {
      usedOld.add(exact);
      positionPieceEl(exact.el, t.r, t.c, false);
      nextActive.push(exact);
    } else {
      remainingTargets.push(t);
    }
  }

  const stillRemaining: { code: PieceCode; r: number; c: number }[] = [];
  for (const t of remainingTargets) {
    const moved = activePieces.find((a) => !usedOld.has(a) && a.code === t.code);
    if (moved) {
      usedOld.add(moved);
      moved.r = t.r;
      moved.c = t.c;
      positionPieceEl(moved.el, t.r, t.c, false);
      nextActive.push(moved);
    } else {
      stillRemaining.push(t);
    }
  }

  for (const old of activePieces) {
    if (!usedOld.has(old)) {
      old.el.remove();
    }
  }

  for (const t of stillRemaining) {
    const div = document.createElement('div');
    div.className = 'cc-piece no-anim';
    div.innerHTML = renderPieceImg(t.code, currentSet);
    positionPieceEl(div, t.r, t.c, true);
    elPieces.appendChild(div);
    void div.offsetWidth;
    div.classList.remove('no-anim');
    nextActive.push({ el: div, code: t.code, r: t.r, c: t.c });
  }

  activePieces = nextActive;
}

function positionPieceEl(elPiece: HTMLDivElement, r: number, c: number, instant: boolean): void {
  const vr = appState.flipped ? 7 - r : r;
  const vc = appState.flipped ? 7 - c : c;
  if (instant) elPiece.classList.add('no-anim');
  elPiece.style.transform = `translate(${vc * 100}%, ${vr * 100}%)`;
  const isDragged = dragCtx && dragCtx.from.r === r && dragCtx.from.c === c && dragCtx.moved;
  elPiece.classList.toggle('is-ghosted', Boolean(isDragged));
}

function renderBoardBadge(entry: HistoryEntry | null): void {
  const elBadges = el('board-badges');
  if (!elBadges) return;
  elBadges.innerHTML = '';
  if (!appState.settings.showBadges || !entry || !entry.classification) return;
  const meta = CLASSIFICATION_META[entry.classification];
  if (!meta) return;

  const vr = appState.flipped ? 7 - entry.move.to.r : entry.move.to.r;
  const vc = appState.flipped ? 7 - entry.move.to.c : entry.move.to.c;

  const badge = document.createElement('div');
  const cls = ['cc-board-badge'];
  if (vr === 0) cls.push('is-top-edge');
  if (vc === 7) cls.push('is-right-edge');
  badge.className = cls.join(' ');
  badge.style.left = `${(vc + 1) * 12.5}%`;
  badge.style.top = `${vr * 12.5}%`;
  badge.innerHTML = meta.badgeSvg;
  elBadges.appendChild(badge);
}

function renderArrowsLayer(viewed: ReturnType<typeof getViewedState>): void {
  const elArrows = document.getElementById('board-arrows') as unknown as SVGSVGElement | null;
  if (!elArrows) return;
  elArrows.innerHTML = '';

  const allArrows: Arrow[] = [...appState.arrows];

  if (viewed.isLive && appState.hintUci) {
    const hSq = uciToSquares(appState.hintUci);
    if (hSq) {
      allArrows.push({ from: hSq.from, to: hSq.to, color: '#81b64c' });
    }
  }

  // Analysis / Game-assist best suggestion arrow
  if (
    appState.settings.showBestArrow &&
    appState.latestEval?.bestMove &&
    appState.mode !== 'puzzle' &&
    appState.mode !== 'rush' &&
    appState.mode !== 'daily' &&
    appState.mode !== 'vision' &&
    appState.mode !== 'solo'
  ) {
    const bSq = uciToSquares(appState.latestEval.bestMove);
    if (bSq) {
      allArrows.push({ from: bSq.from, to: bSq.to, color: '#81b64c' });
    }
  }

  // Threat arrow
  if (appState.settings.showThreatArrow && appState.threatUci) {
    const tSq = uciToSquares(appState.threatUci);
    if (tSq) {
      allArrows.push({ from: tSq.from, to: tSq.to, color: '#e05347' });
    }
  }

  if (
    appState.route === 'train-review' &&
    viewed.entry?.bestMoveUci &&
    viewed.entry.bestMoveUci !== viewed.entry.uci &&
    ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(viewed.entry.classification || '')
  ) {
    const bSq = uciToSquares(viewed.entry.bestMoveUci);
    if (bSq) {
      allArrows.push({ from: bSq.from, to: bSq.to, color: '#81b64c' });
    }
  }

  if (!allArrows.length) return;

  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const seenColors = new Set<string>();

  for (const arr of allArrows) {
    const id = `ah-${arr.color.replace('#', '')}`;
    if (!seenColors.has(arr.color)) {
      seenColors.add(arr.color);
      const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
      marker.setAttribute('id', id);
      marker.setAttribute('markerWidth', '3.8');
      marker.setAttribute('markerHeight', '3.8');
      marker.setAttribute('refX', '2.5');
      marker.setAttribute('refY', '1.9');
      marker.setAttribute('orient', 'auto');
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('points', '0 0, 3.8 1.9, 0 3.8');
      poly.setAttribute('fill', arr.color);
      marker.appendChild(poly);
      defs.appendChild(marker);
    }
  }
  elArrows.appendChild(defs);

  for (const arr of allArrows) {
    const vr1 = appState.flipped ? 7 - arr.from.r : arr.from.r;
    const vc1 = appState.flipped ? 7 - arr.from.c : arr.from.c;
    const vr2 = appState.flipped ? 7 - arr.to.r : arr.to.r;
    const vc2 = appState.flipped ? 7 - arr.to.c : arr.to.c;

    const x1 = vc1 * 100 + 50;
    const y1 = vr1 * 100 + 50;
    const x2 = vc2 * 100 + 50;
    const y2 = vr2 * 100 + 50;

    const dr = Math.abs(vr2 - vr1);
    const dc = Math.abs(vc2 - vc1);
    const isKnight = (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
    const markerRef = `url(#ah-${arr.color.replace('#', '')})`;

    if (isKnight) {
      const midX = dr === 2 ? x1 : x2;
      const midY = dr === 2 ? y2 : y1;
      const dx = x2 - midX;
      const dy = y2 - midY;
      const len = Math.hypot(dx, dy) || 1;
      const endX = x2 - (dx / len) * 20;
      const endY = y2 - (dy / len) * 20;

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x1} ${y1} L ${midX} ${midY} L ${endX} ${endY}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', arr.color);
      path.setAttribute('stroke-width', '16');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      path.setAttribute('opacity', '0.82');
      path.setAttribute('marker-end', markerRef);
      elArrows.appendChild(path);
    } else {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 15) continue;
      const startX = x1 + (dx / len) * 14;
      const startY = y1 + (dy / len) * 14;
      const endX = x2 - (dx / len) * 22;
      const endY = y2 - (dy / len) * 22;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', String(startX));
      line.setAttribute('y1', String(startY));
      line.setAttribute('x2', String(endX));
      line.setAttribute('y2', String(endY));
      line.setAttribute('stroke', arr.color);
      line.setAttribute('stroke-width', '16');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('opacity', '0.82');
      line.setAttribute('marker-end', markerRef);
      elArrows.appendChild(line);
    }
  }
}

// =========================================================
// POINTER INPUT: CLICK, DRAG, PREMOVE, EDITOR, VISION, SOLO
// =========================================================
function onSquarePointerDown(ev: PointerEvent, vr: number, vc: number): void {
  const elSquares = el('board-squares');
  const elDragGhost = el('drag-ghost');
  if (!elSquares || !elDragGhost) return;

  const r = appState.flipped ? 7 - vr : vr;
  const c = appState.flipped ? 7 - vc : vc;

  if (ev.button === 2) {
    // Right-click cancels every queued premove, like chess.com.
    if (appState.premoves.length) {
      appState.premoves = [];
      renderBoard();
      return;
    }
    appState.rightDragStart = { r, c };
    window.addEventListener('pointerup', onRightPointerUp, { once: true });
    return;
  }

  if (ev.button !== 0) return;

  if (appState.arrows.length || appState.markedSquares.size) {
    appState.arrows = [];
    appState.markedSquares.clear();
  }

  // Board Editor Mode
  if (appState.editorMode) {
    ev.preventDefault();
    hooks.handleEditorSquareClick(r, c);
    dragCtx = {
      pointerId: ev.pointerId,
      from: { r, c },
      startX: ev.clientX,
      startY: ev.clientY,
      moved: false,
      lastHoverKey: null,
    };
    window.addEventListener('pointerup', () => { dragCtx = null; }, { once: true });
    return;
  }

  // Vision Trainer Mode
  if (appState.mode === 'vision') {
    ev.preventDefault();
    hooks.handleVisionSquareClick(r, c);
    return;
  }

  // Solo Chess Mode
  if (appState.mode === 'solo') {
    ev.preventDefault();
    handleSoloPointerDown(ev, r, c);
    return;
  }

  // Fog of War veil blocks moves until clicked
  if (appState.variant === 'fogofwar' && appState.mode === 'pvp' && !appState.fogRevealReady) {
    return;
  }

  // In Analysis mode, stepping back to an earlier ply lets you create a variation branch!
  const hLen = appState.game.history.length;
  const isMainLive = appState.viewIdx === -1 || appState.viewIdx === hLen - 1;
  if (!isMainLive && appState.mode !== 'analysis') {
    appState.viewIdx = -1;
    renderBoard();
    hooks.syncPanel();
    return;
  }

  // Resolve active rules object for current context (main game, branch, or historical ply in analysis)
  const rulesCtx = getActiveInteractionRules();
  if (!rulesCtx.allowInteraction) return;

  const premoving = isOpponentPending() && appState.settings.premovesEnabled;
  // While premoving you pick up pieces from the board as it will look after your queued moves.
  const piece = premoving ? virtualBoard(rulesCtx.board)[r][c] : rulesCtx.board[r][c];
  const canMoveTurn = appState.online
    ? appState.online.color
    : appState.mode === 'pvp' ||
    appState.mode === 'analysis' ||
    appState.mode === 'puzzle' ||
    appState.mode === 'rush' ||
    appState.mode === 'daily' ||
    appState.mode === 'lesson'
      ? rulesCtx.turn
      : appState.userColor;

  const isBotPending = isOpponentPending();

  // Online games: you can only pick up your own pieces, and only once the opponent has joined.
  // On their turn you may still pick one up to queue a premove (handled by isBotPending below).
  const onlineBlocked = appState.online !== null && appState.online.status !== 'playing';

  const canInteractPiece =
    piece &&
    !onlineBlocked &&
    piece[0] === canMoveTurn &&
    ((isBotPending && appState.settings.premovesEnabled) || !isBotPending);

  // If currently selected king can castle in Chess960 onto clicked friendly rook square, handle tap directly
  if (
    appState.selected &&
    appState.legalForSelected.some((m) => m.castle && m.castleRookCol === c && m.from.r === r)
  ) {
    const castleMatch = appState.legalForSelected.find(
      (m) => m.castle && m.castleRookCol === c && m.from.r === r
    );
    if (castleMatch) {
      dispatchMoveCandidates([castleMatch]);
      return;
    }
  }

  if (canInteractPiece) {
    ev.preventDefault();
    appState.selected = { r, c };
    appState.legalForSelected = isBotPending ? [] : rulesCtx.rules.legalMovesFrom(r, c);
    renderBoard();

    const sqSize = elSquares.clientWidth / 8;
    elDragGhost.innerHTML = renderPieceImg(piece, appState.settings.pieceSet);
    elDragGhost.style.width = `${sqSize * 0.98}px`;
    elDragGhost.style.height = `${sqSize * 0.98}px`;
    elDragGhost.style.left = `${ev.clientX}px`;
    elDragGhost.style.top = `${ev.clientY}px`;
    elDragGhost.style.display = 'none';

    dragCtx = {
      pointerId: ev.pointerId,
      from: { r, c },
      startX: ev.clientX,
      startY: ev.clientY,
      moved: false,
      lastHoverKey: null,
    };

    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', onDragEnd);
    return;
  }

  handleSquareTap(r, c);
}

function handleSoloPointerDown(ev: PointerEvent, r: number, c: number): void {
  if (appState.soloSolved) return;
  if (appState.selected) {
    const legal = getSoloLegalCaptures(appState.soloPieces, appState.selected.r, appState.selected.c);
    if (legal.some((t) => t.r === r && t.c === c)) {
      hooks.handleSoloSquareClick(r, c);
      return;
    }
  }
  const src = appState.soloPieces.find((p) => p.r === r && p.c === c && p.movesLeft > 0);
  if (src) {
    appState.selected = { r, c };
    renderBoard();

    const elSquares = el('board-squares');
    const elDragGhost = el('drag-ghost');
    if (elSquares && elDragGhost) {
      const sqSize = elSquares.clientWidth / 8;
      elDragGhost.innerHTML = renderPieceImg(src.code, appState.settings.pieceSet);
      elDragGhost.style.width = `${sqSize * 0.98}px`;
      elDragGhost.style.height = `${sqSize * 0.98}px`;
      elDragGhost.style.left = `${ev.clientX}px`;
      elDragGhost.style.top = `${ev.clientY}px`;
      elDragGhost.style.display = 'none';

      dragCtx = {
        pointerId: ev.pointerId,
        from: { r, c },
        startX: ev.clientX,
        startY: ev.clientY,
        moved: false,
        lastHoverKey: null,
      };
      window.addEventListener('pointermove', onDragMove);
      window.addEventListener('pointerup', onDragEnd);
    }
  } else {
    appState.selected = null;
    renderBoard();
  }
}

export function getActiveInteractionRules(): {
  allowInteraction: boolean;
  rules: ChessRules;
  board: (PieceCode | null)[][];
  turn: Color;
  isBranchStart: boolean;
} {
  if (appState.mode === 'analysis') {
    if (appState.variation && appState.variation.moves.length > 0) {
      const v = appState.variation;
      const cur = v.moves[Math.max(0, Math.min(v.moves.length - 1, v.cursor))];
      const r = new ChessRules(cur.fenAfter, appState.variant);
      return { allowInteraction: true, rules: r, board: r.board, turn: r.turn, isBranchStart: true };
    }
    const h = appState.game.history;
    if (appState.viewIdx === -2) {
      const r = new ChessRules(appState.game.initialFEN, appState.variant);
      return { allowInteraction: true, rules: r, board: r.board, turn: r.turn, isBranchStart: h.length > 0 };
    }
    if (appState.viewIdx >= 0 && appState.viewIdx < h.length - 1) {
      const r = new ChessRules(h[appState.viewIdx].fenAfter, appState.variant);
      return { allowInteraction: true, rules: r, board: r.board, turn: r.turn, isBranchStart: true };
    }
    return {
      allowInteraction: true,
      rules: appState.game,
      board: appState.game.board,
      turn: appState.game.turn,
      isBranchStart: false,
    };
  }

  const allow = appState.active && !(appState.phase === 'setup' && (appState.mode === 'bot' || appState.mode === 'pvp' || appState.mode === 'coach'));
  return {
    allowInteraction: allow,
    rules: appState.game,
    board: appState.game.board,
    turn: appState.game.turn,
    isBranchStart: false,
  };
}

function onRightPointerUp(ev: PointerEvent): void {
  const elSquares = el('board-squares');
  if (!appState.rightDragStart || !elSquares) return;
  const start = appState.rightDragStart;
  appState.rightDragStart = null;

  const rect = elSquares.getBoundingClientRect();
  if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) {
    return;
  }

  const vc = Math.max(0, Math.min(7, Math.floor(((ev.clientX - rect.left) / rect.width) * 8)));
  const vr = Math.max(0, Math.min(7, Math.floor(((ev.clientY - rect.top) / rect.height) * 8)));
  const tr = appState.flipped ? 7 - vr : vr;
  const tc = appState.flipped ? 7 - vc : vc;

  if (start.r === tr && start.c === tc) {
    const key = `${tr},${tc}`;
    if (appState.markedSquares.has(key)) appState.markedSquares.delete(key);
    else appState.markedSquares.add(key);
  } else {
    const idx = appState.arrows.findIndex(
      (a) => a.from.r === start.r && a.from.c === start.c && a.to.r === tr && a.to.c === tc && a.color === '#ffa400'
    );
    if (idx >= 0) appState.arrows.splice(idx, 1);
    else appState.arrows.push({ from: start, to: { r: tr, c: tc }, color: '#ffa400' });
  }
  renderBoard();
}

function onDragMove(ev: PointerEvent): void {
  const elSquares = el('board-squares');
  const elDragGhost = el('drag-ghost');
  if (!dragCtx || ev.pointerId !== dragCtx.pointerId || !elSquares || !elDragGhost) return;

  if (!dragCtx.moved && Math.hypot(ev.clientX - dragCtx.startX, ev.clientY - dragCtx.startY) > 5) {
    dragCtx.moved = true;
    elDragGhost.style.display = 'block';
    const pieceDom = activePieces.find((a) => a.r === dragCtx!.from.r && a.c === dragCtx!.from.c);
    if (pieceDom) pieceDom.el.classList.add('is-ghosted');
  }

  if (!dragCtx.moved) return;
  elDragGhost.style.left = `${ev.clientX}px`;
  elDragGhost.style.top = `${ev.clientY}px`;

  clearHoverOutline();
  const rect = elSquares.getBoundingClientRect();
  if (ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
    const vc = Math.floor(((ev.clientX - rect.left) / rect.width) * 8);
    const vr = Math.floor(((ev.clientY - rect.top) / rect.height) * 8);
    if (vr >= 0 && vr < 8 && vc >= 0 && vc < 8) {
      squareElements[vr][vc].classList.add('is-drag-hover');
      dragCtx.lastHoverKey = `${vr},${vc}`;
    }
  }
}

function clearHoverOutline(): void {
  if (!dragCtx?.lastHoverKey) return;
  const [vr, vc] = dragCtx.lastHoverKey.split(',').map(Number);
  squareElements[vr]?.[vc]?.classList.remove('is-drag-hover');
  dragCtx.lastHoverKey = null;
}

function onDragEnd(ev: PointerEvent): void {
  const elSquares = el('board-squares');
  const elDragGhost = el('drag-ghost');
  if (!dragCtx || ev.pointerId !== dragCtx.pointerId || !elSquares || !elDragGhost) return;

  const ctx = dragCtx;
  clearHoverOutline();
  dragCtx = null;
  elDragGhost.style.display = 'none';
  window.removeEventListener('pointermove', onDragMove);
  window.removeEventListener('pointerup', onDragEnd);

  if (!ctx.moved) {
    renderBoard();
    return;
  }

  const rect = elSquares.getBoundingClientRect();
  if (ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
    const vc = Math.max(0, Math.min(7, Math.floor(((ev.clientX - rect.left) / rect.width) * 8)));
    const vr = Math.max(0, Math.min(7, Math.floor(((ev.clientY - rect.top) / rect.height) * 8)));
    const tr = appState.flipped ? 7 - vr : vr;
    const tc = appState.flipped ? 7 - vc : vc;

    if (tr !== ctx.from.r || tc !== ctx.from.c) {
      if (appState.mode === 'solo') {
        const legal = getSoloLegalCaptures(appState.soloPieces, ctx.from.r, ctx.from.c);
        if (legal.some((sq) => sq.r === tr && sq.c === tc)) {
          hooks.handleSoloSquareClick(tr, tc);
          return;
        }
        renderBoard();
        return;
      }

      if (isOpponentPending() && appState.settings.premovesEnabled) {
        queuePremove(ctx.from, { r: tr, c: tc });
        return;
      }

      const candidates = appState.legalForSelected.filter(
        (m) =>
          (m.to.r === tr && m.to.c === tc) ||
          (m.castle && m.castleRookCol === tc && m.from.r === tr)
      );
      if (candidates.length > 0) {
        dispatchMoveCandidates(candidates);
        return;
      }
    }
  }

  renderBoard();
}

function handleSquareTap(r: number, c: number): void {
  const isBotPending = isOpponentPending() && appState.settings.premovesEnabled;

  if (isBotPending) {
    if (appState.selected && (appState.selected.r !== r || appState.selected.c !== c)) {
      queuePremove(appState.selected, { r, c });
      return;
    }
    // Tapping a premove's destination again takes it (and any later ones) back.
    cancelPremovesFrom({ r, c });
    appState.selected = null;
    appState.legalForSelected = [];
    renderBoard();
    return;
  }

  if (appState.selected) {
    const candidates = appState.legalForSelected.filter(
      (m) =>
        (m.to.r === r && m.to.c === c) ||
        (m.castle && m.castleRookCol === c && m.from.r === r)
    );
    if (candidates.length > 0) {
      dispatchMoveCandidates(candidates);
      return;
    }
  }

  appState.selected = null;
  appState.legalForSelected = [];
  renderBoard();
}

/** True while it is the opponent's turn (a bot still thinking, or the other player online). */
function isOpponentPending(): boolean {
  const o = appState.online;
  if (o) return appState.active && o.status === 'playing' && appState.game.turn !== o.color;
  return (appState.mode === 'bot' || appState.mode === 'coach' || appState.mode === 'drill') && appState.thinking;
}

function queuePremove(from: Square, to: Square): void {
  const color = appState.online ? appState.online.color : appState.userColor;
  const result = queuePremoveMove(from, to, color);
  appState.selected = null;
  appState.legalForSelected = [];
  if (result === 'queued') sound.premove();
  else if (result === 'full') showToast(`You can queue up to ${MAX_PREMOVES} premoves.`);
  renderBoard();
}

function dispatchMoveCandidates(candidates: Move[]): void {
  if (candidates.length === 1) {
    maybeConfirmOrCommit(candidates[0]);
    return;
  }

  if (appState.settings.autoPromoteQueen) {
    const q = candidates.find((m) => m.promotion === 'Q') || candidates[0];
    maybeConfirmOrCommit(q);
    return;
  }

  const elPromoBackdrop = el('promo-backdrop');
  const elPromoColumn = el('promo-column');
  if (!elPromoBackdrop || !elPromoColumn) return;

  appState.pendingPromo = candidates;
  const dest = candidates[0].to;
  const vr = appState.flipped ? 7 - dest.r : dest.r;
  const vc = appState.flipped ? 7 - dest.c : dest.c;
  const promoColor = candidates[0].piece[0] as Color;

  const order: ('Q' | 'N' | 'R' | 'B')[] = ['Q', 'N', 'R', 'B'];
  elPromoColumn.innerHTML = '';

  const buildChoices = () => {
    for (const pt of order) {
      const move = candidates.find((m) => m.promotion === pt);
      if (!move) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc-promo-choice';
      btn.innerHTML = renderPieceImg(`${promoColor}${pt}` as PieceCode, appState.settings.pieceSet);
      btn.onclick = () => {
        elPromoBackdrop.classList.add('is-hidden');
        appState.pendingPromo = null;
        maybeConfirmOrCommit(move);
      };
      elPromoColumn.appendChild(btn);
    }
  };

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'cc-promo-cancel';
  cancelBtn.innerHTML = UI_ICONS.close;
  cancelBtn.onclick = () => {
    elPromoBackdrop.classList.add('is-hidden');
    appState.pendingPromo = null;
    appState.selected = null;
    appState.legalForSelected = [];
    renderBoard();
  };

  elPromoColumn.style.left = `${vc * 12.5}%`;
  if (vr <= 3) {
    elPromoColumn.style.top = `${vr * 12.5}%`;
    elPromoColumn.style.bottom = 'auto';
    buildChoices();
    elPromoColumn.appendChild(cancelBtn);
  } else {
    elPromoColumn.style.top = 'auto';
    elPromoColumn.style.bottom = `${(7 - vr) * 12.5}%`;
    elPromoColumn.appendChild(cancelBtn);
    buildChoices();
  }

  elPromoBackdrop.classList.remove('is-hidden');
}

function maybeConfirmOrCommit(move: Move): void {
  const ctx = getActiveInteractionRules();
  if (appState.mode === 'analysis' && ctx.isBranchStart) {
    hooks.onBranchMove?.(move);
    return;
  }

  const requiresConfirm =
    appState.settings.confirmMoves &&
    (appState.mode === 'bot' || appState.mode === 'coach' || appState.mode === 'pvp');

  if (requiresConfirm) {
    appState.pendingConfirmMove = move;
    syncBoardOverlays();
    return;
  }

  hooks.commitMove(move);
}

// =========================================================
// SYNC PLAYER BARS, CLOCKS, EVAL BAR
// =========================================================
export function syncPlayerBars(): void {
  const topAvatar = el('top-avatar');
  const bottomAvatar = el('bottom-avatar');
  const topName = el('top-name');
  const bottomName = el('bottom-name');
  const topElo = el('top-elo');
  const bottomElo = el('bottom-elo');
  const thinkingBadge = el('thinking-badge');
  const topCap = el('top-captured');
  const bottomCap = el('bottom-captured');
  if (!topAvatar || !bottomAvatar || !topName || !bottomName || !topElo || !bottomElo || !thinkingBadge) return;

  const topColor: Color = appState.flipped ? 'w' : 'b';
  const bottomColor: Color = appState.flipped ? 'b' : 'w';

  if (appState.editorMode || appState.mode === 'solo' || appState.mode === 'vision') {
    topAvatar.innerHTML = AVATAR_COACH;
    bottomAvatar.innerHTML = AVATAR_USER;
    topName.textContent =
      appState.editorMode ? 'Board Editor' : appState.mode === 'vision' ? 'Vision Trainer' : 'Solo Chess';
    topElo.textContent = '';
    bottomName.textContent = 'You';
    bottomElo.textContent = '';
    thinkingBadge.classList.add('is-hidden');
  } else if (appState.mode === 'puzzle' || appState.mode === 'rush' || appState.mode === 'daily') {
    topAvatar.innerHTML = AVATAR_ENGINE;
    bottomAvatar.innerHTML = AVATAR_USER;
    topName.textContent = appState.mode === 'daily' ? 'Daily Puzzle' : appState.mode === 'rush' ? 'Puzzle Rush' : 'Puzzle Opponent';
    topElo.textContent = appState.currentPuzzle ? `(${appState.currentPuzzle.rating})` : '';
    bottomName.textContent = 'You';
    bottomElo.textContent = `(${appState.stats.puzzleRating})`;
    thinkingBadge.classList.add('is-hidden');
  } else if (appState.mode === 'lesson') {
    topAvatar.innerHTML = AVATAR_COACH;
    bottomAvatar.innerHTML = AVATAR_USER;
    topName.textContent = 'Coach Lesson';
    topElo.textContent = '';
    bottomName.textContent = 'You';
    bottomElo.textContent = '';
    thinkingBadge.classList.add('is-hidden');
  } else if (appState.mode === 'pvp' || appState.mode === 'analysis') {
    const wName = appState.mode === 'pvp' ? appState.pvpWhiteName || 'Player 1' : appState.reviewNames?.white || 'White';
    const bName = appState.mode === 'pvp' ? appState.pvpBlackName || 'Player 2' : appState.reviewNames?.black || 'Black';
    topAvatar.innerHTML = topColor === 'w' ? AVATAR_WHITE : AVATAR_BLACK;
    bottomAvatar.innerHTML = bottomColor === 'w' ? AVATAR_WHITE : AVATAR_BLACK;
    topName.textContent = topColor === 'w' ? wName : bName;
    bottomName.textContent = bottomColor === 'w' ? wName : bName;
    const wChecks = appState.variant === 'threecheck' ? ` · ${appState.game.checksGiven.w}/3+` : '';
    const bChecks = appState.variant === 'threecheck' ? ` · ${appState.game.checksGiven.b}/3+` : '';
    topElo.textContent = (topColor === 'w' ? '(White)' : '(Black)') + (topColor === 'w' ? wChecks : bChecks);
    bottomElo.textContent = (bottomColor === 'w' ? '(White)' : '(Black)') + (bottomColor === 'w' ? wChecks : bChecks);
    thinkingBadge.classList.add('is-hidden');
  } else {
    const bot = getBotById(appState.selectedBotId);
    const oppAvatar = appState.mode === 'coach' ? AVATAR_COACH : bot ? bot.avatarSvg : AVATAR_ENGINE;
    const oppName = appState.mode === 'coach' ? 'Coach Sparring' : bot ? bot.name : 'Stockfish 19';
    const botColor: Color = appState.userColor === 'w' ? 'b' : 'w';
    const botOnTop = topColor === botColor;
    const checksSuffix = (c: Color) => (appState.variant === 'threecheck' ? ` · ${appState.game.checksGiven[c]}/3+` : '');

    topAvatar.innerHTML = botOnTop ? oppAvatar : AVATAR_USER;
    bottomAvatar.innerHTML = botOnTop ? AVATAR_USER : oppAvatar;
    topName.textContent = botOnTop ? oppName : 'You';
    topElo.textContent = (botOnTop ? `(${appState.elo})` : '') + checksSuffix(topColor);
    bottomName.textContent = botOnTop ? 'You' : oppName;
    bottomElo.textContent = (botOnTop ? '' : `(${appState.elo})`) + checksSuffix(bottomColor);
    thinkingBadge.classList.toggle('is-hidden', !(appState.thinking && botOnTop));
  }

  if (topCap && bottomCap) {
    if (appState.editorMode || appState.mode === 'solo' || appState.mode === 'vision' || appState.variant === 'fogofwar') {
      topCap.innerHTML = '';
      bottomCap.innerHTML = '';
      return;
    }
    const viewed = getViewedState();
    const mat = appState.game.getMaterialInfo(viewed.board);

    const renderCapRow = (color: Color): string => {
      const pieces = color === 'w' ? mat.capturedByWhite : mat.capturedByBlack;
      const adv = color === 'w' ? mat.whiteAdvantage : mat.blackAdvantage;
      let html = pieces
        .map((p) => `<span class="cc-cap-piece">${renderPieceImg(p, appState.settings.pieceSet)}</span>`)
        .join('');
      if (adv > 0) html += `<span class="cc-cap-adv">+${adv}</span>`;
      return html;
    };

    topCap.innerHTML = renderCapRow(topColor);
    bottomCap.innerHTML = renderCapRow(bottomColor);
  }
}

export function syncClocks(): void {
  const tc = getTimeControl();
  const topEl = el('top-clock');
  const bottomEl = el('bottom-clock');
  if (!topEl || !bottomEl) return;

  if (
    appState.mode !== 'bot' &&
    appState.mode !== 'pvp' &&
    appState.mode !== 'coach'
  ) {
    topEl.classList.add('is-hidden');
    bottomEl.classList.add('is-hidden');
    return;
  }

  if (tc.baseSec === 0 || appState.phase === 'setup') {
    topEl.classList.add('is-hidden');
    bottomEl.classList.add('is-hidden');
    return;
  }

  topEl.classList.remove('is-hidden');
  bottomEl.classList.remove('is-hidden');

  const topColor: Color = appState.flipped ? 'w' : 'b';
  const bottomColor: Color = appState.flipped ? 'b' : 'w';

  const topMs = topColor === 'w' ? appState.whiteMs : appState.blackMs;
  const bottomMs = bottomColor === 'w' ? appState.whiteMs : appState.blackMs;

  topEl.textContent = formatClock(topMs);
  bottomEl.textContent = formatClock(bottomMs);

  const updateClockCls = (clkEl: HTMLElement, col: Color, ms: number) => {
    const isTurn = appState.active && appState.game.turn === col && appState.game.history.length > 0;
    const cls = ['cc-clock'];
    if (isTurn) cls.push(col === 'w' ? 'is-active-w' : 'is-active-b');
    else cls.push('is-idle');
    if (appState.active && ms > 0 && ms < 20000) cls.push('is-danger');
    clkEl.className = cls.join(' ');
  };

  updateClockCls(topEl, topColor, topMs);
  updateClockCls(bottomEl, bottomColor, bottomMs);
}

export function syncEvalBar(): void {
  const evalBar = el('eval-bar');
  const evalWhite = el('eval-white');
  const labelTop = el('eval-label-top');
  const labelBottom = el('eval-label-bottom');
  if (!evalBar || !evalWhite || !labelTop || !labelBottom) return;

  const viewed = getViewedState();
  let score = appState.latestEval;
  if (!viewed.isLive && !viewed.isBranch && viewed.entry?.evalAfter) {
    score = viewed.entry.evalAfter;
  } else if (appState.viewIdx === -2 && !viewed.isBranch) {
    score = { cp: 20, mate: null, depth: 0 };
  }

  const pct = evalToBarPercent(score);
  evalWhite.style.height = `${pct}%`;
  evalBar.classList.toggle('is-flipped', appState.flipped);

  const outcomeWinner =
    viewed.isLive && !viewed.isBranch && appState.resultOutcome ? appState.resultOutcome.winner : null;
  const lbl = formatBarEvalLabel(score, outcomeWinner);

  labelTop.textContent = '';
  labelBottom.textContent = '';

  if (lbl.favored === 'w') {
    if (appState.flipped) {
      labelTop.textContent = lbl.text;
      labelTop.className = 'cc-eval-label is-top on-light';
    } else {
      labelBottom.textContent = lbl.text;
      labelBottom.className = 'cc-eval-label is-bottom on-light';
    }
  } else {
    if (appState.flipped) {
      labelBottom.textContent = lbl.text;
      labelBottom.className = 'cc-eval-label is-bottom on-dark';
    } else {
      labelTop.textContent = lbl.text;
      labelTop.className = 'cc-eval-label is-top on-dark';
    }
  }
}

export function bindBoardOverlays(): void {
  el('fog-reveal-btn')?.addEventListener('click', () => {
    appState.fogRevealReady = true;
    syncBoardOverlays();
  });

  el('confirm-ok-btn')?.addEventListener('click', () => {
    const m = appState.pendingConfirmMove;
    appState.pendingConfirmMove = null;
    syncBoardOverlays();
    if (m) hooks.commitMove(m);
  });

  el('confirm-cancel-btn')?.addEventListener('click', () => {
    appState.pendingConfirmMove = null;
    appState.selected = null;
    appState.legalForSelected = [];
    syncBoardOverlays();
    renderBoard();
  });
}
