import { ChessRules } from '../chess-rules';
import {
  buildRushQueue,
  filterCustomPuzzles,
  formatPuzzleTheme,
  getDailyPuzzle,
  getRatedPuzzle,
  getSyncPuzzles,
  loadPuzzlesLibrary,
  PUZZLE_THEME_LABELS,
} from '../data/puzzles-loader';
import { CLASSIFICATION_META, UI_ICONS } from '../icons';
import { AVATAR_COACH } from '../pieces';
import { recordDailySolved, recordPuzzleOutcome, recordRushScore } from '../storage';
import { sound } from '../sound';
import {
  applySettingsToDom,
  appState,
  clearRushTimer,
  escapeHtml,
  formatClock,
  hooks,
  setRushTimer,
  showToast,
  uciToSquares,
} from '../state';
import { playMoveSound } from './play-view';
import type { Move, PuzzleData, RouteId } from '../types';

const recentRatedIds = new Set<string>();

function shiftDate(dateStr: string, deltaDays: number): string {
  const dt = new Date(`${dateStr}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function formatReadableDate(dateStr: string): string {
  const dt = new Date(`${dateStr}T12:00:00Z`);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export async function enterPuzzleRoute(route: RouteId): Promise<void> {
  clearRushTimer();
  appState.editorMode = false;
  appState.variation = null;
  appState.variant = 'standard';

  const list = await loadPuzzlesLibrary();

  if (route === 'puzzles-hub') {
    appState.mode = 'puzzle';
    appState.puzzleSubMode = 'rated';
    if (!appState.currentPuzzle) {
      loadPuzzleItem(getRatedPuzzle(list, appState.stats.puzzleRating, recentRatedIds), false);
    } else {
      applySettingsToDom();
      hooks.renderBoard();
      hooks.syncPlayerBars();
      hooks.syncPanel();
    }
    return;
  }

  if (route === 'puzzles-rated') {
    appState.mode = 'puzzle';
    appState.puzzleSubMode = 'rated';
    const puz = getRatedPuzzle(list, appState.stats.puzzleRating, recentRatedIds);
    loadPuzzleItem(puz, true);
    return;
  }

  if (route === 'puzzles-daily') {
    appState.mode = 'daily';
    appState.puzzleSubMode = 'daily';
    appState.dailyHearts = 5;
    const puz = getDailyPuzzle(list, appState.dailyDateStr);
    loadPuzzleItem(puz, true);
    return;
  }

  if (route === 'puzzles-rush') {
    appState.mode = 'rush';
    appState.puzzleSubMode = 'rush';
    appState.rushActive = false;
    appState.rushFinished = false;
    appState.rushStrikes = 0;
    appState.rushScore = 0;
    appState.rushResults = [];
    appState.rushInspectIdx = null;
    appState.active = false;
    appState.game.reset();
    appState.flipped = false;
    applySettingsToDom();
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncPanel();
    return;
  }

  if (route === 'puzzles-custom') {
    appState.mode = 'puzzle';
    appState.puzzleSubMode = 'custom';
    appState.customSessionCount = 0;
    appState.customSessionCorrect = 0;
    applyCustomFilterAndLoad(list, true);
  }
}

function applyCustomFilterAndLoad(list: PuzzleData[], loadFirst: boolean): void {
  const f = appState.customFilter;
  const filtered = filterCustomPuzzles(list, {
    themes: f.themes,
    minRating: f.minRating,
    maxRating: f.maxRating,
    include: f.include,
    failedIds: appState.stats.failedPuzzleIds,
    solvedIds: appState.stats.solvedPuzzleIds,
  });
  appState.customQueue = filtered.length ? filtered : list.slice(0, 40);
  if (loadFirst && appState.customQueue.length > 0) {
    const pick = appState.customQueue[Math.floor(Math.random() * appState.customQueue.length)];
    loadPuzzleItem(pick, true);
  }
}

export function loadPuzzleItem(puz: PuzzleData, animateSetup = true): void {
  appState.currentPuzzle = puz;
  appState.puzzleStep = 0;
  appState.puzzleSolved = false;
  appState.puzzleFailed = false;
  appState.puzzleHintLevel = 0;
  appState.puzzleSetupPending = false;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.viewIdx = -1;
  appState.hintUci = null;
  appState.arrows = [];
  appState.markedSquares.clear();

  // If puzzle includes pre-blunder setupMove, start from setupFen briefly then animate opponent setupMove
  if (animateSetup && puz.setupFen && puz.setupMove && puz.setupFen !== puz.fen) {
    appState.game.loadFEN(puz.setupFen);
    const moverAfter = new ChessRules(puz.fen).turn;
    appState.userColor = moverAfter;
    appState.flipped = moverAfter === 'b';
    appState.active = false;
    appState.puzzleSetupPending = true;

    applySettingsToDom();
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncPanel();

    const targetId = puz.id;
    window.setTimeout(() => {
      if (appState.currentPuzzle?.id !== targetId) return;
      const m = appState.game.uciToMove(puz.setupMove!);
      if (m) {
        const entry = appState.game.makeMove(m);
        playMoveSound(m, entry.san, true);
      } else {
        appState.game.loadFEN(puz.fen);
      }
      appState.puzzleSetupPending = false;
      appState.active = true;
      hooks.renderBoard();
      hooks.syncPlayerBars();
      hooks.syncPanel();
    }, 320);
  } else {
    appState.game.loadFEN(puz.fen);
    appState.userColor = appState.game.turn;
    appState.flipped = appState.userColor === 'b';
    appState.active = true;

    applySettingsToDom();
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncPanel();
  }
}

export function handlePuzzleAttempt(move: Move): void {
  const puz = appState.currentPuzzle;
  if (!puz || appState.puzzleSetupPending || !appState.active) return;

  const expectedUci = puz.moves[appState.puzzleStep];
  const playedUci = appState.game.moveToUCI(move, false);

  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;

  // Also accept any legal immediate checkmate if puzzle is on its final move (or marked mateIn1)
  let accepted = playedUci === expectedUci;
  if (!accepted) {
    const clone = appState.game.clone();
    const cm = clone.uciToMove(playedUci);
    if (cm) {
      clone.makeMove(cm);
      const out = clone.getOutcome();
      if (out.over && out.reason === 'Checkmate') {
        accepted = true;
      }
    }
  }

  if (accepted) {
    appState.puzzleFailed = false;
    const entry = appState.game.makeMove(move);
    entry.classification = 'best';
    playMoveSound(move, entry.san, false);
    appState.puzzleStep++;

    const outcome = appState.game.getOutcome();
    const isFinished = appState.puzzleStep >= puz.moves.length || (outcome.over && outcome.reason === 'Checkmate');

    if (isFinished) {
      onPuzzleSolved(puz);
      return;
    }

    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncPanel();

    const replyUci = puz.moves[appState.puzzleStep];
    const targetId = puz.id;
    window.setTimeout(() => {
      if (appState.currentPuzzle?.id !== targetId) return;
      const replyMove = appState.game.uciToMove(replyUci);
      if (replyMove) {
        const rep = appState.game.makeMove(replyMove);
        playMoveSound(replyMove, rep.san, true);
        appState.puzzleStep++;
        hooks.renderBoard();
        hooks.syncPlayerBars();
        hooks.syncPanel();
      }
    }, 360);
  } else {
    onPuzzleMissed(puz);
  }
}

function onPuzzleSolved(puz: PuzzleData): void {
  appState.puzzleSolved = true;
  appState.active = false;
  sound.gameEnd();

  if (appState.mode === 'rush' && appState.rushActive) {
    appState.rushScore++;
    appState.rushResults.push({ puzzle: puz, passed: true });
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncPanel();
    window.setTimeout(() => {
      if (appState.mode === 'rush' && appState.rushActive) {
        advanceRushPuzzle();
      }
    }, 520);
    return;
  }

  if (appState.mode === 'daily') {
    appState.stats = recordDailySolved(appState.stats, appState.dailyDateStr);
  } else {
    recentRatedIds.add(puz.id);
    if (recentRatedIds.size > 40) {
      const first = recentRatedIds.values().next().value;
      if (first) recentRatedIds.delete(first);
    }
    const alreadyTriedFail = appState.puzzleFailed;
    appState.stats = recordPuzzleOutcome(appState.stats, puz.id, puz.rating, !alreadyTriedFail);
    if (appState.puzzleSubMode === 'custom') {
      appState.customSessionCount++;
      if (!alreadyTriedFail) appState.customSessionCorrect++;
    }
  }

  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
}

function onPuzzleMissed(puz: PuzzleData): void {
  sound.illegal();

  if (appState.mode === 'rush' && appState.rushActive) {
    appState.rushStrikes++;
    appState.rushResults.push({ puzzle: puz, passed: false });
    if (appState.rushStrikes >= 3) {
      endRushRun('3 Strikes');
      return;
    }
    hooks.renderBoard();
    hooks.syncPanel();
    window.setTimeout(() => {
      if (appState.mode === 'rush' && appState.rushActive) {
        advanceRushPuzzle();
      }
    }, 520);
    return;
  }

  if (appState.mode === 'daily') {
    appState.dailyHearts = Math.max(0, appState.dailyHearts - 1);
  } else if (!appState.puzzleFailed) {
    appState.stats = recordPuzzleOutcome(appState.stats, puz.id, puz.rating, false);
  }
  appState.puzzleFailed = true;
  hooks.renderBoard();
  hooks.syncPanel();
}

function startRushRun(): void {
  const list = getSyncPuzzles();
  appState.rushQueue = buildRushQueue(list);
  appState.rushIdx = 0;
  appState.rushActive = true;
  appState.rushFinished = false;
  appState.rushStrikes = 0;
  appState.rushScore = 0;
  appState.rushResults = [];
  appState.rushInspectIdx = null;
  appState.rushTimeMs =
    appState.rushMode === '3min' ? 180000 : appState.rushMode === '5min' ? 300000 : 0;

  clearRushTimer();
  if (appState.rushMode !== 'survival') {
    let lastTick = performance.now();
    setRushTimer(() => {
      if (!appState.rushActive) {
        clearRushTimer();
        return;
      }
      const now = performance.now();
      const dt = now - lastTick;
      lastTick = now;
      appState.rushTimeMs = Math.max(0, appState.rushTimeMs - dt);
      const clkEl = document.getElementById('rush-timer-display');
      if (clkEl) clkEl.textContent = formatClock(appState.rushTimeMs);
      if (appState.rushTimeMs <= 0) {
        endRushRun('Time Expired');
      }
    }, 100);
  }

  sound.gameStart();
  loadPuzzleItem(appState.rushQueue[0], false);
}

function advanceRushPuzzle(): void {
  appState.rushIdx++;
  if (appState.rushIdx >= appState.rushQueue.length) {
    endRushRun('Completed Set');
    return;
  }
  loadPuzzleItem(appState.rushQueue[appState.rushIdx], false);
}

function endRushRun(reason: string): void {
  clearRushTimer();
  appState.rushActive = false;
  appState.rushFinished = true;
  appState.active = false;
  sound.gameEnd();
  appState.stats = recordRushScore(appState.stats, appState.rushMode, appState.rushScore);
  showToast(`Puzzle Rush ended (${reason}): Score ${appState.rushScore}`);
  hooks.renderBoard();
  hooks.syncPanel();
}

export function renderPuzzlesPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  if (appState.route === 'puzzles-hub') {
    renderPuzzlesHubPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'puzzles-daily') {
    renderDailyPuzzlePanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'puzzles-rush') {
    renderPuzzleRushPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'puzzles-custom') {
    renderCustomPuzzlesPanel(elTitleIcon, elTitle, elBody);
  } else {
    renderRatedPuzzlePanel(elTitleIcon, elTitle, elBody);
  }
}

function renderPuzzlesHubPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.puzzles;
  elTitle.textContent = 'Puzzles';

  const s = appState.stats;
  const items: { route: RouteId; title: string; sub: string; icon: keyof typeof UI_ICONS }[] = [
    { route: 'puzzles-rated', title: 'Solve Rated Puzzles', sub: `Rating ${s.puzzleRating} · Streak ${s.puzzleStreak}`, icon: 'puzzles' },
    { route: 'puzzles-daily', title: 'Daily Puzzle', sub: 'Today’s featured tactic with 5 life hearts', icon: 'daily' },
    { route: 'puzzles-rush', title: 'Puzzle Rush', sub: `Best Today: ${s.rushTodayBest} · 3 min / 5 min / Survival`, icon: 'rush' },
    { route: 'puzzles-custom', title: 'Custom Puzzles', sub: 'Pick exact tactical themes & rating range', icon: 'customPuzzles' },
    { route: 'more-solo', title: 'Solo Chess', sub: 'Capture pieces until 1 remains standing', icon: 'solo' },
  ];

  elBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        <div class="cc-coach-text">Sharpen your tactical pattern recognition! Your puzzle rating is <strong>${s.puzzleRating}</strong>.</div>
      </div>
    </div>
    <div class="cc-panel-scroll">
      <div class="cc-hub-list">
        ${items
          .map(
            (i) => `
          <button type="button" class="cc-hub-card" data-puz-route="${i.route}">
            <span class="cc-hub-icon">${UI_ICONS[i.icon]}</span>
            <span class="cc-hub-text">
              <span class="cc-hub-title">${escapeHtml(i.title)}</span>
              <span class="cc-hub-sub">${escapeHtml(i.sub)}</span>
            </span>
          </button>
        `
          )
          .join('')}
      </div>
    </div>
    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="puz-hub-start">Solve Puzzles</button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-puz-route]').forEach((b) => {
    b.addEventListener('click', () => hooks.navigateTo(b.dataset.puzRoute as RouteId));
  });
  document.getElementById('puz-hub-start')?.addEventListener('click', () => hooks.navigateTo('puzzles-rated'));
}

function renderRatedPuzzlePanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.puzzles;
  elTitle.textContent = 'Puzzles';

  const puz = appState.currentPuzzle || getSyncPuzzles()[0];
  const turnLabel = appState.game.turn === 'w' ? 'White to move' : 'Black to move';

  let bubbleMsg = `${turnLabel} — ${formatPuzzleTheme(puz.theme)}.`;
  let cls: 'best' | 'mistake' | null = null;
  if (appState.puzzleSolved) {
    cls = 'best';
    bubbleMsg = `Solved! Ready for the next puzzle.`;
  } else if (appState.puzzleFailed) {
    cls = 'mistake';
    bubbleMsg = `Not the winning line. Look closer and try another move!`;
  } else if (appState.puzzleHintLevel > 0) {
    bubbleMsg = puz.hint || `Focus on the highlighted piece — find the forcing capture or check.`;
  }

  const clsMeta = cls ? CLASSIFICATION_META[cls] : null;
  const themeLabel = formatPuzzleTheme(puz.theme);

  elBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        ${
          clsMeta
            ? `<div class="cc-coach-badge-line" style="color:${clsMeta.color}">
                <span class="cc-coach-badge-icon">${clsMeta.badgeSvg}</span>
                <span>${appState.puzzleSolved ? 'Puzzle Solved' : 'Try Again'}</span>
              </div>`
            : ''
        }
        <div class="cc-coach-text">${escapeHtml(bubbleMsg)}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-puzzle-meta">
        <div>
          <div style="font-size:14px;font-weight:700;color:#ffffff;">${escapeHtml(puz.title || themeLabel)}</div>
          <div style="font-size:12px;color:#9e9d9a;margin-top:2px;">Puzzle Elo ${puz.rating} · ${turnLabel}</div>
        </div>
        <div style="text-align:right;">
          <div class="cc-puzzle-rating">${appState.stats.puzzleRating}</div>
          <div style="font-size:11px;font-weight:700;color:#81b64c;">Streak: ${appState.stats.puzzleStreak}</div>
        </div>
      </div>

      <div class="cc-tag-row">
        ${(puz.themes || [puz.theme])
          .slice(0, 4)
          .map((t) => `<span class="cc-pill">${escapeHtml(formatPuzzleTheme(t))}</span>`)
          .join('')}
      </div>

      ${
        appState.puzzleSolved
          ? `
        <button type="button" class="cc-btn-secondary" id="puz-analyze-btn" style="width:100%;">
          ${UI_ICONS.analysis}
          <span>Analyze Position in Analysis Board</span>
        </button>
      `
          : ''
      }
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <button type="button" class="cc-btn-secondary" id="puz-hint-btn">${UI_ICONS.hint}<span>Hint</span></button>
        <button type="button" class="cc-btn-secondary" id="puz-retry-btn">${UI_ICONS.undo}<span>Reset</span></button>
      </div>
      <button type="button" class="cc-btn-primary" id="puz-next-btn" style="height:44px;font-size:15px;">Next Puzzle</button>
    </div>
  `;

  bindCommonPuzzleButtons(puz, () => {
    const list = getSyncPuzzles();
    loadPuzzleItem(getRatedPuzzle(list, appState.stats.puzzleRating, recentRatedIds), true);
  });
}

function renderDailyPuzzlePanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.daily;
  elTitle.textContent = 'Daily Puzzle';

  const puz = appState.currentPuzzle || getDailyPuzzle(getSyncPuzzles(), appState.dailyDateStr);
  const alreadySolved = appState.stats.dailySolvedDates.includes(appState.dailyDateStr);
  const turnLabel = appState.game.turn === 'w' ? 'White to move' : 'Black to move';

  let bubble = `${turnLabel}. How would you play in a real game?`;
  if (appState.puzzleSolved) bubble = `Solved! Daily puzzle streak updated.`;
  else if (appState.puzzleFailed) bubble = `Look closer — find the tactical refutation!`;

  const heartsHtml = Array.from({ length: 5 }, (_, idx) =>
    `<span class="cc-heart-icon">${idx < appState.dailyHearts ? UI_ICONS.heart : UI_ICONS.heartLost}</span>`
  ).join('');

  elBody.innerHTML = `
    <div class="cc-daily-datebar">
      <button type="button" class="cc-icon-mini" id="daily-prev" title="Previous Day">${UI_ICONS.prev}</button>
      <span class="cc-daily-date-label">${escapeHtml(formatReadableDate(appState.dailyDateStr))}</span>
      <button type="button" class="cc-icon-mini" id="daily-next" title="Next Day">${UI_ICONS.next}</button>
    </div>

    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        <div class="cc-coach-text">${escapeHtml(bubble)}</div>
      </div>
    </div>

    <div class="cc-hearts-row">
      ${heartsHtml}
      ${alreadySolved ? `<span class="cc-pill is-green" style="margin-left:auto;">Solved</span>` : ''}
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-puzzle-meta">
        <div>
          <div style="font-size:13.5px;font-weight:700;color:#fff;">${escapeHtml(formatPuzzleTheme(puz.theme))}</div>
          <div style="font-size:11.5px;color:#9e9d9a;margin-top:2px;">Rating ${puz.rating} · Daily Days Solved: ${appState.stats.dailySolvedDates.length}</div>
        </div>
      </div>

      ${
        appState.puzzleSolved
          ? `<button type="button" class="cc-btn-secondary" id="puz-analyze-btn" style="width:100%;">${UI_ICONS.analysis}<span>Analyze Position</span></button>`
          : ''
      }
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="cc-btn-secondary" id="puz-hint-btn">${UI_ICONS.hint}<span>Hint</span></button>
        <button type="button" class="cc-btn-secondary" id="puz-retry-btn">${UI_ICONS.undo}<span>Reset</span></button>
      </div>
    </div>
  `;

  document.getElementById('daily-prev')?.addEventListener('click', () => {
    appState.dailyDateStr = shiftDate(appState.dailyDateStr, -1);
    appState.dailyHearts = 5;
    loadPuzzleItem(getDailyPuzzle(getSyncPuzzles(), appState.dailyDateStr), true);
  });

  document.getElementById('daily-next')?.addEventListener('click', () => {
    appState.dailyDateStr = shiftDate(appState.dailyDateStr, 1);
    appState.dailyHearts = 5;
    loadPuzzleItem(getDailyPuzzle(getSyncPuzzles(), appState.dailyDateStr), true);
  });

  bindCommonPuzzleButtons(puz, () => loadPuzzleItem(puz, true));
}

function renderPuzzleRushPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.rush;
  elTitle.textContent = 'Puzzle Rush';

  if (appState.rushActive) {
    const strikesHtml = [0, 1, 2]
      .map((i) => `<span class="cc-strike-box ${i < appState.rushStrikes ? 'is-hit' : ''}">${i < appState.rushStrikes ? UI_ICONS.strike : ''}</span>`)
      .join('');

    const tilesHtml = appState.rushResults
      .slice(-24)
      .map(
        (r) => `<span class="cc-rush-tile ${r.passed ? 'is-pass' : 'is-fail'}">${r.passed ? UI_ICONS.check : UI_ICONS.strike}</span>`
      )
      .join('');

    elBody.innerHTML = `
      <div class="cc-rush-hud">
        <div class="cc-rush-score">${appState.rushScore}</div>
        <div class="cc-rush-timer" id="rush-timer-display">${appState.rushMode === 'survival' ? 'Survival' : formatClock(appState.rushTimeMs)}</div>
        <div class="cc-rush-strikes">${strikesHtml}</div>
      </div>

      <div class="cc-panel-scroll">
        <div class="cc-card" style="font-size:12.5px;color:#c7c6c2;">
          ${appState.game.turn === 'w' ? 'White to move' : 'Black to move'} · Puzzle #${appState.rushIdx + 1} (${appState.currentPuzzle?.rating || 800})
        </div>
        <div class="cc-rush-tiles">${tilesHtml}</div>
      </div>

      <div class="cc-panel-footer">
        <button type="button" class="cc-btn-secondary" id="rush-quit-btn" style="width:100%;">End Run</button>
      </div>
    `;

    document.getElementById('rush-quit-btn')?.addEventListener('click', () => endRushRun('Ended Early'));
    return;
  }

  const s = appState.stats;
  const bestForMode =
    appState.rushMode === '3min' ? s.rushBest3 : appState.rushMode === '5min' ? s.rushBest5 : s.rushBestSurvival;

  elBody.innerHTML = `
    <div class="cc-rush-scorecards">
      <div class="cc-acc-card">
        <div class="cc-section-label">Best Today</div>
        <div class="cc-acc-val is-white">${s.rushTodayBest}</div>
      </div>
      <div class="cc-acc-card">
        <div class="cc-section-label">Top Score (${appState.rushMode})</div>
        <div class="cc-acc-val is-black" style="border-color:#81b64c;">${bestForMode}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-mode-tabs-3">
        ${(['3min', '5min', 'survival'] as const)
          .map(
            (m) => `
          <button type="button" class="cc-mode-tab ${appState.rushMode === m ? 'is-active' : ''}" data-rush-mode="${m}">
            <span>${m === '3min' ? '3 min' : m === '5min' ? '5 min' : 'Survival'}</span>
          </button>
        `
          )
          .join('')}
      </div>

      <div class="cc-card" style="font-size:12.5px;color:#c7c6c2;line-height:1.45;">
        Solve escalating puzzles before the timer runs out or you get <strong>3 strikes</strong>.
      </div>

      ${
        appState.rushFinished
          ? `
        <div class="cc-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-size:14px;font-weight:800;color:#fff;">Last Run: ${appState.rushScore} Solved</span>
            <span style="font-size:11px;color:#9e9d9a;">Click any tile to inspect</span>
          </div>
          <div class="cc-rush-tiles">
            ${appState.rushResults
              .map(
                (r, idx) => `
              <button type="button" class="cc-rush-tile ${r.passed ? 'is-pass' : 'is-fail'} ${appState.rushInspectIdx === idx ? 'is-selected' : ''}" data-inspect-rush="${idx}" title="#${idx + 1} (${r.puzzle.rating})">
                ${r.passed ? UI_ICONS.check : UI_ICONS.strike}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }
    </div>

    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="rush-play-btn">Play Puzzle Rush</button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-rush-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.rushMode = b.dataset.rushMode as typeof appState.rushMode;
      hooks.syncPanel();
    });
  });

  elBody.querySelectorAll<HTMLButtonElement>('[data-inspect-rush]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.inspectRush);
      const item = appState.rushResults[idx];
      if (!item) return;
      appState.rushInspectIdx = idx;
      loadPuzzleItem(item.puzzle, false);
      appState.active = false;
      appState.hintUci = item.puzzle.moves[0];
      hooks.renderBoard();
      hooks.syncPanel();
    });
  });

  document.getElementById('rush-play-btn')?.addEventListener('click', startRushRun);
}

function renderCustomPuzzlesPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.customPuzzles;
  elTitle.textContent = 'Custom Puzzles';

  const puz = appState.currentPuzzle || getSyncPuzzles()[0];
  const themeKeys = Object.keys(PUZZLE_THEME_LABELS);

  elBody.innerHTML = `
    <div class="cc-panel-scroll">
      <div class="cc-card">
        <div class="cc-section-label">Include &amp; Rating Range</div>
        <div class="cc-mode-tabs-3" style="margin-bottom:8px;">
          ${(['all', 'failed', 'unsolved'] as const)
            .map(
              (inc) => `
            <button type="button" class="cc-mode-tab ${appState.customFilter.include === inc ? 'is-active' : ''}" data-cinc="${inc}" style="text-transform:capitalize;">${inc}</button>
          `
            )
            .join('')}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div>
            <span style="font-size:11px;color:#9e9d9a;">Min Elo</span>
            <input type="number" class="cc-input" id="cust-min" min="400" max="2500" step="50" value="${appState.customFilter.minRating}" />
          </div>
          <div>
            <span style="font-size:11px;color:#9e9d9a;">Max Elo</span>
            <input type="number" class="cc-input" id="cust-max" min="400" max="2600" step="50" value="${appState.customFilter.maxRating}" />
          </div>
        </div>
      </div>

      <div class="cc-card">
        <div class="cc-section-label">Themes (${appState.customFilter.themes.length || 'All'})</div>
        <div class="cc-theme-chips">
          ${themeKeys
            .slice(0, 14)
            .map(
              (k) => `
            <button type="button" class="cc-chip ${appState.customFilter.themes.includes(k) ? 'is-active' : ''}" data-ctheme="${k}">${escapeHtml(PUZZLE_THEME_LABELS[k])}</button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="cc-puzzle-meta">
        <div>
          <div style="font-size:13px;font-weight:700;color:#fff;">${escapeHtml(formatPuzzleTheme(puz.theme))} (${puz.rating})</div>
          <div style="font-size:11px;color:#9e9d9a;">${appState.game.turn === 'w' ? 'White to move' : 'Black to move'} · Pool: ${appState.customQueue.length}</div>
        </div>
        <div style="text-align:right;font-size:12px;font-weight:700;color:#81b64c;">
          Score: ${appState.customSessionCorrect}/${appState.customSessionCount}
        </div>
      </div>
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <button type="button" class="cc-btn-secondary" id="puz-hint-btn">${UI_ICONS.hint}<span>Hint</span></button>
        <button type="button" class="cc-btn-secondary" id="puz-retry-btn">${UI_ICONS.undo}<span>Reset</span></button>
      </div>
      <button type="button" class="cc-btn-primary" id="puz-next-btn">Next Matching Puzzle</button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-cinc]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.customFilter.include = b.dataset.cinc as typeof appState.customFilter.include;
      applyCustomFilterAndLoad(getSyncPuzzles(), true);
    });
  });

  elBody.querySelectorAll<HTMLButtonElement>('[data-ctheme]').forEach((b) => {
    b.addEventListener('click', () => {
      const th = b.dataset.ctheme!;
      const idx = appState.customFilter.themes.indexOf(th);
      if (idx >= 0) appState.customFilter.themes.splice(idx, 1);
      else appState.customFilter.themes.push(th);
      applyCustomFilterAndLoad(getSyncPuzzles(), true);
    });
  });

  document.getElementById('cust-min')?.addEventListener('change', (ev) => {
    appState.customFilter.minRating = Number((ev.target as HTMLInputElement).value) || 400;
    applyCustomFilterAndLoad(getSyncPuzzles(), true);
  });
  document.getElementById('cust-max')?.addEventListener('change', (ev) => {
    appState.customFilter.maxRating = Number((ev.target as HTMLInputElement).value) || 2500;
    applyCustomFilterAndLoad(getSyncPuzzles(), true);
  });

  bindCommonPuzzleButtons(puz, () => {
    const q = appState.customQueue.length ? appState.customQueue : getSyncPuzzles();
    loadPuzzleItem(q[Math.floor(Math.random() * q.length)], true);
  });
}

function bindCommonPuzzleButtons(puz: PuzzleData, nextFn: () => void): void {
  document.getElementById('puz-hint-btn')?.addEventListener('click', () => {
    const targetUci = puz.moves[appState.puzzleStep];
    if (!targetUci) return;
    appState.puzzleHintLevel++;
    if (appState.puzzleHintLevel === 1) {
      const sq = uciToSquares(targetUci);
      if (sq) {
        appState.selected = sq.from;
        appState.legalForSelected = appState.game.legalMovesFrom(sq.from.r, sq.from.c);
      }
    } else {
      appState.hintUci = targetUci;
    }
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('puz-retry-btn')?.addEventListener('click', () => loadPuzzleItem(puz, true));
  document.getElementById('puz-next-btn')?.addEventListener('click', nextFn);
  document.getElementById('puz-analyze-btn')?.addEventListener('click', () => {
    hooks.loadAnalysisFen?.(puz.fen);
  });
}
