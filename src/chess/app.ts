import { ChessRules } from './chess-rules';
import { botEngine, evalEngine } from './engine';
import { UI_ICONS } from './icons';
import { sound } from './sound';
import {
  applySettingsToDom,
  appState,
  cancelEngines,
  hooks,
  isFullPageRoute,
  persistSettings,
  routeToNavSection,
  showToast,
  stopAllTimers,
} from './state';
import { renderArchivePage, renderStatsProfilePage } from './ui/archive-view';
import {
  enterAnalysisRoute,
  enterReviewRoute,
  handleAnalysisBranchMove,
  handleEditorSquareClick,
  renderAnalysisPanel,
  renderReviewPanel,
  runAnalysisSearchForCurrentView,
} from './ui/analysis-view';
import {
  bindBoardOverlays,
  initBoardGrid,
  renderBoard,
  syncClocks,
  syncEvalBar,
  syncPlayerBars,
} from './ui/board';
import { renderHomeDashboard } from './ui/home-view';
import {
  enterDrillsRoute,
  enterLessonsRoute,
  enterSoloChessRoute,
  enterVisionRoute,
  handleLessonAttempt,
  handleSoloSquareClick,
  handleVisionSquareClick,
  renderLessonsPanel,
  renderOpeningsDirectoryPage,
  renderPracticePanel,
  renderRulesGlossaryPage,
  renderSoloPanel,
  renderVisionPanel,
} from './ui/learn-view';
import { leaveOnline, openOnlineDialog, sendOnlineMove } from './online';
import { openCreditsModal, openSettingsModal, openShareModal } from './ui/modals';
import { hideFlyoutImmediately, initNavigation, syncNavRail } from './ui/nav';
import {
  commitStandardMove,
  flipBoard,
  handleHintClick,
  renderPlayPanel,
  startGameFromSetup,
  stepHistory,
} from './ui/play-view';
import { enterPuzzleRoute, handlePuzzleAttempt, renderPuzzlesPanel } from './ui/puzzles-view';
import type { Move, RouteId } from './types';

function syncWorkspaceVisibility(): void {
  const fullPage = isFullPageRoute(appState.route);
  const wsBoard = document.getElementById('workspace-board');
  const wsPage = document.getElementById('workspace-page');
  wsBoard?.classList.toggle('is-hidden', fullPage);
  wsPage?.classList.toggle('is-hidden', !fullPage);

  if (fullPage && wsPage) {
    if (appState.route === 'home') renderHomeDashboard(wsPage);
    else if (appState.route === 'learn-openings') renderOpeningsDirectoryPage(wsPage);
    else if (appState.route === 'learn-rules') renderRulesGlossaryPage(wsPage);
    else if (appState.route === 'more-archive') renderArchivePage(wsPage);
    else if (appState.route === 'more-stats') renderStatsProfilePage(wsPage);
  }
}

export function syncPanel(): void {
  syncNavRail();
  syncWorkspaceVisibility();
  if (isFullPageRoute(appState.route)) return;

  const elTitleIcon = document.getElementById('panel-title-icon');
  const elTitle = document.getElementById('panel-title');
  const elBody = document.getElementById('panel-body');
  if (!elTitleIcon || !elTitle || !elBody) return;

  if (appState.route === 'train-analysis' || appState.route === 'train-editor') {
    renderAnalysisPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'train-review') {
    renderReviewPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route.startsWith('puzzles-')) {
    renderPuzzlesPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'learn-lessons') {
    renderLessonsPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'train-practice' || appState.route === 'train-endgames') {
    renderPracticePanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'train-vision') {
    renderVisionPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'more-solo') {
    renderSoloPanel(elTitleIcon, elTitle, elBody);
  } else {
    renderPlayPanel(elTitleIcon, elTitle, elBody);
  }
}

export function navigateTo(route: RouteId): void {
  leaveOnline();
  stopAllTimers();
  cancelEngines();
  hideFlyoutImmediately();

  appState.route = route;
  appState.nav = routeToNavSection(route);
  appState.editorMode = false;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;
  appState.threatUci = null;
  appState.pendingConfirmMove = null;
  document.getElementById('gameover-overlay')?.classList.add('is-hidden');
  document.getElementById('promo-backdrop')?.classList.add('is-hidden');

  if (isFullPageRoute(route)) {
    applySettingsToDom();
    syncPanel();
    return;
  }

  if (route.startsWith('puzzles-')) {
    enterPuzzleRoute(route);
    return;
  }
  if (route === 'train-analysis') {
    enterAnalysisRoute('analysis');
    return;
  }
  if (route === 'train-editor') {
    enterAnalysisRoute('setup');
    return;
  }
  if (route === 'train-review') {
    enterReviewRoute();
    return;
  }
  if (route === 'learn-lessons') {
    enterLessonsRoute();
    return;
  }
  if (route === 'train-practice' || route === 'train-endgames') {
    enterDrillsRoute(route);
    return;
  }
  if (route === 'train-vision') {
    enterVisionRoute();
    return;
  }
  if (route === 'more-solo') {
    enterSoloChessRoute(appState.soloIdx);
    return;
  }

  // Play routes
  if (route === 'play-hub' || route === 'play-bots' || route === 'play-coach' || route === 'play-pvp' || route === 'play-variants') {
    appState.phase = 'setup';
    appState.active = false;
    appState.thinking = false;
    appState.mode = route === 'play-coach' ? 'coach' : route === 'play-pvp' ? 'pvp' : 'bot';
    appState.variant = route === 'play-variants' ? 'chess960' : 'standard';
    appState.game.reset(appState.variant);
    appState.viewIdx = -1;
    appState.flipped = false;
    applySettingsToDom();
    renderBoard();
    syncPlayerBars();
    syncClocks();
    syncEvalBar();
    syncPanel();
  }
}

function mountStaticIcons(): void {
  const brandSlot = document.getElementById('brand-icon-slot');
  if (brandSlot) brandSlot.innerHTML = UI_ICONS.brandPawn;

  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    const key = el.dataset.icon as keyof typeof UI_ICONS;
    if (key && UI_ICONS[key]) {
      el.innerHTML = UI_ICONS[key];
    }
  });
}

function registerHooks(): void {
  hooks.navigateTo = navigateTo;
  hooks.renderBoard = renderBoard;
  hooks.syncPlayerBars = syncPlayerBars;
  hooks.syncClocks = syncClocks;
  hooks.syncEvalBar = syncEvalBar;
  hooks.syncPanel = syncPanel;
  hooks.openSettingsModal = openSettingsModal;
  hooks.openCreditsModal = openCreditsModal;
  hooks.openShareModal = openShareModal;
  hooks.handleEditorSquareClick = handleEditorSquareClick;
  hooks.handleVisionSquareClick = handleVisionSquareClick;
  hooks.handleSoloSquareClick = handleSoloSquareClick;
  hooks.onBranchMove = handleAnalysisBranchMove;
  hooks.updateAnalysisEngine = runAnalysisSearchForCurrentView;

  hooks.commitMove = (move: Move) => {
    if (appState.mode === 'puzzle' || appState.mode === 'rush' || appState.mode === 'daily') {
      handlePuzzleAttempt(move);
    } else if (appState.mode === 'lesson') {
      handleLessonAttempt(move);
    } else if (appState.mode === 'analysis') {
      handleAnalysisBranchMove(move);
    } else if (appState.online) {
      // Queue the send before committing so it always precedes a game-end report.
      sendOnlineMove(move, appState.game.history.length);
      commitStandardMove(move);
    } else {
      commitStandardMove(move);
    }
  };

  hooks.loadAnalysisFen = (fen: string) => {
    const probe = new ChessRules();
    if (!probe.loadFEN(fen)) {
      showToast('Invalid FEN.');
      return;
    }
    appState.gameSessionId++;
    cancelEngines();
    appState.variant = 'standard';
    appState.variation = null;
    appState.game.loadFEN(fen);
    appState.viewIdx = -1;
    appState.route = 'train-analysis';
    appState.nav = 'train';
    enterAnalysisRoute('analysis');
  };

  hooks.loadAnalysisPgn = (pgn: string) => {
    const probe = new ChessRules();
    const res = probe.loadPGN(pgn);
    if (!res.ok) {
      showToast(res.error || 'Could not load PGN.');
      return;
    }
    appState.gameSessionId++;
    cancelEngines();
    appState.variant = probe.variant;
    appState.variation = null;
    appState.game = probe;
    appState.viewIdx = -1;
    appState.route = 'train-analysis';
    appState.nav = 'train';
    enterAnalysisRoute('analysis');
  };

  hooks.loadReviewPgn = (pgn: string, meta?: { white?: string; black?: string }) => {
    const probe = new ChessRules();
    const res = probe.loadPGN(pgn);
    if (!res.ok) {
      showToast(res.error || 'Could not load PGN for review.');
      return;
    }
    appState.reviewNames = meta ?? null;
    appState.gameSessionId++;
    cancelEngines();
    appState.variant = probe.variant;
    appState.variation = null;
    appState.game = probe;
    appState.route = 'train-review';
    appState.nav = 'train';
    enterReviewRoute();
  };

  hooks.launchPositionVsBot = (fen: string) => {
    appState.route = 'play-bots';
    appState.nav = 'play';
    appState.mode = 'bot';
    appState.variant = 'standard';
    appState.playAs = new ChessRules(fen).turn;
    startGameFromSetup(fen);
  };
}

function bindGlobalEvents(): void {
  document.getElementById('rail-eval-btn')?.addEventListener('click', () => {
    appState.settings.showEvalBar = !appState.settings.showEvalBar;
    persistSettings();
    applySettingsToDom();
    syncPanel();
  });

  document.getElementById('rail-sound-btn')?.addEventListener('click', () => {
    appState.settings.soundEnabled = !appState.settings.soundEnabled;
    persistSettings();
    applySettingsToDom();
  });

  document.getElementById('rail-settings-btn')?.addEventListener('click', openSettingsModal);
  document.getElementById('board-gear-btn')?.addEventListener('click', openSettingsModal);
  document.getElementById('rail-credits-btn')?.addEventListener('click', openCreditsModal);

  ['settings', 'credits', 'share'].forEach((name) => {
    document.getElementById(`${name}-close-btn`)?.addEventListener('click', () => {
      document.getElementById(`${name}-modal`)?.classList.add('is-hidden');
    });
    document.getElementById(`${name}-modal`)?.addEventListener('click', (ev) => {
      if (ev.target === ev.currentTarget) {
        document.getElementById(`${name}-modal`)?.classList.add('is-hidden');
      }
    });
  });

  document.getElementById('gameover-close-btn')?.addEventListener('click', () => {
    document.getElementById('gameover-overlay')?.classList.add('is-hidden');
  });
  document.getElementById('gameover-rematch-btn')?.addEventListener('click', () => {
    document.getElementById('gameover-overlay')?.classList.add('is-hidden');
    if (appState.online) {
      leaveOnline();
      openOnlineDialog();
      return;
    }
    startGameFromSetup();
  });
  document.getElementById('gameover-review-btn')?.addEventListener('click', () => {
    document.getElementById('gameover-overlay')?.classList.add('is-hidden');
    navigateTo('train-review');
  });

  window.addEventListener('keydown', (ev) => {
    const launchDialog = document.getElementById('safechess-launch-modal') as HTMLDialogElement | null;
    if (launchDialog?.open) return;

    const tag = (ev.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (ev.key === 'Escape') {
      document.getElementById('settings-modal')?.classList.add('is-hidden');
      document.getElementById('credits-modal')?.classList.add('is-hidden');
      document.getElementById('share-modal')?.classList.add('is-hidden');
      document.getElementById('promo-backdrop')?.classList.add('is-hidden');
      appState.pendingPromo = null;
    } else if (ev.key === 'ArrowLeft') {
      stepHistory('prev');
    } else if (ev.key === 'ArrowRight') {
      stepHistory('next');
    } else if (ev.key === 'ArrowUp') {
      stepHistory('first');
    } else if (ev.key === 'ArrowDown') {
      stepHistory('last');
    } else if (ev.key.toLowerCase() === 'f') {
      flipBoard();
    } else if (ev.key.toLowerCase() === 'z') {
      appState.settings.focusMode = !appState.settings.focusMode;
      persistSettings();
      applySettingsToDom();
      document.getElementById('focus-exit-btn')?.classList.toggle('is-hidden', !appState.settings.focusMode);
    } else if (ev.key.toLowerCase() === 'h' && !isFullPageRoute(appState.route)) {
      handleHintClick();
    }
  });
}

function bootstrap(): void {
  registerHooks();
  mountStaticIcons();
  initBoardGrid();
  initNavigation();
  bindBoardOverlays();
  bindGlobalEvents();
  applySettingsToDom();
  renderBoard();
  syncPlayerBars();
  syncClocks();
  syncEvalBar();
  navigateTo(appState.route);

  evalEngine.warmUp().catch(() => {
    showToast('Engine loading delayed — retrying on first move.');
  });
  botEngine.warmUp().catch(() => {});
  void sound;
  showSafeChessLaunchModal();
}

const SAFECHESS_URL = 'https://play.safechess.co.uk';
const SAFECHESS_LOCK_MS = 5000;

// SafeChess launch announcement modal: shown on every visit with a 5-second lock.
function showSafeChessLaunchModal(): void {
  const dialog = document.getElementById('safechess-launch-modal') as HTMLDialogElement | null;
  if (!dialog) return;

  const goBtn = document.getElementById('safechess-go-btn') as HTMLButtonElement | null;
  const stayBtn = document.getElementById('safechess-stay-btn') as HTMLButtonElement | null;
  const countdownText = document.getElementById('safechess-countdown-text');
  const countdownBar = document.getElementById('safechess-countdown-bar') as HTMLElement | null;
  const lockMeta = document.getElementById('safechess-lock-meta');

  let locked = true;
  const unlockAt = Date.now() + SAFECHESS_LOCK_MS;
  let lastShownSec = -1;

  dialog.setAttribute('closedby', 'none');
  if (stayBtn) stayBtn.disabled = true;

  goBtn?.addEventListener('click', () => {
    window.location.assign(SAFECHESS_URL);
  });

  stayBtn?.addEventListener('click', () => {
    if (locked) return;
    dialog.close('stay');
  });

  dialog.addEventListener('cancel', (ev) => {
    if (locked) {
      ev.preventDefault();
    }
  });

  dialog.addEventListener('keydown', (ev) => {
    if (locked && ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
    }
  });

  dialog.addEventListener('close', () => {
    if (locked && !dialog.open) {
      dialog.showModal();
      return;
    }
    dialog.returnValue = '';
  });

  const updateCountdown = (): void => {
    const remainingMs = Math.max(0, unlockAt - Date.now());
    const progress = Math.min(1, (SAFECHESS_LOCK_MS - remainingMs) / SAFECHESS_LOCK_MS);
    if (countdownBar) {
      countdownBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    if (remainingMs > 0) {
      const remainingSec = Math.ceil(remainingMs / 1000);
      if (remainingSec !== lastShownSec) {
        lastShownSec = remainingSec;
        if (countdownText) {
          countdownText.textContent = `You can stay on Chess.nova in ${remainingSec}s`;
        }
      }
      return;
    }

    window.clearInterval(timerId);
    locked = false;
    dialog.setAttribute('closedby', 'closerequest');
    if (stayBtn) stayBtn.disabled = false;
    lockMeta?.classList.add('is-unlocked');
    if (countdownText) {
      countdownText.textContent = 'You can now stay on Chess.nova or visit SafeChess.';
    }
  };

  if (!dialog.open) {
    dialog.showModal();
  }

  updateCountdown();
  const timerId = window.setInterval(updateCountdown, 100);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
