import { ChessRules, START_FEN } from '../chess-rules';
import { detectOpeningRich, getExplorerMoves, loadOpeningBook } from '../data/openings-book';
import { evalEngine } from '../engine';
import {
  CLASSIFICATION_ORDER,
  classifyPlayedMove,
  computeCAPS,
  evalToWhiteEP,
  formatSignedEval,
  generateCoachComment,
} from '../evaluator';
import { CLASSIFICATION_META, UI_ICONS } from '../icons';
import { AVATAR_COACH, FIGURINE_SVG, renderPieceImg } from '../pieces';
import {
  applySettingsToDom,
  appState,
  escapeHtml,
  getTerminalEval,
  hooks,
  persistSettings,
  showToast,
} from '../state';
import { flipBoard, jumpToPly, launchOpeningLineInPlay, playMoveSound, startGameFromSetup, stepHistory } from './play-view';
import type { Color, Move, PieceCode } from '../types';

function renderSanWithFigurine(san: string): string {
  const first = san[0];
  if (first === 'K' || first === 'Q' || first === 'R' || first === 'B' || first === 'N') {
    return `${FIGURINE_SVG[first]}<span>${escapeHtml(san.slice(1))}</span>`;
  }
  return `<span>${escapeHtml(san)}</span>`;
}

export function enterAnalysisRoute(tab: typeof appState.analysisTab = 'analysis'): void {
  loadOpeningBook();
  appState.mode = 'analysis';
  appState.reviewNames = null;
  appState.active = true;
  appState.analysisTab = tab;
  appState.editorMode = tab === 'setup';
  if (tab === 'setup') {
    syncEditorFromCurrentBoard();
  }
  applySettingsToDom();
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncClocks();
  hooks.syncEvalBar();
  hooks.syncPanel();
  if (!appState.editorMode) {
    runAnalysisSearchForCurrentView();
  }
}

export function enterReviewRoute(): void {
  appState.mode = 'analysis';
  appState.editorMode = false;
  appState.variation = null;
  appState.active = false;
  applySettingsToDom();
  if (appState.game.history.length > 0) {
    appState.viewIdx = 0;
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncEvalBar();
    hooks.syncPanel();
    runFullGameReview();
  } else {
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncEvalBar();
    hooks.syncPanel();
  }
}

export function getAnalysisViewedFEN(): string {
  if (appState.variation && appState.variation.moves.length > 0) {
    const v = appState.variation;
    return v.moves[Math.max(0, Math.min(v.moves.length - 1, v.cursor))].fenAfter;
  }
  const h = appState.game.history;
  if (appState.viewIdx === -2) return appState.game.initialFEN;
  if (appState.viewIdx >= 0 && appState.viewIdx < h.length - 1) return h[appState.viewIdx].fenAfter;
  return appState.game.toFEN();
}

export async function runAnalysisSearchForCurrentView(): Promise<void> {
  if (appState.editorMode || !appState.analysisEnabled || appState.route !== 'train-analysis') return;
  const fen = getAnalysisViewedFEN();
  const is960 = appState.variant === 'chess960';
  const token = ++appState.analysisToken;
  appState.threatUci = null;

  const term = getTerminalEval(fen, appState.variant);
  if (term) {
    appState.latestEval = term;
    appState.analysisLines = [];
    hooks.syncEvalBar();
    hooks.syncPanel();
    return;
  }

  const res = await evalEngine.analyzeMultiPV(fen, {
    multipv: appState.settings.analysisMultiPV,
    depth: appState.settings.analysisDepth,
    movetime: 950,
    chess960: is960,
    onLines: (lines, score) => {
      if (token !== appState.analysisToken || appState.route !== 'train-analysis') return;
      appState.analysisLines = lines;
      appState.latestEval = score;
      hooks.syncEvalBar();
      hooks.renderBoard();
      updateAnalysisLinesDomOnly();
    },
  });

  if (token !== appState.analysisToken || appState.route !== 'train-analysis') return;
  if (res) {
    appState.analysisLines = res.candidates;
    appState.latestEval = res.evalScore;
    hooks.syncEvalBar();
    hooks.renderBoard();
    updateAnalysisLinesDomOnly();
  }

  if (appState.settings.showThreatArrow) {
    const threat = await evalEngine.analyzeThreat(fen, is960);
    if (token === appState.analysisToken && appState.route === 'train-analysis') {
      appState.threatUci = threat;
      hooks.renderBoard();
    }
  }
}

export function handleAnalysisBranchMove(move: Move): void {
  const isMainEnd =
    !appState.variation &&
    (appState.viewIdx === -1 || appState.viewIdx === appState.game.history.length - 1);

  if (isMainEnd) {
    commitAnalysisMainMove(move);
    return;
  }

  // Create or extend branch variation cleanly without mutating main line
  if (!appState.variation) {
    const baseFen =
      appState.viewIdx === -2
        ? appState.game.initialFEN
        : appState.viewIdx >= 0 && appState.viewIdx < appState.game.history.length
        ? appState.game.history[appState.viewIdx].fenAfter
        : appState.game.toFEN();
    appState.variation = {
      anchorIdx: appState.viewIdx,
      baseFen,
      moves: [],
      cursor: -1,
    };
  }

  const v = appState.variation;
  // Truncate ahead of cursor inside variation if diverging again
  v.moves = v.moves.slice(0, v.cursor + 1);
  const startFen = v.moves.length ? v.moves[v.moves.length - 1].fenAfter : v.baseFen;
  const r = new ChessRules(startFen, appState.variant);
  const uci = r.moveToUCI(move, appState.variant === 'chess960');
  const m = r.uciToMove(uci);
  if (!m) return;

  const entry = r.makeMove(m);
  playMoveSound(m, entry.san, false);
  v.moves.push({
    san: entry.san,
    uci: entry.uci,
    fenAfter: entry.fenAfter,
    boardAfter: entry.boardAfter,
  });
  v.cursor = v.moves.length - 1;

  appState.selected = null;
  appState.legalForSelected = [];
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
  runAnalysisSearchForCurrentView();
}

export function commitAnalysisMainMove(move: Move): void {
  const entry = appState.game.makeMove(move);
  const op = detectOpeningRich(appState.game);
  entry.openingEco = op.eco;
  entry.openingName = op.name;
  playMoveSound(move, entry.san, false);
  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;
  appState.viewIdx = -1;
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
  runAnalysisSearchForCurrentView();
}

function updateAnalysisLinesDomOnly(): void {
  const box = document.getElementById('analysis-pv-list');
  const headInfo = document.getElementById('analysis-depth-label');
  if (headInfo) {
    const d = appState.latestEval?.depth || 0;
    headInfo.textContent = appState.analysisEnabled ? `depth=${d} | Stockfish 19 Lite` : 'Engine Paused';
  }
  if (!box) return;

  const fen = getAnalysisViewedFEN();
  const baseRules = new ChessRules(fen, appState.variant);

  box.innerHTML = appState.analysisLines.length
    ? appState.analysisLines
        .map((line) => {
          const scoreObj = { cp: line.cp, mate: line.mate, depth: line.depth };
          const scoreTxt = formatSignedEval(scoreObj);
          const whiteFav = (line.mate !== null ? line.mate > 0 : (line.cp ?? 0) >= 0);

          // Convert first 6 PV UCI moves to SAN
          const probe = baseRules.clone();
          const sans: string[] = [];
          for (const u of line.pv.slice(0, 6)) {
            const m = probe.uciToMove(u);
            if (!m) break;
            const prefix = probe.turn === 'w' ? `${probe.fullmoveNumber}. ` : sans.length === 0 ? `${probe.fullmoveNumber}... ` : '';
            const e = probe.makeMove(m);
            sans.push(`${prefix}${e.san}`);
          }

          return `
            <button type="button" class="cc-pv-row" data-play-pv="${escapeHtml(line.pv[0] || '')}">
              <span class="cc-pv-eval ${whiteFav ? 'is-pos' : 'is-neg'}">${escapeHtml(scoreTxt)}</span>
              <span class="cc-pv-moves">${escapeHtml(sans.join(' '))}</span>
            </button>
          `;
        })
        .join('')
    : `<div class="cc-pv-empty">${appState.analysisEnabled ? 'Calculating engine lines...' : 'Turn on Analysis to see Stockfish MultiPV lines.'}</div>`;

  box.querySelectorAll<HTMLButtonElement>('[data-play-pv]').forEach((b) => {
    b.addEventListener('click', () => {
      const uci = b.dataset.playPv;
      if (!uci) return;
      const r = new ChessRules(getAnalysisViewedFEN(), appState.variant);
      const m = r.uciToMove(uci);
      if (m) handleAnalysisBranchMove(m);
    });
  });
}

function syncEditorFromCurrentBoard(): void {
  const fen = getAnalysisViewedFEN();
  const r = new ChessRules(fen, appState.variant);
  appState.editorBoard = r.board.map((row) => [...row]);
  appState.editorTurn = r.turn;
  appState.editorCastling = { ...r.castling };
}

function buildEditorFEN(): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let str = '';
    for (let c = 0; c < 8; c++) {
      const p = appState.editorBoard[r][c];
      if (!p) empty++;
      else {
        if (empty) {
          str += String(empty);
          empty = 0;
        }
        str += p[0] === 'w' ? p[1].toUpperCase() : p[1].toLowerCase();
      }
    }
    if (empty) str += String(empty);
    rows.push(str);
  }
  let cast = '';
  if (appState.editorCastling.wK) cast += 'K';
  if (appState.editorCastling.wQ) cast += 'Q';
  if (appState.editorCastling.bK) cast += 'k';
  if (appState.editorCastling.bQ) cast += 'q';
  return `${rows.join('/')} ${appState.editorTurn} ${cast || '-'} - 0 1`;
}

export function handleEditorSquareClick(r: number, c: number): void {
  if (appState.editorTool === 'trash') {
    appState.editorBoard[r][c] = null;
  } else if (appState.editorTool === 'move') {
    if (!appState.selected) {
      if (appState.editorBoard[r][c]) appState.selected = { r, c };
    } else {
      const p = appState.editorBoard[appState.selected.r][appState.selected.c];
      appState.editorBoard[appState.selected.r][appState.selected.c] = null;
      appState.editorBoard[r][c] = p;
      appState.selected = null;
    }
  } else {
    appState.editorBoard[r][c] = appState.editorTool;
  }
  hooks.renderBoard();
  const fenInp = document.getElementById('editor-fen-input') as HTMLInputElement | null;
  if (fenInp) fenInp.value = buildEditorFEN();
}

export function renderAnalysisPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.analysis;
  elTitle.textContent = appState.editorMode ? 'Board Editor' : 'Analysis Board';

  const tabsHtml = `
    <div class="cc-ana-tabs">
      ${(['analysis', 'explore', 'setup', 'import'] as const)
        .map(
          (t) => `
        <button type="button" class="cc-ana-tab ${appState.analysisTab === t ? 'is-active' : ''}" data-ana-tab="${t}">
          ${t === 'analysis' ? 'Analysis' : t === 'explore' ? 'Explore' : t === 'setup' ? 'Editor' : 'Load'}
        </button>
      `
        )
        .join('')}
    </div>
  `;

  if (appState.analysisTab === 'setup') {
    renderEditorTab(elBody, tabsHtml);
  } else if (appState.analysisTab === 'explore') {
    renderExploreTab(elBody, tabsHtml);
  } else if (appState.analysisTab === 'import') {
    renderImportTab(elBody, tabsHtml);
  } else {
    renderMainAnalysisTab(elBody, tabsHtml);
  }

  elBody.querySelectorAll<HTMLButtonElement>('[data-ana-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      enterAnalysisRoute(b.dataset.anaTab as typeof appState.analysisTab);
    });
  });
}

function renderMainAnalysisTab(elBody: HTMLElement, tabsHtml: string): void {
  const h = appState.game.history;
  const activeIdx = appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;
  const opening = detectOpeningRich(new ChessRules(getAnalysisViewedFEN(), appState.variant));

  let movesHtml = '';
  if (!h.length) {
    movesHtml = `<div class="cc-moves-empty">Play moves on the board or click candidate lines below.</div>`;
  } else {
    for (let i = 0; i < h.length; i += 2) {
      const num = Math.floor(i / 2) + 1;
      const wE = h[i];
      const bE = h[i + 1];
      movesHtml += `
        <div class="cc-move-row ${num % 2 === 0 ? 'is-alt' : ''}">
          <span class="cc-move-num">${num}.</span>
          <button type="button" class="cc-move-cell ${!appState.variation && activeIdx === i ? 'is-active' : ''}" data-jump-idx="${i}">
            ${renderSanWithFigurine(wE.san)}
          </button>
          ${
            bE
              ? `<button type="button" class="cc-move-cell ${!appState.variation && activeIdx === i + 1 ? 'is-active' : ''}" data-jump-idx="${i + 1}">
                  ${renderSanWithFigurine(bE.san)}
                </button>`
              : '<span></span>'
          }
        </div>
      `;
    }
  }

  const branchHtml = appState.variation
    ? `
      <div class="cc-branch-box">
        <div class="cc-branch-head">
          <span>Variation Branch</span>
          <button type="button" class="cc-btn-secondary cc-btn-sm" id="branch-exit">Back to Mainline</button>
        </div>
        <div class="cc-branch-moves">
          ${appState.variation.moves
            .map(
              (m, idx) => `
            <button type="button" class="cc-branch-pill ${appState.variation!.cursor === idx ? 'is-active' : ''}" data-branch-jump="${idx}">
              ${escapeHtml(m.san)}
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `
    : '';

  elBody.innerHTML = `
    ${tabsHtml}
    <div class="cc-ana-engine-bar">
      <div class="cc-toggle-row" style="gap:8px;">
        <button type="button" class="cc-switch ${appState.analysisEnabled ? 'is-on' : ''}" id="ana-toggle-btn"></button>
        <span id="analysis-depth-label" style="font-size:11.5px;font-weight:700;color:#c7c6c2;">
          ${appState.analysisEnabled ? `depth=${appState.latestEval?.depth || 0} | Stockfish 19 Lite` : 'Engine Paused'}
        </span>
      </div>
      <div style="display:flex;gap:4px;">
        <button type="button" class="cc-icon-mini ${appState.settings.showBestArrow ? 'is-on' : ''}" id="ana-best-arrow" title="Suggestion Arrow">${UI_ICONS.hint}</button>
        <button type="button" class="cc-icon-mini ${appState.settings.showThreatArrow ? 'is-on' : ''}" id="ana-threat-arrow" title="Show Threats">${UI_ICONS.threat}</button>
        ${[1, 2, 3].map((n) => `<button type="button" class="cc-mini-num ${appState.settings.analysisMultiPV === n ? 'is-active' : ''}" data-pv-count="${n}">${n}</button>`).join('')}
      </div>
    </div>

    <div class="cc-pv-list" id="analysis-pv-list"></div>

    <div class="cc-opening-bar">
      <div class="cc-opening-name" title="${escapeHtml(opening.name)}">
        ${opening.eco ? `<span class="cc-opening-eco">${opening.eco}</span>` : ''}
        <span>${escapeHtml(opening.name)}</span>
      </div>
      <button type="button" class="cc-icon-mini" id="ana-share-btn" title="Share / FEN / PGN">${UI_ICONS.share}</button>
    </div>

    ${branchHtml}
    <div class="cc-moves-list" id="moves-scroll-list">${movesHtml}</div>

    <div class="cc-nav-controls">
      <button type="button" class="cc-step-btn" id="step-first">${UI_ICONS.first}</button>
      <button type="button" class="cc-step-btn" id="step-prev">${UI_ICONS.prev}</button>
      <button type="button" class="cc-step-btn" id="step-next">${UI_ICONS.next}</button>
      <button type="button" class="cc-step-btn" id="step-last">${UI_ICONS.last}</button>
      <button type="button" class="cc-step-btn" id="step-flip">${UI_ICONS.flip}</button>
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <button type="button" class="cc-btn-primary" id="ana-review-btn" style="height:38px;font-size:13.5px;">Game Review</button>
        <button type="button" class="cc-btn-secondary" id="ana-play-here" style="height:38px;">Play vs Bot</button>
      </div>
      <div class="cc-footer-sub">
        <button type="button" class="cc-text-link" id="ana-reset">${UI_ICONS.retry}<span>New Analysis</span></button>
        <button type="button" class="cc-text-link" id="ana-to-editor">${UI_ICONS.boardEditor}<span>Edit Position</span></button>
      </div>
    </div>
  `;

  updateAnalysisLinesDomOnly();

  document.getElementById('ana-toggle-btn')?.addEventListener('click', () => {
    appState.analysisEnabled = !appState.analysisEnabled;
    if (!appState.analysisEnabled) evalEngine.cancel();
    else runAnalysisSearchForCurrentView();
    hooks.syncPanel();
  });

  document.getElementById('ana-best-arrow')?.addEventListener('click', () => {
    appState.settings.showBestArrow = !appState.settings.showBestArrow;
    persistSettings();
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('ana-threat-arrow')?.addEventListener('click', () => {
    appState.settings.showThreatArrow = !appState.settings.showThreatArrow;
    persistSettings();
    runAnalysisSearchForCurrentView();
    hooks.renderBoard();
    hooks.syncPanel();
  });

  elBody.querySelectorAll<HTMLButtonElement>('[data-pv-count]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.analysisMultiPV = Number(b.dataset.pvCount) || 3;
      persistSettings();
      runAnalysisSearchForCurrentView();
      hooks.syncPanel();
    });
  });

  document.getElementById('branch-exit')?.addEventListener('click', () => {
    appState.variation = null;
    hooks.renderBoard();
    hooks.syncPanel();
    runAnalysisSearchForCurrentView();
  });

  elBody.querySelectorAll<HTMLButtonElement>('[data-branch-jump]').forEach((b) => {
    b.addEventListener('click', () => {
      if (appState.variation) {
        appState.variation.cursor = Number(b.dataset.branchJump);
        hooks.renderBoard();
        hooks.syncPanel();
        runAnalysisSearchForCurrentView();
      }
    });
  });

  elBody.querySelectorAll<HTMLButtonElement>('[data-jump-idx]').forEach((b) => {
    b.addEventListener('click', () => jumpToPly(Number(b.dataset.jumpIdx)));
  });

  document.getElementById('step-first')?.addEventListener('click', () => stepHistory('first'));
  document.getElementById('step-prev')?.addEventListener('click', () => stepHistory('prev'));
  document.getElementById('step-next')?.addEventListener('click', () => stepHistory('next'));
  document.getElementById('step-last')?.addEventListener('click', () => stepHistory('last'));
  document.getElementById('step-flip')?.addEventListener('click', flipBoard);
  document.getElementById('ana-share-btn')?.addEventListener('click', hooks.openShareModal);
  document.getElementById('ana-review-btn')?.addEventListener('click', () => hooks.navigateTo('train-review'));
  document.getElementById('ana-play-here')?.addEventListener('click', () => hooks.launchPositionVsBot?.(getAnalysisViewedFEN()));
  document.getElementById('ana-reset')?.addEventListener('click', () => {
    appState.variation = null;
    appState.variant = 'standard';
    appState.game.reset('standard');
    appState.viewIdx = -1;
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncPanel();
    runAnalysisSearchForCurrentView();
  });
  document.getElementById('ana-to-editor')?.addEventListener('click', () => enterAnalysisRoute('setup'));
}

function renderExploreTab(elBody: HTMLElement, tabsHtml: string): void {
  const fen = getAnalysisViewedFEN();
  const r = new ChessRules(fen, appState.variant);
  const opening = detectOpeningRich(r);
  const candidates = getExplorerMoves(r);

  elBody.innerHTML = `
    ${tabsHtml}
    <div class="cc-opening-bar">
      <div class="cc-opening-name">
        ${opening.eco ? `<span class="cc-opening-eco">${opening.eco}</span>` : ''}
        <span>${escapeHtml(opening.name)}</span>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div style="font-size:12px;color:#9e9d9a;">CC0 Opening Book (3,726 named lines). Click a move to play it on the board.</div>
      ${
        candidates.length === 0
          ? `<div class="cc-empty-card">Out of opening book at this position — switch to the Analysis tab for deep Stockfish calculation!</div>`
          : `<div class="cc-explorer-list">
              ${candidates
                .slice(0, 14)
                .map(
                  (c) => `
                <button type="button" class="cc-explorer-row" data-exp-uci="${c.uci}">
                  <span class="cc-explorer-san">${renderSanWithFigurine(c.san)}</span>
                  <span class="cc-explorer-name" title="${escapeHtml(c.name)}">${escapeHtml(c.name || opening.name)}</span>
                  <span class="cc-explorer-count">${c.continuations} lines</span>
                </button>
              `
                )
                .join('')}
            </div>`
      }
    </div>

    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="exp-play-from-here" style="height:40px;font-size:14px;">Practice Position vs Stockfish</button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-exp-uci]').forEach((b) => {
    b.addEventListener('click', () => {
      const uci = b.dataset.expUci!;
      const curRules = new ChessRules(getAnalysisViewedFEN(), appState.variant);
      const m = curRules.uciToMove(uci);
      if (m) handleAnalysisBranchMove(m);
    });
  });

  document.getElementById('exp-play-from-here')?.addEventListener('click', () => {
    hooks.launchPositionVsBot?.(getAnalysisViewedFEN());
  });
}

function renderEditorTab(elBody: HTMLElement, tabsHtml: string): void {
  const palettePieces: PieceCode[] = [
    'wK', 'wQ', 'wR', 'wB', 'wN', 'wP',
    'bK', 'bQ', 'bR', 'bB', 'bN', 'bP',
  ];
  const pSet = appState.settings.pieceSet;
  const fen = buildEditorFEN();

  elBody.innerHTML = `
    ${tabsHtml}
    <div class="cc-panel-scroll">
      <div class="cc-card">
        <div class="cc-section-label">Piece Palette</div>
        <div class="cc-editor-palette">
          <button type="button" class="cc-editor-tool ${appState.editorTool === 'move' ? 'is-active' : ''}" data-ed-tool="move" title="Move piece">Move</button>
          <button type="button" class="cc-editor-tool ${appState.editorTool === 'trash' ? 'is-active' : ''}" data-ed-tool="trash" title="Erase square">${UI_ICONS.trash}</button>
          ${palettePieces
            .map(
              (pc) => `
            <button type="button" class="cc-editor-tool ${appState.editorTool === pc ? 'is-active' : ''}" data-ed-tool="${pc}">
              ${renderPieceImg(pc, pSet)}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="cc-card" style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="cc-section-label" style="margin:0;">Side to Move</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="cc-tc-btn ${appState.editorTurn === 'w' ? 'is-active' : ''}" id="ed-turn-w">White</button>
            <button type="button" class="cc-tc-btn ${appState.editorTurn === 'b' ? 'is-active' : ''}" id="ed-turn-b">Black</button>
          </div>
        </div>

        <div class="cc-section-label" style="margin:2px 0 0;">Castling Rights</div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
          ${(
            [
              ['wK', 'W O-O'],
              ['wQ', 'W O-O-O'],
              ['bK', 'B O-O'],
              ['bQ', 'B O-O-O'],
            ] as const
          )
            .map(
              ([k, lbl]) => `
            <button type="button" class="cc-tc-btn ${appState.editorCastling[k] ? 'is-active' : ''}" data-ed-castle="${k}">${lbl}</button>
          `
            )
            .join('')}
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:4px;">
          <button type="button" class="cc-btn-secondary cc-btn-sm" id="ed-start-pos">Starting Pos</button>
          <button type="button" class="cc-btn-secondary cc-btn-sm" id="ed-clear-pos">Clear Board</button>
          <button type="button" class="cc-btn-secondary cc-btn-sm" id="ed-flip-pos">Flip</button>
        </div>
      </div>

      <div>
        <div class="cc-section-label">Position FEN</div>
        <input type="text" class="cc-input" id="editor-fen-input" value="${escapeHtml(fen)}" style="font-family:monospace;font-size:11.5px;" />
      </div>
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="cc-btn-primary" id="ed-load-analysis" style="height:40px;font-size:14px;">Analyze</button>
        <button type="button" class="cc-btn-secondary" id="ed-play-bot" style="height:40px;">Play vs Bot</button>
      </div>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-ed-tool]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.editorTool = b.dataset.edTool as typeof appState.editorTool;
      hooks.syncPanel();
    });
  });

  document.getElementById('ed-turn-w')?.addEventListener('click', () => {
    appState.editorTurn = 'w';
    hooks.syncPanel();
  });
  document.getElementById('ed-turn-b')?.addEventListener('click', () => {
    appState.editorTurn = 'b';
    hooks.syncPanel();
  });

  elBody.querySelectorAll<HTMLButtonElement>('[data-ed-castle]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.edCastle as keyof typeof appState.editorCastling;
      appState.editorCastling[k] = !appState.editorCastling[k];
      hooks.syncPanel();
    });
  });

  document.getElementById('ed-start-pos')?.addEventListener('click', () => {
    const r = new ChessRules(START_FEN);
    appState.editorBoard = r.board.map((row) => [...row]);
    appState.editorTurn = 'w';
    appState.editorCastling = { wK: true, wQ: true, bK: true, bQ: true };
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('ed-clear-pos')?.addEventListener('click', () => {
    appState.editorBoard = Array.from({ length: 8 }, () => new Array<PieceCode | null>(8).fill(null));
    appState.editorBoard[7][4] = 'wK';
    appState.editorBoard[0][4] = 'bK';
    appState.editorCastling = { wK: false, wQ: false, bK: false, bQ: false };
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('ed-flip-pos')?.addEventListener('click', flipBoard);

  const validateAndRun = (cb: (validFen: string) => void) => {
    const val = (document.getElementById('editor-fen-input') as HTMLInputElement).value.trim() || buildEditorFEN();
    const probe = new ChessRules();
    if (!probe.loadFEN(val)) {
      showToast('Invalid or illegal FEN: both Kings required and non-moving King cannot be in check.');
      return;
    }
    cb(val);
  };

  document.getElementById('ed-load-analysis')?.addEventListener('click', () => {
    validateAndRun((f) => hooks.loadAnalysisFen?.(f));
  });
  document.getElementById('ed-play-bot')?.addEventListener('click', () => {
    validateAndRun((f) => hooks.launchPositionVsBot?.(f));
  });
}

function renderImportTab(elBody: HTMLElement, tabsHtml: string): void {
  elBody.innerHTML = `
    ${tabsHtml}
    <div class="cc-panel-scroll">
      <div class="cc-card" style="display:flex;flex-direction:column;gap:8px;">
        <div class="cc-section-label">Paste PGN Game or FEN</div>
        <textarea class="cc-input" id="import-pgn-input" rows="8" placeholder="Paste Chess.com / Lichess PGN or a FEN string..." style="resize:vertical;font-family:monospace;font-size:12px;"></textarea>
        <label class="cc-btn-secondary" style="cursor:pointer;">
          ${UI_ICONS.upload}
          <span>Upload .pgn File</span>
          <input type="file" id="import-pgn-file" accept=".pgn,.txt" style="display:none;" />
        </label>
      </div>
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="cc-btn-primary" id="imp-load-analysis" style="height:40px;font-size:14px;">Load Analysis</button>
        <button type="button" class="cc-btn-secondary" id="imp-load-review" style="height:40px;">Game Review</button>
      </div>
    </div>
  `;

  document.getElementById('import-pgn-file')?.addEventListener('change', (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      const area = document.getElementById('import-pgn-input') as HTMLTextAreaElement | null;
      if (area) area.value = txt;
    });
  });

  const handleLoad = (goReview: boolean) => {
    const txt = (document.getElementById('import-pgn-input') as HTMLTextAreaElement).value.trim();
    if (!txt) {
      showToast('Paste a PGN or FEN first.');
      return;
    }
    const probe = new ChessRules();
    if (probe.loadFEN(txt)) {
      hooks.loadAnalysisFen?.(txt);
      showToast('FEN loaded.');
      return;
    }
    const res = probe.loadPGN(txt);
    if (!res.ok) {
      showToast(res.error || 'Could not parse input as PGN or FEN.');
      return;
    }
    if (goReview) hooks.loadReviewPgn?.(txt, { white: res.headers.White, black: res.headers.Black });
    else hooks.loadAnalysisPgn?.(txt);
  };

  document.getElementById('imp-load-analysis')?.addEventListener('click', () => handleLoad(false));
  document.getElementById('imp-load-review')?.addEventListener('click', () => handleLoad(true));
}

// =========================================================
// GAME REVIEW (CAPS, EVAL GRAPH, KEY MOMENTS, RETRY MISTAKE)
// =========================================================
export function renderReviewPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.review;
  elTitle.textContent = 'Game Review';

  const h = appState.game.history;
  if (!h.length) {
    elBody.innerHTML = `
      <div class="cc-panel-scroll" style="justify-content:center;text-align:center;color:#a8a6a1;">
        <p style="font-size:14px;font-weight:600;margin:0 0 12px;">Play a game or paste a PGN in Analysis to run Stockfish Game Review.</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="cc-btn-primary" id="review-to-play" style="height:40px;font-size:14px;">Play Game</button>
          <button type="button" class="cc-btn-secondary" id="review-to-import" style="height:40px;">Import PGN</button>
        </div>
      </div>
    `;
    document.getElementById('review-to-play')?.addEventListener('click', () => hooks.navigateTo('play-bots'));
    document.getElementById('review-to-import')?.addEventListener('click', () => enterAnalysisRoute('import'));
    return;
  }

  const caps = computeCAPS(h);
  const activeIdx = appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;
  const activeEntry = activeIdx >= 0 ? h[activeIdx] : null;
  const clsMeta = activeEntry?.classification ? CLASSIFICATION_META[activeEntry.classification] : null;
  const isCriticalSlip = Boolean(
    activeEntry?.classification &&
      ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(activeEntry.classification) &&
      activeEntry.bestMoveUci
  );

  const eps: number[] = [0.5];
  for (const e of h) {
    eps.push(e.evalAfter ? evalToWhiteEP(e.evalAfter) : 0.5);
  }
  const coords = eps.map((ep, idx) => {
    const x = eps.length > 1 ? (idx / (eps.length - 1)) * 300 : 150;
    const y = 76 - (ep * 68 + 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const cursorX = eps.length > 1 ? (((activeIdx + 1) / (eps.length - 1)) * 300).toFixed(1) : '0';

  const progressPct = appState.reviewTotal ? Math.round((appState.reviewProgress / appState.reviewTotal) * 100) : 100;

  elBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        ${
          clsMeta
            ? `<div class="cc-coach-badge-line" style="color:${clsMeta.color === '#f7c631' ? '#b88b00' : clsMeta.color}">
                <span class="cc-coach-badge-icon">${clsMeta.badgeSvg}</span>
                <span>${escapeHtml(activeEntry!.san)} is ${clsMeta.label}</span>
              </div>`
            : ''
        }
        <div class="cc-coach-text">${escapeHtml(
          activeEntry?.coachText || 'Step through each move to inspect accuracy and key moments.'
        )}</div>
        ${
          isCriticalSlip
            ? `<div style="display:flex;gap:6px;margin-top:8px;">
                <button type="button" class="cc-btn-primary" id="rev-retry-mistake" style="height:26px;font-size:11.5px;padding:0 10px;">Retry Mistake</button>
                <button type="button" class="cc-btn-secondary" id="rev-open-analysis" style="height:26px;font-size:11.5px;padding:0 10px;">Analyze</button>
              </div>`
            : ''
        }
      </div>
    </div>

    <div class="cc-panel-scroll">
      ${
        appState.reviewRunning
          ? `
        <div class="cc-review-progress">
          <div>Analyzing game with Stockfish 19 (${appState.reviewProgress} / ${appState.reviewTotal} moves)...</div>
          <div class="cc-progress-track"><div class="cc-progress-fill" style="width:${progressPct}%"></div></div>
        </div>
      `
          : ''
      }

      <div class="cc-eval-graph-box">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#9e9d9a;margin-bottom:5px;">
          <span>Evaluation Graph</span>
          <span>Move ${activeIdx >= 0 ? Math.floor(activeIdx / 2) + 1 : 0} (${formatSignedEval(activeEntry?.evalAfter)})</span>
        </div>
        <svg class="cc-eval-graph-svg" id="review-graph-svg" viewBox="0 0 300 76" preserveAspectRatio="none">
          <rect x="0" y="0" width="300" height="76" fill="#2b2926" />
          <line x1="0" y1="38" x2="300" y2="38" stroke="#55524d" stroke-width="1" stroke-dasharray="3,3" />
          <polygon points="0,76 ${coords.join(' ')} 300,76" fill="rgba(255,255,255,0.88)" />
          <polyline points="${coords.join(' ')}" fill="none" stroke="#81b64c" stroke-width="1.6" />
          <line x1="${cursorX}" y1="0" x2="${cursorX}" y2="76" stroke="#81b64c" stroke-width="2" />
        </svg>
      </div>

      <div class="cc-acc-grid">
        <div class="cc-acc-card">
          <div class="cc-section-label" style="margin-bottom:4px;">White Accuracy</div>
          <div class="cc-acc-val is-white">${caps.whiteAccuracy.toFixed(1)}</div>
          <div class="cc-acc-est">Est. Rating: ${caps.whiteEstRating}</div>
        </div>
        <div class="cc-acc-card">
          <div class="cc-section-label" style="margin-bottom:4px;">Black Accuracy</div>
          <div class="cc-acc-val is-black">${caps.blackAccuracy.toFixed(1)}</div>
          <div class="cc-acc-est">Est. Rating: ${caps.blackEstRating}</div>
        </div>
      </div>

      <div class="cc-cls-table">
        ${CLASSIFICATION_ORDER.map((k) => {
          const m = CLASSIFICATION_META[k];
          return `
            <div class="cc-cls-row">
              <span class="cc-cls-count-l">${caps.counts.w[k]}</span>
              <span class="cc-cls-mid">
                <span class="cc-cls-mid-badge">${m.badgeSvg}</span>
                <span>${m.label}</span>
              </span>
              <span class="cc-cls-count-r">${caps.counts.b[k]}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="cc-nav-controls">
      <button type="button" class="cc-step-btn" id="rev-first">${UI_ICONS.first}</button>
      <button type="button" class="cc-step-btn" id="rev-prev">${UI_ICONS.prev}</button>
      <button type="button" class="cc-step-btn" id="rev-next">${UI_ICONS.next}</button>
      <button type="button" class="cc-step-btn" id="rev-last">${UI_ICONS.last}</button>
      <button type="button" class="cc-step-btn" id="rev-flip">${UI_ICONS.flip}</button>
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="cc-btn-primary" id="rev-next-key" style="height:40px;font-size:14px;">Key Moment</button>
        <button type="button" class="cc-btn-secondary" id="rev-ana-btn" style="height:40px;">Analyze Board</button>
      </div>
    </div>
  `;

  const svg = document.getElementById('review-graph-svg');
  svg?.addEventListener('click', (ev) => {
    const rect = svg.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const idx = Math.min(h.length - 1, Math.max(0, Math.round(ratio * (h.length - 1))));
    jumpToPly(idx);
  });

  document.getElementById('rev-first')?.addEventListener('click', () => stepHistory('first'));
  document.getElementById('rev-prev')?.addEventListener('click', () => stepHistory('prev'));
  document.getElementById('rev-next')?.addEventListener('click', () => stepHistory('next'));
  document.getElementById('rev-last')?.addEventListener('click', () => stepHistory('last'));
  document.getElementById('rev-flip')?.addEventListener('click', flipBoard);

  document.getElementById('rev-next-key')?.addEventListener('click', () => {
    const cur = appState.viewIdx === -2 ? -1 : appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;
    const isKey = (cls?: string) => Boolean(cls && ['brilliant', 'great', 'miss', 'mistake', 'blunder'].includes(cls));
    let nextIdx = -1;
    for (let i = cur + 1; i < h.length; i++) {
      if (isKey(h[i].classification)) {
        nextIdx = i;
        break;
      }
    }
    if (nextIdx < 0) {
      for (let i = 0; i <= cur; i++) {
        if (isKey(h[i].classification)) {
          nextIdx = i;
          break;
        }
      }
    }
    jumpToPly(nextIdx >= 0 ? nextIdx : (cur + 1) % h.length);
  });

  document.getElementById('rev-ana-btn')?.addEventListener('click', () => hooks.navigateTo('train-analysis'));
  document.getElementById('rev-open-analysis')?.addEventListener('click', () => hooks.navigateTo('train-analysis'));
  document.getElementById('rev-retry-mistake')?.addEventListener('click', () => {
    if (!activeEntry) return;
    // Open the position BEFORE the mistake inside Analysis with Hint shown
    const beforeIdx = activeIdx - 1;
    enterAnalysisRoute('analysis');
    appState.viewIdx = beforeIdx < 0 ? -2 : beforeIdx;
    appState.hintUci = activeEntry.bestMoveUci || null;
    hooks.renderBoard();
    hooks.syncPanel();
    showToast(`Try finding ${activeEntry.bestMoveSan || 'the best move'} instead of ${activeEntry.san}!`);
  });
}

export async function runFullGameReview(): Promise<void> {
  if (appState.reviewRunning) return;
  const h = appState.game.history;
  const pending = h.filter((e) => !e.evalAfter || !e.evalBefore || !e.classification);
  if (!pending.length) {
    hooks.syncPanel();
    return;
  }

  evalEngine.cancel();
  appState.reviewRunning = true;
  appState.reviewProgress = 0;
  appState.reviewTotal = pending.length;
  hooks.syncPanel();

  for (let i = 0; i < h.length; i++) {
    if (appState.route !== 'train-review') break;
    const e = h[i];
    if (e.evalBefore && e.evalAfter && e.classification) continue;

    const rulesBefore = new ChessRules(e.fenBefore, appState.variant);
    if (!e.evalBefore) {
      const prevEval = i > 0 ? h[i - 1].evalAfter : null;
      e.evalBefore =
        prevEval ||
        (await evalEngine.analyzePosition(e.fenBefore, {
          depth: 12,
          movetime: 260,
          preempt: false,
          chess960: appState.variant === 'chess960',
        }));
    }
    if (!e.evalAfter) {
      e.evalAfter =
        getTerminalEval(e.fenAfter, appState.variant) ||
        (await evalEngine.analyzePosition(e.fenAfter, {
          depth: 12,
          movetime: 260,
          preempt: false,
          chess960: appState.variant === 'chess960',
        }));
    }
    if (e.evalBefore?.bestMove) {
      e.bestMoveUci = e.evalBefore.bestMove;
      const bm = rulesBefore.uciToMove(e.evalBefore.bestMove);
      if (bm) e.bestMoveSan = rulesBefore.toSAN(bm);
    }

    const cls = classifyPlayedMove({
      fenBefore: e.fenBefore,
      fenAfter: e.fenAfter,
      move: e.move,
      uci: e.uci,
      san: e.san,
      evalBefore: e.evalBefore || null,
      evalAfter: e.evalAfter || null,
      sanHistory: h.slice(0, i + 1).map((x) => x.san),
    });

    e.classification = cls.classification;
    e.epBefore = cls.epBefore;
    e.epAfter = cls.epAfter;
    e.epLoss = cls.epLoss;
    e.coachText = generateCoachComment({
      san: e.san,
      classification: cls.classification,
      move: e.move,
      bestMoveSan: e.bestMoveSan,
      openingName: e.openingName,
    });

    appState.reviewProgress++;
    hooks.syncPanel();
    hooks.syncEvalBar();
    hooks.renderBoard();
  }

  appState.reviewRunning = false;
  hooks.syncPanel();
  hooks.syncEvalBar();
  hooks.renderBoard();
}
