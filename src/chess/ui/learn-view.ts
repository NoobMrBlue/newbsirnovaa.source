import { ChessRules } from '../chess-rules';
import { DRILLS_LIBRARY } from '../data/drills';
import type { DrillEntry } from '../data/drills';
import { CHESS_LESSONS } from '../data/lessons';
import { OPENING_DIRECTORY } from '../data/openings-book';
import { GLOSSARY_TERMS, RULES_CHAPTERS } from '../data/reference';
import {
  applySoloCapture,
  parseSoloBoard,
  SOLO_CHESS_PUZZLES,
  soloMoveToUCI,
} from '../data/solo-chess';
import { evalEngine } from '../engine';
import { UI_ICONS } from '../icons';
import { AVATAR_COACH } from '../pieces';
import { markDrillCompleted, markLessonCompleted, markSoloCompleted, recordVisionScore } from '../storage';
import { sound } from '../sound';
import {
  applySettingsToDom,
  appState,
  clearVisionTimer,
  escapeHtml,
  formatClock,
  hooks,
  setVisionTimer,
  showToast,
  uciToSquares,
} from '../state';
import { launchOpeningLineInPlay, playMoveSound, startGameFromSetup } from './play-view';
import type { Move, RouteId } from '../types';

const FILES = 'abcdefgh';
const RANKS = '87654321';

// =========================================================
// LESSONS
// =========================================================
export function enterLessonsRoute(): void {
  appState.mode = 'lesson';
  appState.variant = 'standard';
  appState.editorMode = false;
  if (!appState.activeLessonId) {
    loadLessonStep(CHESS_LESSONS[0].id, 0);
  } else {
    loadLessonStep(appState.activeLessonId, appState.lessonStepIdx);
  }
}

function loadLessonStep(lessonId: string, stepIdx: number): void {
  const les = CHESS_LESSONS.find((l) => l.id === lessonId) || CHESS_LESSONS[0];
  const step = les.steps[stepIdx] || les.steps[0];
  appState.activeLessonId = les.id;
  appState.lessonStepIdx = stepIdx;
  appState.lessonPlyOffset = 0;
  appState.lessonSolvedStep = false;
  appState.lessonFailedStep = false;
  appState.lessonHintShown = false;

  appState.game.loadFEN(step.fen, 'standard');
  appState.userColor = appState.game.turn;
  appState.flipped = appState.userColor === 'b';
  appState.active = true;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.viewIdx = -1;
  appState.hintUci = null;

  applySettingsToDom();
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
}

export function handleLessonAttempt(move: Move): void {
  const les = CHESS_LESSONS.find((l) => l.id === appState.activeLessonId);
  if (!les || appState.lessonSolvedStep) return;
  const step = les.steps[appState.lessonStepIdx];
  const playedUci = appState.game.moveToUCI(move, false);
  const expected = step.solutionUcis[appState.lessonPlyOffset];

  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;

  let ok = playedUci === expected;
  if (!ok && step.acceptAnyMate) {
    const c = appState.game.clone();
    const cm = c.uciToMove(playedUci);
    if (cm) {
      c.makeMove(cm);
      const out = c.getOutcome();
      if (out.over && out.reason === 'Checkmate') ok = true;
    }
  }

  if (ok) {
    appState.lessonFailedStep = false;
    const e = appState.game.makeMove(move);
    e.classification = 'best';
    playMoveSound(move, e.san, false);
    appState.lessonPlyOffset++;

    const out = appState.game.getOutcome();
    if (appState.lessonPlyOffset >= step.solutionUcis.length || (step.acceptAnyMate && out.over)) {
      appState.lessonSolvedStep = true;
      appState.active = false;
      sound.gameEnd();
      if (appState.lessonStepIdx === les.steps.length - 1) {
        appState.stats = markLessonCompleted(appState.stats, les.id);
      }
      hooks.renderBoard();
      hooks.syncPanel();
      return;
    }

    hooks.renderBoard();
    hooks.syncPanel();

    const reply = step.solutionUcis[appState.lessonPlyOffset];
    window.setTimeout(() => {
      const rm = appState.game.uciToMove(reply);
      if (rm) {
        const re = appState.game.makeMove(rm);
        playMoveSound(rm, re.san, true);
        appState.lessonPlyOffset++;
        hooks.renderBoard();
        hooks.syncPanel();
      }
    }, 360);
  } else {
    appState.lessonFailedStep = true;
    sound.illegal();
    hooks.renderBoard();
    hooks.syncPanel();
  }
}

export function renderLessonsPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.learn;
  elTitle.textContent = 'Interactive Lessons';

  const les = CHESS_LESSONS.find((l) => l.id === appState.activeLessonId) || CHESS_LESSONS[0];
  const step = les.steps[appState.lessonStepIdx] || les.steps[0];
  const coachTxt = appState.lessonSolvedStep
    ? step.successText
    : appState.lessonFailedStep
    ? 'Not quite — check your piece targets or use a Hint.'
    : appState.lessonHintShown
    ? step.hint
    : step.coachPrompt;

  elBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        <div class="cc-coach-text">${escapeHtml(coachTxt)}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-puzzle-meta">
        <div>
          <div style="font-size:13.5px;font-weight:700;color:#fff;">Lesson ${les.number}: ${escapeHtml(les.title)}</div>
          <div style="font-size:11.5px;color:#9e9d9a;">Step ${appState.lessonStepIdx + 1}/${les.steps.length} · ${escapeHtml(step.title)}</div>
        </div>
        <span class="cc-pill">${les.tier}</span>
      </div>

      ${(['Beginner', 'Intermediate', 'Advanced'] as const)
        .map(
          (tier) => `
        <div class="cc-card">
          <div class="cc-section-label">${tier}</div>
          <div style="display:flex;flex-direction:column;gap:4px;">
            ${CHESS_LESSONS.filter((x) => x.tier === tier)
              .map((l) => {
                const done = appState.stats.completedLessons.includes(l.id);
                return `
                  <button type="button" class="cc-lesson-row ${l.id === les.id ? 'is-active' : ''}" data-pick-lesson="${l.id}">
                    <span>${l.number}. ${escapeHtml(l.title)}</span>
                    <span class="cc-lesson-check">${done ? UI_ICONS.check : ''}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <button type="button" class="cc-btn-secondary" id="les-hint-btn">${UI_ICONS.hint}<span>Hint</span></button>
        <button type="button" class="cc-btn-secondary" id="les-reset-btn">${UI_ICONS.undo}<span>Reset</span></button>
      </div>
      <button type="button" class="cc-btn-primary" id="les-next-btn" style="height:42px;font-size:14.5px;">
        ${appState.lessonStepIdx < les.steps.length - 1 ? 'Next Exercise' : 'Next Lesson'}
      </button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-pick-lesson]').forEach((b) => {
    b.addEventListener('click', () => loadLessonStep(b.dataset.pickLesson!, 0));
  });

  document.getElementById('les-hint-btn')?.addEventListener('click', () => {
    appState.lessonHintShown = true;
    const uci = step.solutionUcis[appState.lessonPlyOffset];
    if (uci) appState.hintUci = uci;
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('les-reset-btn')?.addEventListener('click', () => loadLessonStep(les.id, appState.lessonStepIdx));
  document.getElementById('les-next-btn')?.addEventListener('click', () => {
    if (appState.lessonStepIdx < les.steps.length - 1) {
      loadLessonStep(les.id, appState.lessonStepIdx + 1);
    } else {
      const idx = CHESS_LESSONS.findIndex((x) => x.id === les.id);
      const nextLes = CHESS_LESSONS[(idx + 1) % CHESS_LESSONS.length];
      loadLessonStep(nextLes.id, 0);
    }
  });
}

// =========================================================
// PRACTICE DRILLS & ENDGAMES
// =========================================================
export function enterDrillsRoute(route: RouteId): void {
  appState.mode = 'drill';
  appState.editorMode = false;
  const defaultId = route === 'train-endgames' ? 'dr-lucena' : 'dr-kq-mate';
  const target = DRILLS_LIBRARY.find((d) => d.id === appState.activeDrillId) || DRILLS_LIBRARY.find((d) => d.id === defaultId) || DRILLS_LIBRARY[0];
  launchDrill(target);
}

function launchDrill(drill: DrillEntry): void {
  appState.activeDrillId = drill.id;
  appState.variant = 'standard';
  appState.elo = drill.botElo;
  appState.playAs = drill.userColor;
  appState.timeControlId = 'untimed';
  startGameFromSetup(drill.fen);
}

export function renderPracticePanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = appState.route === 'train-endgames' ? UI_ICONS.endgames : UI_ICONS.practice;
  elTitle.textContent = appState.route === 'train-endgames' ? 'Endgames Trainer' : 'Practice & Drills';

  const drill = DRILLS_LIBRARY.find((d) => d.id === appState.activeDrillId) || DRILLS_LIBRARY[0];
  if (!appState.active && appState.resultOutcome && appState.resultOutcome.reason !== 'Resignation') {
    const won =
      (drill.goal === 'win' && appState.resultOutcome.winner === drill.userColor) ||
      (drill.goal === 'draw' && appState.resultOutcome.winner === 'draw');
    if (won) {
      appState.stats = markDrillCompleted(appState.stats, drill.id);
    }
  }

  const cats: DrillEntry['category'][] =
    appState.route === 'train-endgames'
      ? ['Endgames', 'Basic Checkmates']
      : ['Basic Checkmates', 'Endgames', 'Tactics & Conversions', 'Master Games'];

  elBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        <div class="cc-coach-text"><strong>${escapeHtml(drill.title)}:</strong> ${escapeHtml(drill.hintNote)}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      ${cats
        .map(
          (cat) => `
        <div class="cc-card">
          <div class="cc-section-label">${cat}</div>
          <div style="display:flex;flex-direction:column;gap:4px;">
            ${DRILLS_LIBRARY.filter((d) => d.category === cat)
              .map((d) => {
                const done = appState.stats.completedDrills.includes(d.id);
                return `
                  <button type="button" class="cc-lesson-row ${d.id === drill.id ? 'is-active' : ''}" data-pick-drill="${d.id}">
                    <span>${escapeHtml(d.title)} <small style="color:#8b8987;">(${d.botElo})</small></span>
                    <span class="cc-lesson-check">${done ? UI_ICONS.check : ''}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="cc-btn-secondary" id="dr-reset-btn">${UI_ICONS.retry}<span>Restart Drill</span></button>
        <button type="button" class="cc-btn-secondary" id="dr-hint-btn">${UI_ICONS.hint}<span>Engine Hint</span></button>
      </div>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-pick-drill]').forEach((b) => {
    b.addEventListener('click', () => {
      const target = DRILLS_LIBRARY.find((d) => d.id === b.dataset.pickDrill);
      if (target) launchDrill(target);
    });
  });

  document.getElementById('dr-reset-btn')?.addEventListener('click', () => launchDrill(drill));
  document.getElementById('dr-hint-btn')?.addEventListener('click', async () => {
    const uci = await evalEngine.getHint(appState.game.toFEN(), false);
    if (uci) {
      appState.hintUci = uci;
      hooks.renderBoard();
    }
  });
}

// =========================================================
// VISION (COORDINATE & MOVE TRAINER)
// =========================================================
export function enterVisionRoute(): void {
  clearVisionTimer();
  appState.mode = 'vision';
  appState.variant = 'standard';
  appState.editorMode = false;
  appState.visionActive = false;
  appState.visionFinished = false;
  appState.visionTargetPrompt = '';
  appState.visionTargetSquare = null;
  appState.visionFlash = null;
  appState.game.reset('standard');
  appState.flipped = appState.visionColorMode === 'b';
  applySettingsToDom();
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
}

function nextVisionTarget(): void {
  const c = Math.floor(Math.random() * 8);
  const r = Math.floor(Math.random() * 8);
  const alg = FILES[c] + RANKS[r];
  appState.visionTargetSquare = { r, c };

  const piecePrefixes = ['', 'N', 'B', 'R', 'Q'];
  const useMove =
    appState.visionMode === 'moves' ||
    (appState.visionMode === 'both' && Math.random() < 0.5);
  const prefix = useMove ? piecePrefixes[Math.floor(Math.random() * piecePrefixes.length)] : '';
  appState.visionTargetPrompt = `${prefix}${alg}`;

  if (appState.visionColorMode === 'random') {
    appState.flipped = Math.random() < 0.5;
  } else {
    appState.flipped = appState.visionColorMode === 'b';
  }
  hooks.renderBoard();
}

function startVisionSession(): void {
  clearVisionTimer();
  appState.visionActive = true;
  appState.visionFinished = false;
  appState.visionScore = 0;
  appState.visionTotal = 0;
  appState.visionTimeMs = 30000;
  nextVisionTarget();

  let last = performance.now();
  setVisionTimer(() => {
    if (!appState.visionActive) {
      clearVisionTimer();
      return;
    }
    const now = performance.now();
    appState.visionTimeMs = Math.max(0, appState.visionTimeMs - (now - last));
    last = now;
    const tEl = document.getElementById('vision-timer-val');
    if (tEl) tEl.textContent = `${(appState.visionTimeMs / 1000).toFixed(1)}s`;
    if (appState.visionTimeMs <= 0) {
      clearVisionTimer();
      appState.visionActive = false;
      appState.visionFinished = true;
      appState.visionTargetPrompt = '';
      appState.stats = recordVisionScore(appState.stats, appState.visionMode, appState.visionScore);
      sound.gameEnd();
      hooks.renderBoard();
      hooks.syncPanel();
    }
  }, 100);

  sound.gameStart();
  hooks.syncPanel();
}

export function handleVisionSquareClick(r: number, c: number): void {
  if (!appState.visionActive || !appState.visionTargetSquare) return;
  const hit = appState.visionTargetSquare.r === r && appState.visionTargetSquare.c === c;
  appState.visionTotal++;
  if (hit) {
    appState.visionScore++;
    sound.moveSelf();
  } else {
    sound.illegal();
  }
  appState.visionFlash = { sq: { r, c }, ok: hit };
  nextVisionTarget();
  hooks.syncPanel();

  window.setTimeout(() => {
    appState.visionFlash = null;
    hooks.renderBoard();
  }, 180);
}

export function renderVisionPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.vision;
  elTitle.textContent = 'Vision Trainer';

  const best =
    appState.visionMode === 'coords'
      ? appState.stats.visionBestCoords
      : appState.visionMode === 'moves'
      ? appState.stats.visionBestMoves
      : appState.stats.visionBestBoth;

  const acc = appState.visionTotal > 0 ? Math.round((appState.visionScore / appState.visionTotal) * 100) : 100;

  elBody.innerHTML = `
    <div class="cc-panel-scroll">
      <div class="cc-acc-grid">
        <div class="cc-acc-card">
          <div class="cc-section-label">Score</div>
          <div class="cc-acc-val is-white" id="vision-score-val">${appState.visionScore}</div>
          <div class="cc-acc-est">Accuracy: ${acc}%</div>
        </div>
        <div class="cc-acc-card">
          <div class="cc-section-label">${appState.visionActive ? 'Time Left' : 'Best Score'}</div>
          <div class="cc-acc-val is-black" id="vision-timer-val" style="border-color:#81b64c;">
            ${appState.visionActive ? `${(appState.visionTimeMs / 1000).toFixed(1)}s` : best}
          </div>
          <div class="cc-acc-est">Mode: ${appState.visionMode}</div>
        </div>
      </div>

      <div class="cc-card" style="display:flex;flex-direction:column;gap:10px;">
        <div>
          <div class="cc-section-label">Training Mode</div>
          <div class="cc-mode-tabs-3">
            ${(
              [
                ['coords', 'Coordinates'],
                ['moves', 'Moves'],
                ['both', 'Both'],
              ] as const
            )
              .map(
                ([m, lbl]) => `
              <button type="button" class="cc-mode-tab ${appState.visionMode === m ? 'is-active' : ''}" data-vmode="${m}">${lbl}</button>
            `
              )
              .join('')}
          </div>
        </div>

        <div>
          <div class="cc-section-label">Board Perspective</div>
          <div class="cc-mode-tabs-3">
            ${(
              [
                ['w', 'White'],
                ['b', 'Black'],
                ['random', 'Random'],
              ] as const
            )
              .map(
                ([cm, lbl]) => `
              <button type="button" class="cc-mode-tab ${appState.visionColorMode === cm ? 'is-active' : ''}" data-vcol="${cm}">${lbl}</button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="cc-toggle-row">
          <span>Show Board Coordinates</span>
          <button type="button" class="cc-switch ${appState.visionShowCoords ? 'is-on' : ''}" id="vis-coords-toggle"></button>
        </div>
      </div>

      <div class="cc-card" style="font-size:12.5px;color:#c7c6c2;line-height:1.45;">
        Click as many highlighted coordinates on the chessboard as you can within 30 seconds!
      </div>
    </div>

    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="vis-start-btn">
        ${appState.visionActive ? 'Restart 30s Sprint' : 'Start Vision Sprint'}
      </button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-vmode]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.visionMode = b.dataset.vmode as typeof appState.visionMode;
      hooks.syncPanel();
    });
  });

  elBody.querySelectorAll<HTMLButtonElement>('[data-vcol]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.visionColorMode = b.dataset.vcol as typeof appState.visionColorMode;
      appState.flipped = appState.visionColorMode === 'b';
      hooks.renderBoard();
      hooks.syncPanel();
    });
  });

  document.getElementById('vis-coords-toggle')?.addEventListener('click', () => {
    appState.visionShowCoords = !appState.visionShowCoords;
    applySettingsToDom();
    hooks.syncPanel();
  });

  document.getElementById('vis-start-btn')?.addEventListener('click', startVisionSession);
}

// =========================================================
// SOLO CHESS
// =========================================================
export function enterSoloChessRoute(idx = appState.soloIdx): void {
  appState.mode = 'solo';
  appState.variant = 'standard';
  appState.editorMode = false;
  appState.soloIdx = Math.max(0, Math.min(SOLO_CHESS_PUZZLES.length - 1, idx));
  const puz = SOLO_CHESS_PUZZLES[appState.soloIdx];
  appState.soloPieces = parseSoloBoard(puz.boardFen);
  appState.soloHistory = [];
  appState.soloSolved = false;
  appState.soloHintMove = null;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.flipped = false;
  appState.hintUci = null;

  applySettingsToDom();
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
}

export function handleSoloSquareClick(r: number, c: number): void {
  if (!appState.selected || appState.soloSolved) return;
  const from = appState.selected;
  const next = applySoloCapture(appState.soloPieces, from, { r, c });
  if (!next) return;

  appState.soloHistory.push(appState.soloPieces.map((p) => ({ ...p })));
  appState.soloPieces = next;
  appState.selected = null;
  appState.hintUci = null;
  sound.capture();

  if (appState.soloPieces.length === 1) {
    appState.soloSolved = true;
    sound.gameEnd();
    const puz = SOLO_CHESS_PUZZLES[appState.soloIdx];
    appState.stats = markSoloCompleted(appState.stats, puz.id);
    showToast(`Solo Chess Level ${puz.level} solved!`);
  }

  hooks.renderBoard();
  hooks.syncPanel();
}

export function renderSoloPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.solo;
  elTitle.textContent = 'Solo Chess';

  const puz = SOLO_CHESS_PUZZLES[appState.soloIdx];

  elBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${AVATAR_COACH}</div>
      <div class="cc-speech-bubble">
        <div class="cc-coach-text">
          ${
            appState.soloSolved
              ? `Solved Level ${puz.level}! Ready for the next challenge.`
              : `Every move must capture a piece. Each piece has <strong>2 moves max</strong>, Kings cannot be captured, and 1 piece must remain!`
          }
        </div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-puzzle-meta">
        <div>
          <div style="font-size:14px;font-weight:700;color:#fff;">Level ${puz.level} / ${SOLO_CHESS_PUZZLES.length}</div>
          <div style="font-size:12px;color:#9e9d9a;">Tier: ${puz.tier} · ${appState.soloPieces.length} pieces left</div>
        </div>
        <span class="cc-pill is-green">${appState.stats.completedSolo.length}/20</span>
      </div>

      <div class="cc-solo-levels-grid">
        ${SOLO_CHESS_PUZZLES.map((s, idx) => {
          const done = appState.stats.completedSolo.includes(s.id);
          return `
            <button type="button" class="cc-solo-lvl-btn ${idx === appState.soloIdx ? 'is-active' : ''} ${done ? 'is-done' : ''}" data-solo-lvl="${idx}">
              ${s.level}
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="cc-panel-footer">
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;">
        <button type="button" class="cc-btn-secondary" id="solo-undo">${UI_ICONS.undo}<span>Undo</span></button>
        <button type="button" class="cc-btn-secondary" id="solo-reset">${UI_ICONS.retry}<span>Reset</span></button>
        <button type="button" class="cc-btn-secondary" id="solo-hint">${UI_ICONS.hint}<span>Hint</span></button>
      </div>
      <button type="button" class="cc-btn-primary" id="solo-next" style="height:42px;font-size:14.5px;">Next Level</button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-solo-lvl]').forEach((b) => {
    b.addEventListener('click', () => enterSoloChessRoute(Number(b.dataset.soloLvl)));
  });

  document.getElementById('solo-undo')?.addEventListener('click', () => {
    const prev = appState.soloHistory.pop();
    if (!prev) return;
    appState.soloPieces = prev;
    appState.soloSolved = false;
    appState.selected = null;
    appState.hintUci = null;
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('solo-reset')?.addEventListener('click', () => enterSoloChessRoute(appState.soloIdx));

  document.getElementById('solo-hint')?.addEventListener('click', () => {
    // Find first legal capture matching solution if history matches prefix, or find any valid capture
    const stepIdx = appState.soloHistory.length;
    const expectedUci = puz.solutionUcis[stepIdx];
    const rProbe = new ChessRules();
    if (expectedUci && soloMoveToUCI({ r: 0, c: 0 }, { r: 0, c: 0 }).length === 4) {
      void rProbe;
      const sqs = uciToSquares(expectedUci);
      if (sqs && appState.soloPieces.some((p) => p.r === sqs.from.r && p.c === sqs.from.c)) {
        appState.hintUci = expectedUci;
        hooks.renderBoard();
        return;
      }
    }
    showToast('Reset level to replay the optimal capture chain.');
  });

  document.getElementById('solo-next')?.addEventListener('click', () => {
    enterSoloChessRoute((appState.soloIdx + 1) % SOLO_CHESS_PUZZLES.length);
  });
}

// =========================================================
// FULL-PAGE VIEWS: OPENINGS DIRECTORY & RULES/GLOSSARY
// =========================================================
let openingsFilterGroup: 'All' | '1. e4' | '1. d4' | 'Other' = 'All';
let openingsSearch = '';
let rulesTab: 'rules' | 'glossary' = 'rules';
let glossarySearch = '';

export function renderOpeningsDirectoryPage(container: HTMLElement): void {
  const q = openingsSearch.trim().toLowerCase();
  const filtered = OPENING_DIRECTORY.filter((op) => {
    if (openingsFilterGroup !== 'All' && op.group !== openingsFilterGroup) return false;
    if (q && !op.name.toLowerCase().includes(q) && !op.eco.toLowerCase().includes(q)) return false;
    return true;
  });

  container.innerHTML = `
    <div class="cc-page-shell">
      <div class="cc-page-header">
        <div>
          <h1>Chess Openings Directory</h1>
          <p>Study major chess openings, win/draw/loss frequencies, and practice directly against Stockfish 19 or open in Analysis.</p>
        </div>
        <div class="cc-page-filters">
          <input type="search" class="cc-input" id="op-search-inp" placeholder="Search opening or ECO (e.g. Sicilian, B90)..." value="${escapeHtml(openingsSearch)}" style="min-width:240px;" />
        </div>
      </div>

      <div class="cc-filter-pills">
        ${(['All', '1. e4', '1. d4', 'Other'] as const)
          .map(
            (g) => `
          <button type="button" class="cc-chip ${openingsFilterGroup === g ? 'is-active' : ''}" data-op-group="${g}">${g}</button>
        `
          )
          .join('')}
      </div>

      <div class="cc-openings-grid">
        ${filtered
          .map(
            (op) => `
          <div class="cc-opening-fullcard">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <h3 style="margin:0;font-size:15px;color:#fff;">${escapeHtml(op.name)}</h3>
              <span class="cc-opening-eco">${op.eco}</span>
            </div>
            <div style="font-size:12px;color:#a3d160;font-family:monospace;">${escapeHtml(op.moves.join(' '))}</div>
            <p style="margin:0;font-size:12.5px;color:#b8b6b2;line-height:1.4;">${escapeHtml(op.description)}</p>
            <div class="cc-wdl-bar">
              <div style="width:${op.w}%;background:#ffffff;"></div>
              <div style="width:${op.d}%;background:#7c7a77;"></div>
              <div style="width:${op.b}%;background:#181715;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px;color:#8b8987;font-weight:700;">
              <span>White ${op.w}%</span><span>Draw ${op.d}%</span><span>Black ${op.b}%</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto;">
              <button type="button" class="cc-btn-primary cc-btn-sm" data-op-play="${escapeHtml(op.eco + '|' + op.name)}">Play Line</button>
              <button type="button" class="cc-btn-secondary cc-btn-sm" data-op-analyze="${escapeHtml(op.eco + '|' + op.name)}">Explore Moves</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  document.getElementById('op-search-inp')?.addEventListener('input', (ev) => {
    openingsSearch = (ev.target as HTMLInputElement).value;
    renderOpeningsDirectoryPage(container);
    const inp = document.getElementById('op-search-inp') as HTMLInputElement | null;
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  container.querySelectorAll<HTMLButtonElement>('[data-op-group]').forEach((b) => {
    b.addEventListener('click', () => {
      openingsFilterGroup = b.dataset.opGroup as typeof openingsFilterGroup;
      renderOpeningsDirectoryPage(container);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-op-play]').forEach((b) => {
    b.addEventListener('click', () => {
      const key = b.dataset.opPlay!;
      const op = OPENING_DIRECTORY.find((x) => `${x.eco}|${x.name}` === key);
      if (op) {
        hooks.navigateTo('play-bots');
        appState.mode = 'bot';
        appState.variant = 'standard';
        launchOpeningLineInPlay(op.moves);
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-op-analyze]').forEach((b) => {
    b.addEventListener('click', () => {
      const key = b.dataset.opAnalyze!;
      const op = OPENING_DIRECTORY.find((x) => `${x.eco}|${x.name}` === key);
      if (op) {
        const probe = new ChessRules();
        for (const san of op.moves) {
          const m = probe.sanToMove(san);
          if (m) probe.makeMove(m);
        }
        hooks.loadAnalysisPgn?.(probe.toPGN({ event: op.name }));
      }
    });
  });
}

export function renderRulesGlossaryPage(container: HTMLElement): void {
  const q = glossarySearch.trim().toLowerCase();
  const terms = GLOSSARY_TERMS.filter(
    (t) =>
      !q ||
      t.term.toLowerCase().includes(q) ||
      t.definition.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
  );

  container.innerHTML = `
    <div class="cc-page-shell">
      <div class="cc-page-header">
        <div>
          <h1>Chess Rules &amp; Terms Glossary</h1>
          <p>Complete FIDE chess rules guide and searchable reference of tactics, strategy, endgames, variants &amp; engine metrics.</p>
        </div>
        <div class="cc-filter-pills" style="margin:0;">
          <button type="button" class="cc-chip ${rulesTab === 'rules' ? 'is-active' : ''}" id="rtab-rules">How to Play</button>
          <button type="button" class="cc-chip ${rulesTab === 'glossary' ? 'is-active' : ''}" id="rtab-glossary">Glossary (${GLOSSARY_TERMS.length})</button>
        </div>
      </div>

      ${
        rulesTab === 'rules'
          ? `
        <div class="cc-rules-grid">
          ${RULES_CHAPTERS.map(
            (ch) => `
            <div class="cc-opening-fullcard">
              <h3 style="margin:0;font-size:16px;color:#fff;">${escapeHtml(ch.title)}</h3>
              <p style="margin:0;font-size:13px;color:#a3d160;">${escapeHtml(ch.summary)}</p>
              <ul class="cc-rules-list">
                ${ch.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
              </ul>
            </div>
          `
          ).join('')}
        </div>
      `
          : `
        <div style="margin-bottom:14px;">
          <input type="search" class="cc-input" id="glos-search-inp" placeholder="Filter chess terms (e.g. Zugzwang, Fork, Chess960)..." value="${escapeHtml(glossarySearch)}" style="max-width:420px;" />
        </div>
        <div class="cc-openings-grid">
          ${terms
            .map(
              (t) => `
            <div class="cc-opening-fullcard">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:15px;color:#fff;">${escapeHtml(t.term)}</strong>
                <span class="cc-pill">${t.category}</span>
              </div>
              <p style="margin:0;font-size:13px;color:#c7c6c2;line-height:1.45;">${escapeHtml(t.definition)}</p>
            </div>
          `
            )
            .join('')}
        </div>
      `
      }
    </div>
  `;

  document.getElementById('rtab-rules')?.addEventListener('click', () => {
    rulesTab = 'rules';
    renderRulesGlossaryPage(container);
  });
  document.getElementById('rtab-glossary')?.addEventListener('click', () => {
    rulesTab = 'glossary';
    renderRulesGlossaryPage(container);
  });
  document.getElementById('glos-search-inp')?.addEventListener('input', (ev) => {
    glossarySearch = (ev.target as HTMLInputElement).value;
    renderRulesGlossaryPage(container);
    const inp = document.getElementById('glos-search-inp') as HTMLInputElement | null;
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
}
