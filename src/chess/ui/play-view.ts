import { ChessRules, START_FEN } from '../chess-rules';
import { BOT_CATEGORIES, getBotById, pickBotQuip } from '../data/bots';
import { detectOpeningRich } from '../data/openings-book';
import { botEngine, evalEngine, getEloTierLabel } from '../engine';
import { classifyPlayedMove, formatSignedEval, generateCoachComment } from '../evaluator';
import { CLASSIFICATION_META, UI_ICONS } from '../icons';
import { AVATAR_COACH, AVATAR_ENGINE, FIGURINE_SVG, renderPieceImg } from '../pieces';
import { leaveOnline, onlineDrawAction, onlineDrawLabel, openOnlineDialog, reportOnlineEnd } from '../online';
import { recordGameResult, saveGameToArchive } from '../storage';
import { sound } from '../sound';
import {
  applySettingsToDom,
  appState,
  clearClockTimer,
  escapeHtml,
  getTerminalEval,
  getTimeControl,
  hooks,
  persistSettings,
  setClockTimer,
  showToast,
  TIME_CONTROLS,
} from '../state';
import type { Color, GameVariant, HistoryEntry, Move, RouteId } from '../types';

let evalAnalyzeToken = 0;

function renderSanWithFigurine(san: string): string {
  const first = san[0];
  if (first === 'K' || first === 'Q' || first === 'R' || first === 'B' || first === 'N') {
    return `${FIGURINE_SVG[first]}<span>${escapeHtml(san.slice(1))}</span>`;
  }
  return `<span>${escapeHtml(san)}</span>`;
}

export function playMoveSound(move: Move, san: string, isOpponent: boolean): void {
  if (san.endsWith('#')) {
    sound.gameEnd();
  } else if (san.endsWith('+')) {
    sound.check();
  } else if (move.promotion) {
    sound.promote();
  } else if (move.castle) {
    sound.castle();
  } else if (move.captured) {
    sound.capture();
  } else if (isOpponent) {
    sound.moveOpponent();
  } else {
    sound.moveSelf();
  }
}

function getOddsStartFen(odds: typeof appState.oddsType, userColor: Color): string {
  // Odds remove opponent piece if playing for fun, or user piece if user challenges self — the user picks odds against the bot: extra material for the user, or a piece removed from the bot.
  // Let's remove the selected piece from Black (or White if user plays Black) so user receives odds cleanly.
  if (odds === 'none') return START_FEN;
  if (userColor === 'w') {
    if (odds === 'pawn') return 'rnbqkbnr/pppp1ppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    if (odds === 'knight') return 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    if (odds === 'rook') return '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1';
    if (odds === 'queen') return 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  } else {
    if (odds === 'pawn') return 'rnbqkbnr/pppppppp/8/8/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1';
    if (odds === 'knight') return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1';
    if (odds === 'rook') return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1';
    if (odds === 'queen') return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1';
  }
  return START_FEN;
}

export function renderPlayPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  if (appState.phase === 'playing') {
    renderPlayingPanel(elTitleIcon, elTitle, elBody);
    return;
  }

  if (appState.route === 'play-hub') {
    renderPlayHubPanel(elTitleIcon, elTitle, elBody);
  } else if (appState.route === 'play-variants') {
    renderVariantsHubPanel(elTitleIcon, elTitle, elBody);
  } else {
    renderSetupPanel(elTitleIcon, elTitle, elBody);
  }
}

function renderPlayHubPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.play;
  elTitle.textContent = 'Play Chess';

  const cards: { route: RouteId; title: string; sub: string; icon: keyof typeof UI_ICONS }[] = [
    { route: 'play-bots', title: 'Play Bots', sub: 'Custom Stockfish 19 slider (250–3200) & 18 bot personalities', icon: 'cpu' },
    { route: 'play-coach', title: 'Play Coach', sub: 'Guided sparring with real-time feedback & mistake retries', icon: 'coach' },
    { route: 'play-pvp', title: '1v1 Pass & Play', sub: 'Play locally on one board with clocks & auto-flip', icon: 'pvp' },
    { route: 'play-variants', title: 'Chess Variants', sub: 'Chess960, King of the Hill, 3-Check, Fog of War & Odds', icon: 'variants' },
    { route: 'train-practice', title: 'Practice Drills', sub: 'Endgames, mate patterns & famous master positions', icon: 'practice' },
    { route: 'more-archive', title: 'Game Archive', sub: 'Browse & review your saved local match history', icon: 'archive' },
  ];

  elBody.innerHTML = `
    <div class="cc-panel-scroll">
      <div class="cc-hub-list">
        ${cards
          .map(
            (c) => `
          <button type="button" class="cc-hub-card" data-hub-route="${c.route}">
            <span class="cc-hub-icon">${UI_ICONS[c.icon]}</span>
            <span class="cc-hub-text">
              <span class="cc-hub-title">${escapeHtml(c.title)}</span>
              <span class="cc-hub-sub">${escapeHtml(c.sub)}</span>
            </span>
          </button>
        `
          )
          .join('')}
        <button type="button" class="cc-hub-card" id="hub-play-online">
          <span class="cc-hub-icon">${UI_ICONS.pvp}</span>
          <span class="cc-hub-text">
            <span class="cc-hub-title">Play Online</span>
            <span class="cc-hub-sub">Play a friend anywhere with a private 6-digit room code</span>
          </span>
        </button>
      </div>
    </div>
  `;

  document.getElementById('hub-play-online')?.addEventListener('click', openOnlineDialog);
  elBody.querySelectorAll<HTMLButtonElement>('[data-hub-route]').forEach((b) => {
    b.addEventListener('click', () => hooks.navigateTo(b.dataset.hubRoute as RouteId));
  });
}

function renderVariantsHubPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  elTitleIcon.innerHTML = UI_ICONS.variants;
  elTitle.textContent = 'Chess Variants';

  const variants: { id: GameVariant; mode: 'bot' | 'pvp'; title: string; sub: string; icon: keyof typeof UI_ICONS }[] = [
    {
      id: 'chess960',
      mode: 'bot',
      title: 'Chess960 (Fischer Random)',
      sub: 'Randomized symmetric back rank across 960 positions. Native Stockfish UCI_Chess960.',
      icon: 'chess960',
    },
    {
      id: 'koth',
      mode: 'bot',
      title: 'King of the Hill',
      sub: 'Deliver checkmate OR safely march your king onto center squares d4, d5, e4, e5 to win!',
      icon: 'koth',
    },
    {
      id: 'threecheck',
      mode: 'bot',
      title: 'Three-Check',
      sub: 'Deliver three checks to the enemy king to win the game immediately.',
      icon: 'threecheck',
    },
    {
      id: 'fogofwar',
      mode: 'pvp',
      title: 'Fog of War (1v1 Local)',
      sub: 'See only squares your pieces attack! Turn curtain hides the board between players.',
      icon: 'fogofwar',
    },
    {
      id: 'odds',
      mode: 'bot',
      title: 'Odds Chess',
      sub: 'Play vs Stockfish starting up a Pawn, Knight, Rook, or Queen.',
      icon: 'cpu',
    },
  ];

  elBody.innerHTML = `
    <div class="cc-panel-scroll">
      <div class="cc-hub-list">
        ${variants
          .map(
            (v) => `
          <button type="button" class="cc-hub-card ${appState.variant === v.id ? 'is-selected' : ''}" data-pick-variant="${v.id}" data-vmode="${v.mode}">
            <span class="cc-hub-icon">${UI_ICONS[v.icon]}</span>
            <span class="cc-hub-text">
              <span class="cc-hub-title">${escapeHtml(v.title)}</span>
              <span class="cc-hub-sub">${escapeHtml(v.sub)}</span>
            </span>
          </button>
        `
          )
          .join('')}
        <button type="button" class="cc-hub-card" id="variant-open-solo">
          <span class="cc-hub-icon">${UI_ICONS.solo}</span>
          <span class="cc-hub-text">
            <span class="cc-hub-title">Solo Chess</span>
            <span class="cc-hub-sub">Single-player capture puzzle — leave 1 piece standing!</span>
          </span>
        </button>
      </div>
    </div>
    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="var-play-btn">Play Selected Variant</button>
    </div>
  `;

  elBody.querySelectorAll<HTMLButtonElement>('[data-pick-variant]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.variant = b.dataset.pickVariant as GameVariant;
      appState.mode = (b.dataset.vmode as 'bot' | 'pvp') || 'bot';
      if (appState.variant === 'odds' && appState.oddsType === 'none') {
        appState.oddsType = 'knight';
      }
      if (appState.variant === 'chess960') {
        appState.chess960Id = Math.floor(Math.random() * 960);
      }
      hooks.syncPanel();
    });
  });

  document.getElementById('variant-open-solo')?.addEventListener('click', () => hooks.navigateTo('more-solo'));
  document.getElementById('var-play-btn')?.addEventListener('click', () => {
    if (appState.variant === 'fogofwar') appState.mode = 'pvp';
    else appState.mode = 'bot';
    startGameFromSetup();
  });
}

function renderSetupPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  const isCoach = appState.route === 'play-coach';
  const isPvp = appState.route === 'play-pvp';
  appState.mode = isCoach ? 'coach' : isPvp ? 'pvp' : 'bot';

  const bot = getBotById(appState.selectedBotId);
  if (bot && bot.isAdaptive) {
    appState.elo = appState.stats.adaptiveElo;
  }

  elTitleIcon.innerHTML = isCoach ? UI_ICONS.coach : isPvp ? UI_ICONS.pvp : UI_ICONS.cpu;
  elTitle.textContent = isCoach ? 'Play Coach' : isPvp ? '1v1 Pass & Play' : 'Play Bots';

  const tier = getEloTierLabel(appState.elo);
  const pct = (((appState.elo - 250) / (3200 - 250)) * 100).toFixed(1);
  const coachMsg = isCoach
    ? 'Play a full game while I point out tactical mistakes and let you retry critical slips.'
    : isPvp
    ? 'Pass & Play locally on the same board, with clocks, auto-flip, or Fog of War.'
    : bot
    ? `${bot.name} (${appState.elo}): ${bot.tagline}`
    : `Custom Stockfish 19 engine tuned to ${appState.elo} Elo (${tier}). Drag slider or pick a bot.`;

  const pSet = appState.settings.pieceSet;

  elBody.innerHTML = `
    <div class="cc-coach-row">
      <div class="cc-coach-avatar">${isCoach ? AVATAR_COACH : bot ? bot.avatarSvg : AVATAR_ENGINE}</div>
      <div class="cc-speech-bubble">
        <div class="cc-coach-text">${escapeHtml(coachMsg)}</div>
      </div>
    </div>

    <div class="cc-panel-scroll">
      <div class="cc-mode-tabs-3">
        <button type="button" class="cc-mode-tab ${!isCoach && !isPvp ? 'is-active' : ''}" id="setup-tab-bots">
          ${UI_ICONS.cpu}
          <span>Bots</span>
        </button>
        <button type="button" class="cc-mode-tab ${isCoach ? 'is-active' : ''}" id="setup-tab-coach">
          ${UI_ICONS.coach}
          <span>Coach</span>
        </button>
        <button type="button" class="cc-mode-tab ${isPvp ? 'is-active' : ''}" id="setup-tab-pvp">
          ${UI_ICONS.pvp}
          <span>1v1</span>
        </button>
      </div>

      ${
        !isPvp
          ? `
        <div class="cc-card">
          <div class="cc-elo-header">
            <span class="cc-section-label" style="margin-bottom:0;">
              ${bot ? escapeHtml(bot.name) : 'Custom Stockfish 19'}
            </span>
            <div class="cc-elo-readout">
              <span class="cc-elo-num" id="elo-num-display">${appState.elo}</span>
              <span class="cc-elo-tier" id="elo-tier-display">${tier}</span>
            </div>
          </div>
          <input type="range" min="250" max="3200" step="25" value="${appState.elo}" class="cc-slider" id="elo-slider" style="--pct:${pct}%" aria-label="Engine Elo Rating" />
          <div class="cc-elo-presets">
            ${[400, 800, 1200, 1600, 2000, 2400, 3200]
              .map(
                (p) =>
                  `<button type="button" class="cc-elo-preset ${appState.selectedBotId === 'custom' && appState.elo === p ? 'is-active' : ''}" data-elo-preset="${p}">${p === 3200 ? 'Max' : p}</button>`
              )
              .join('')}
          </div>
        </div>

        ${
          !isCoach
            ? `
          <div class="cc-bot-categories">
            ${BOT_CATEGORIES.map((cat) => {
              const isOpen = appState.expandedBotCategory === cat.id;
              return `
                <div class="cc-bot-cat ${isOpen ? 'is-open' : ''}">
                  <button type="button" class="cc-bot-cat-head" data-toggle-cat="${cat.id}">
                    <span>${escapeHtml(cat.label)}</span>
                    <span class="cc-bot-cat-count">${cat.bots.length} bots ${isOpen ? UI_ICONS.chevronDown : UI_ICONS.chevronRight}</span>
                  </button>
                  ${
                    isOpen
                      ? `<div class="cc-bot-grid">
                          ${cat.bots
                            .map((b) => {
                              const effElo = b.isAdaptive ? appState.stats.adaptiveElo : b.elo;
                              return `
                                <button type="button" class="cc-bot-tile ${appState.selectedBotId === b.id ? 'is-active' : ''}" data-pick-bot="${b.id}" title="${escapeHtml(b.name)} (${effElo})">
                                  <div class="cc-bot-tile-avatar">${b.avatarSvg}</div>
                                  <div class="cc-bot-tile-name">${escapeHtml(b.name)}</div>
                                  <div class="cc-bot-tile-elo">${effElo}</div>
                                </button>
                              `;
                            })
                            .join('')}
                        </div>`
                      : ''
                  }
                </div>
              `;
            }).join('')}
          </div>
        `
            : ''
        }

        <div>
          <div class="cc-section-label">I Play As</div>
          <div class="cc-color-grid">
            <button type="button" class="cc-color-btn ${appState.playAs === 'w' ? 'is-active' : ''}" data-play-as="w">
              ${renderPieceImg('wK', pSet)}
              <span>White</span>
            </button>
            <button type="button" class="cc-color-btn ${appState.playAs === 'random' ? 'is-active' : ''}" data-play-as="random">
              ${UI_ICONS.colorRandom}
              <span>Random</span>
            </button>
            <button type="button" class="cc-color-btn ${appState.playAs === 'b' ? 'is-active' : ''}" data-play-as="b">
              ${renderPieceImg('bK', pSet)}
              <span>Black</span>
            </button>
          </div>
        </div>
      `
          : `
        <div class="cc-card" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <div class="cc-section-label">White Player</div>
            <input type="text" class="cc-input" id="pvp-white-input" value="${escapeHtml(appState.pvpWhiteName)}" maxlength="24" />
          </div>
          <div>
            <div class="cc-section-label">Black Player</div>
            <input type="text" class="cc-input" id="pvp-black-input" value="${escapeHtml(appState.pvpBlackName)}" maxlength="24" />
          </div>
          <div class="cc-toggle-row">
            <span>Auto-Flip Board Each Turn</span>
            <button type="button" class="cc-switch ${appState.settings.autoFlipPvp ? 'is-on' : ''}" id="setup-autoflip-toggle"></button>
          </div>
          <button type="button" class="cc-btn-secondary" id="setup-play-online">Play a friend online with a 6-digit code</button>
        </div>
      `
      }

      <div class="cc-card">
        <button type="button" class="cc-bot-cat-head" id="toggle-options-drawer" style="padding:0;">
          <span style="display:inline-flex;align-items:center;gap:6px;">
            ${(() => {
              const curTc = getTimeControl();
              return curTc.category !== 'untimed' ? `<span class="cc-tc-icon">${UI_ICONS[curTc.category]}</span>` : '';
            })()}
            <span>Options · ${escapeHtml(getTimeControl().label)} · ${appState.variant === 'standard' ? 'Standard' : appState.variant.toUpperCase()}</span>
          </span>
          <span>${appState.botOptionsExpanded ? UI_ICONS.chevronDown : UI_ICONS.chevronRight}</span>
        </button>
        ${
          appState.botOptionsExpanded
            ? `
          <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;border-top:1px solid var(--border-subtle);padding-top:10px;">
            <div>
              <div class="cc-section-label">Time Control</div>
              <div class="cc-tc-grid">
                ${TIME_CONTROLS.map((tc) => {
                  const tcIcon = tc.category !== 'untimed' ? `<span class="cc-tc-icon">${UI_ICONS[tc.category]}</span>` : '';
                  return `<button type="button" class="cc-tc-btn ${appState.timeControlId === tc.id ? 'is-active' : ''}" data-tc-id="${tc.id}">${tcIcon}<span>${tc.label}</span></button>`;
                }).join('')}
              </div>
            </div>
            <div>
              <div class="cc-section-label">Mode / Variant</div>
              <div class="cc-tc-grid">
                ${(
                  [
                    ['standard', 'Standard'],
                    ['chess960', 'Chess960'],
                    ['koth', 'King of Hill'],
                    ['threecheck', '3-Check'],
                    ...(isPvp ? [['fogofwar', 'Fog of War']] : [['odds', 'Odds']]),
                  ] as [GameVariant, string][]
                )
                  .map(
                    ([vid, lbl]) =>
                      `<button type="button" class="cc-tc-btn ${appState.variant === vid ? 'is-active' : ''}" data-set-variant="${vid}">${lbl}</button>`
                  )
                  .join('')}
              </div>
            </div>
            ${
              appState.variant === 'odds' && !isPvp
                ? `
              <div>
                <div class="cc-section-label">Opponent Piece Odds</div>
                <div class="cc-tc-grid">
                  ${(['pawn', 'knight', 'rook', 'queen'] as const)
                    .map(
                      (o) =>
                        `<button type="button" class="cc-tc-btn ${appState.oddsType === o ? 'is-active' : ''}" data-odds="${o}" style="text-transform:capitalize;">-${o}</button>`
                    )
                    .join('')}
                </div>
              </div>
            `
                : ''
            }
            <div class="cc-toggle-row">
              <span>Evaluation Bar</span>
              <button type="button" class="cc-switch ${appState.settings.showEvalBar ? 'is-on' : ''}" id="setup-eval-toggle"></button>
            </div>
            <div class="cc-toggle-row">
              <span>Move Classification Badges</span>
              <button type="button" class="cc-switch ${appState.settings.showBadges ? 'is-on' : ''}" id="setup-badges-toggle"></button>
            </div>
            <div class="cc-toggle-row">
              <span>Suggestion Arrow (Best Move)</span>
              <button type="button" class="cc-switch ${appState.settings.showBestArrow ? 'is-on' : ''}" id="setup-best-toggle"></button>
            </div>
            <div class="cc-toggle-row">
              <span>Threat Arrow (Enemy Threat)</span>
              <button type="button" class="cc-switch ${appState.settings.showThreatArrow ? 'is-on' : ''}" id="setup-threat-toggle"></button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    </div>

    <div class="cc-panel-footer">
      <button type="button" class="cc-btn-primary" id="start-play-btn">Play</button>
    </div>
  `;

  document.getElementById('setup-tab-bots')?.addEventListener('click', () => hooks.navigateTo('play-bots'));
  document.getElementById('setup-tab-coach')?.addEventListener('click', () => hooks.navigateTo('play-coach'));
  document.getElementById('setup-tab-pvp')?.addEventListener('click', () => hooks.navigateTo('play-pvp'));

  document.getElementById('setup-play-online')?.addEventListener('click', openOnlineDialog);

  document.getElementById('toggle-options-drawer')?.addEventListener('click', () => {
    appState.botOptionsExpanded = !appState.botOptionsExpanded;
    hooks.syncPanel();
  });

  const slider = document.getElementById('elo-slider') as HTMLInputElement | null;
  if (slider) {
    slider.addEventListener('input', () => {
      appState.selectedBotId = 'custom';
      appState.elo = Number(slider.value);
      const p = (((appState.elo - 250) / (3200 - 250)) * 100).toFixed(1);
      slider.style.setProperty('--pct', `${p}%`);
      const numEl = document.getElementById('elo-num-display');
      const tierEl = document.getElementById('elo-tier-display');
      if (numEl) numEl.textContent = String(appState.elo);
      if (tierEl) tierEl.textContent = getEloTierLabel(appState.elo);
      document.querySelectorAll<HTMLButtonElement>('[data-elo-preset]').forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.eloPreset) === appState.elo);
      });
      hooks.syncPlayerBars();
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-elo-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.selectedBotId = 'custom';
      appState.elo = Number(btn.dataset.eloPreset);
      hooks.syncPanel();
      hooks.syncPlayerBars();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-toggle-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleCat!;
      appState.expandedBotCategory = appState.expandedBotCategory === id ? '' : id;
      hooks.syncPanel();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-pick-bot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = getBotById(btn.dataset.pickBot!);
      if (!b) return;
      appState.selectedBotId = b.id;
      appState.elo = b.isAdaptive ? appState.stats.adaptiveElo : b.elo;
      hooks.syncPanel();
      hooks.syncPlayerBars();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-play-as]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.playAs = btn.dataset.playAs as 'w' | 'b' | 'random';
      hooks.syncPanel();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-tc-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.timeControlId = btn.dataset.tcId || 'untimed';
      hooks.syncPanel();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-set-variant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.variant = btn.dataset.setVariant as GameVariant;
      if (appState.variant === 'odds' && appState.oddsType === 'none') appState.oddsType = 'knight';
      hooks.syncPanel();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-odds]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.oddsType = btn.dataset.odds as typeof appState.oddsType;
      hooks.syncPanel();
    });
  });

  const wInp = document.getElementById('pvp-white-input') as HTMLInputElement | null;
  const bInp = document.getElementById('pvp-black-input') as HTMLInputElement | null;
  wInp?.addEventListener('input', () => {
    appState.pvpWhiteName = wInp.value;
    hooks.syncPlayerBars();
  });
  bInp?.addEventListener('input', () => {
    appState.pvpBlackName = bInp.value;
    hooks.syncPlayerBars();
  });

  document.getElementById('setup-autoflip-toggle')?.addEventListener('click', () => {
    appState.settings.autoFlipPvp = !appState.settings.autoFlipPvp;
    persistSettings();
    hooks.syncPanel();
  });

  document.getElementById('setup-eval-toggle')?.addEventListener('click', () => {
    appState.settings.showEvalBar = !appState.settings.showEvalBar;
    persistSettings();
    applySettingsToDom();
    hooks.syncPanel();
  });

  document.getElementById('setup-badges-toggle')?.addEventListener('click', () => {
    appState.settings.showBadges = !appState.settings.showBadges;
    persistSettings();
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('setup-best-toggle')?.addEventListener('click', () => {
    appState.settings.showBestArrow = !appState.settings.showBestArrow;
    persistSettings();
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('setup-threat-toggle')?.addEventListener('click', () => {
    appState.settings.showThreatArrow = !appState.settings.showThreatArrow;
    persistSettings();
    hooks.renderBoard();
    hooks.syncPanel();
  });

  document.getElementById('start-play-btn')?.addEventListener('click', () => startGameFromSetup());
}

function renderPlayingPanel(elTitleIcon: HTMLElement, elTitle: HTMLElement, elBody: HTMLElement): void {
  const bot = getBotById(appState.selectedBotId);
  const titleStr =
    appState.mode === 'coach'
      ? `Coach (${appState.elo})`
      : appState.mode === 'pvp'
      ? appState.variant === 'fogofwar'
        ? 'Fog of War 1v1'
        : 'Pass & Play'
      : `${bot ? bot.name : 'Stockfish'} (${appState.elo})`;

  elTitleIcon.innerHTML =
    appState.mode === 'coach' ? UI_ICONS.coach : appState.mode === 'pvp' ? UI_ICONS.pvp : UI_ICONS.cpu;
  elTitle.textContent = titleStr;

  const h = appState.game.history;
  const opening = detectOpeningRich(appState.game);
  const activeIdx = appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;
  const clsMeta = appState.coachStatus.classification
    ? CLASSIFICATION_META[appState.coachStatus.classification]
    : null;

  let movesHtml = '';
  if (!h.length) {
    movesHtml = `<div class="cc-moves-empty">Make a move on the board to begin the game.</div>`;
  } else {
    for (let i = 0; i < h.length; i += 2) {
      const num = Math.floor(i / 2) + 1;
      const wEntry = h[i];
      const bEntry = h[i + 1];
      const wBadge =
        appState.settings.showBadges && wEntry.classification
          ? `<span class="cc-move-badge-inline">${CLASSIFICATION_META[wEntry.classification].badgeSvg}</span>`
          : '';
      const bBadge =
        bEntry && appState.settings.showBadges && bEntry.classification
          ? `<span class="cc-move-badge-inline">${CLASSIFICATION_META[bEntry.classification].badgeSvg}</span>`
          : '';

      movesHtml += `
        <div class="cc-move-row ${num % 2 === 0 ? 'is-alt' : ''}">
          <span class="cc-move-num">${num}.</span>
          <button type="button" class="cc-move-cell ${activeIdx === i ? 'is-active' : ''}" data-jump-idx="${i}">
            ${renderSanWithFigurine(wEntry.san)}
            ${wBadge}
          </button>
          ${
            bEntry
              ? `<button type="button" class="cc-move-cell ${activeIdx === i + 1 ? 'is-active' : ''}" data-jump-idx="${i + 1}">
                  ${renderSanWithFigurine(bEntry.san)}
                  ${bBadge}
                </button>`
              : '<span></span>'
          }
        </div>
      `;
    }
  }

  const coachAvatar = appState.mode === 'coach' || appState.settings.showCoach ? AVATAR_COACH : bot ? bot.avatarSvg : AVATAR_ENGINE;

  elBody.innerHTML = `
    ${
      appState.settings.showCoach || appState.mode === 'coach'
        ? `
      <div class="cc-coach-row">
        <div class="cc-coach-avatar">${coachAvatar}</div>
        <div class="cc-speech-bubble">
          ${
            clsMeta
              ? `<div class="cc-coach-badge-line" style="color:${clsMeta.color === '#f7c631' ? '#b88b00' : clsMeta.color}">
                  <span class="cc-coach-badge-icon">${clsMeta.badgeSvg}</span>
                  <span>${clsMeta.label}</span>
                </div>`
              : ''
          }
          <div class="cc-coach-text">${escapeHtml(appState.coachStatus.text)}</div>
          ${
            appState.mode === 'coach' && appState.coachRetryPending && appState.active
              ? `<div style="display:flex;gap:6px;margin-top:8px;">
                  <button type="button" class="cc-btn-primary" id="coach-retry-btn" style="height:28px;font-size:12px;padding:0 10px;">Retry Move</button>
                  <button type="button" class="cc-btn-secondary" id="coach-show-btn" style="height:28px;font-size:12px;padding:0 10px;">Show Best</button>
                </div>`
              : ''
          }
        </div>
      </div>
    `
        : ''
    }

    <div class="cc-opening-bar">
      <div class="cc-opening-name" title="${escapeHtml(opening.name)}">
        ${opening.eco ? `<span class="cc-opening-eco">${opening.eco}</span>` : ''}
        <span>${escapeHtml(opening.name)}</span>
      </div>
      <div class="cc-opening-actions">
        ${appState.variant !== 'fogofwar' ? `<span style="font-size:11px;font-weight:700;color:#8b8987;">${formatSignedEval(appState.latestEval)}</span>` : ''}
        <button type="button" class="cc-icon-mini" id="panel-share-btn" title="Export PGN / Load FEN">
          ${UI_ICONS.share}
        </button>
      </div>
    </div>

    <div class="cc-moves-list" id="moves-scroll-list">${movesHtml}</div>

    <div class="cc-nav-controls">
      <button type="button" class="cc-step-btn" id="step-first" title="First Move">${UI_ICONS.first}</button>
      <button type="button" class="cc-step-btn" id="step-prev" title="Previous Move">${UI_ICONS.prev}</button>
      <button type="button" class="cc-step-btn" id="step-next" title="Next Move">${UI_ICONS.next}</button>
      <button type="button" class="cc-step-btn" id="step-last" title="Latest Move">${UI_ICONS.last}</button>
      <button type="button" class="cc-step-btn" id="step-flip" title="Flip Board">${UI_ICONS.flip}</button>
    </div>

    <div class="cc-panel-footer">
      ${
        appState.active
          ? `
        <div class="cc-action-bar">
          <button type="button" class="cc-btn-secondary ${appState.resignConfirm ? 'is-danger-confirm' : ''}" id="act-resign">
            ${UI_ICONS.resign}
            <span>${appState.resignConfirm ? 'Confirm?' : 'Resign'}</span>
          </button>
          <button type="button" class="cc-btn-secondary" id="act-undo">
            ${UI_ICONS.undo}
            <span>Undo</span>
          </button>
          <button type="button" class="cc-btn-secondary" id="act-hint">
            ${UI_ICONS.hint}
            <span>Hint</span>
          </button>
        </div>
      `
          : `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="cc-btn-primary" id="act-review" style="height:40px;font-size:14px;">Game Review</button>
          <button type="button" class="cc-btn-secondary" id="act-rematch" style="height:40px;">Rematch</button>
        </div>
      `
      }
      <div class="cc-footer-sub">
        <button type="button" class="cc-text-link" id="act-new-setup">
          ${UI_ICONS.plus}
          <span>New Setup</span>
        </button>
        <button type="button" class="cc-text-link" id="act-open-analysis">
          ${UI_ICONS.analysis}
          <span>Analyze</span>
        </button>
        ${
          appState.mode === 'pvp' && appState.active
            ? `<button type="button" class="cc-text-link" id="act-draw">${UI_ICONS.handshake}<span>${appState.online ? onlineDrawLabel() : 'Draw'}</span></button>`
            : `<button type="button" class="cc-text-link" id="act-open-review">${UI_ICONS.review}<span>Review</span></button>`
        }
      </div>
    </div>
  `;

  const listEl = document.getElementById('moves-scroll-list');
  if (listEl && appState.viewIdx === -1) {
    listEl.scrollTop = listEl.scrollHeight;
  }

  document.querySelectorAll<HTMLButtonElement>('[data-jump-idx]').forEach((b) => {
    b.addEventListener('click', () => jumpToPly(Number(b.dataset.jumpIdx)));
  });

  document.getElementById('coach-retry-btn')?.addEventListener('click', handleUndoClick);
  document.getElementById('coach-show-btn')?.addEventListener('click', handleHintClick);

  document.getElementById('step-first')?.addEventListener('click', () => stepHistory('first'));
  document.getElementById('step-prev')?.addEventListener('click', () => stepHistory('prev'));
  document.getElementById('step-next')?.addEventListener('click', () => stepHistory('next'));
  document.getElementById('step-last')?.addEventListener('click', () => stepHistory('last'));
  document.getElementById('step-flip')?.addEventListener('click', flipBoard);
  document.getElementById('panel-share-btn')?.addEventListener('click', hooks.openShareModal);

  document.getElementById('act-resign')?.addEventListener('click', handleResignClick);
  document.getElementById('act-undo')?.addEventListener('click', handleUndoClick);
  document.getElementById('act-hint')?.addEventListener('click', handleHintClick);
  document.getElementById('act-draw')?.addEventListener('click', () => {
    if (appState.online) {
      onlineDrawAction();
      return;
    }
    sound.drawOffer();
    finishMatch('draw', 'Mutual Agreement');
  });
  document.getElementById('act-rematch')?.addEventListener('click', () => {
    if (appState.online) {
      leaveOnline();
      openOnlineDialog();
      return;
    }
    startGameFromSetup();
  });
  document.getElementById('act-review')?.addEventListener('click', () => hooks.navigateTo('train-review'));
  document.getElementById('act-open-review')?.addEventListener('click', () => hooks.navigateTo('train-review'));
  document.getElementById('act-open-analysis')?.addEventListener('click', () => {
    appState.active = false;
    clearClockTimer();
    botEngine.cancel();
    hooks.navigateTo('train-analysis');
  });
  document.getElementById('act-new-setup')?.addEventListener('click', () => {
    leaveOnline();
    appState.phase = 'setup';
    appState.active = false;
    clearClockTimer();
    botEngine.cancel();
    hooks.syncClocks();
    hooks.syncPanel();
  });
}

export function startGameFromSetup(customStartFen?: string): void {
  appState.gameSessionId++;
  botEngine.cancel();
  evalEngine.cancel();
  appState.editorMode = false;
  appState.variation = null;

  appState.phase = 'playing';
  if (appState.mode === 'pvp') {
    appState.userColor = 'w';
    appState.flipped = false;
  } else {
    appState.userColor = appState.playAs === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : appState.playAs;
    appState.flipped = appState.userColor === 'b';
  }

  let fen = customStartFen || START_FEN;
  if (!customStartFen) {
    if (appState.variant === 'chess960') {
      const gen = ChessRules.generateChess960FEN();
      appState.chess960Id = gen.id;
      fen = gen.fen;
    } else if (appState.variant === 'odds') {
      fen = getOddsStartFen(appState.oddsType, appState.userColor);
    }
  }

  appState.game.loadFEN(fen, appState.variant);

  const tc = getTimeControl();
  appState.whiteMs = tc.baseSec * 1000;
  appState.blackMs = tc.baseSec * 1000;
  appState.lastTickAt = performance.now();
  appState.lowWarnedW = false;
  appState.lowWarnedB = false;

  appState.selected = null;
  appState.legalForSelected = [];
  appState.viewIdx = -1;
  appState.active = true;
  appState.thinking = false;
  appState.resultOutcome = null;
  appState.premove = null;
  appState.hintUci = null;
  appState.threatUci = null;
  appState.pendingPromo = null;
  appState.pendingConfirmMove = null;
  appState.resignConfirm = false;
  appState.coachRetryPending = false;
  appState.fogRevealReady = true;
  appState.arrows = [];
  appState.markedSquares.clear();
  appState.latestEval = { cp: 20, mate: null, depth: 0 };

  const bot = getBotById(appState.selectedBotId);
  appState.coachStatus = {
    classification: null,
    text:
      appState.mode === 'coach'
        ? `Coach Sparring (${appState.elo} Elo) started. I will highlight mistakes and let you retry!`
        : appState.mode === 'pvp'
        ? `${appState.pvpWhiteName || 'Player 1'} vs ${appState.pvpBlackName || 'Player 2'}. White to move.`
        : bot && appState.settings.botChatEnabled
        ? pickBotQuip(bot, 'start')
        : `Playing vs Stockfish 19 (${appState.elo} Elo). Good luck!`,
  };

  document.getElementById('gameover-overlay')?.classList.add('is-hidden');
  document.getElementById('promo-backdrop')?.classList.add('is-hidden');

  sound.gameStart();
  applySettingsToDom();
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncClocks();
  hooks.syncEvalBar();
  hooks.syncPanel();
  startClockLoop();

  if (appState.variant !== 'fogofwar') {
    evalEngine.analyzePosition(appState.game.toFEN(), {
      depth: 12,
      movetime: 300,
      chess960: appState.variant === 'chess960',
    });
  }

  if ((appState.mode === 'bot' || appState.mode === 'coach') && appState.userColor !== appState.game.turn) {
    triggerBotMove(appState.gameSessionId);
  }
}

export function launchOpeningLineInPlay(movesSan: string[]): void {
  startGameFromSetup();
  for (const san of movesSan) {
    const m = appState.game.sanToMove(san);
    if (!m) break;
    const entry = appState.game.makeMove(m);
    const opening = detectOpeningRich(appState.game);
    entry.classification = 'book';
    entry.openingEco = opening.eco;
    entry.openingName = opening.name;
    entry.coachText = `${entry.san} follows ${opening.name}.`;
  }
  if (appState.game.history.length > 0) {
    const op = detectOpeningRich(appState.game);
    appState.coachStatus = {
      classification: 'book',
      text: `Loaded ${op.name}${op.eco ? ` (${op.eco})` : ''}.`,
    };
  }
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
  evalEngine.analyzePosition(appState.game.toFEN(), {
    depth: 13,
    movetime: 400,
    onUpdate: (live) => {
      appState.latestEval = live;
      hooks.syncEvalBar();
    },
  });
  if (appState.mode === 'bot' && appState.game.turn !== appState.userColor) {
    triggerBotMove(appState.gameSessionId);
  }
}

export function commitStandardMove(move: Move): void {
  const session = appState.gameSessionId;
  const mover = move.piece[0] as Color;

  const tc = getTimeControl();
  if (tc.baseSec > 0 && appState.game.history.length > 0) {
    if (mover === 'w') appState.whiteMs += tc.incSec * 1000;
    else appState.blackMs += tc.incSec * 1000;
  }

  appState.selected = null;
  appState.legalForSelected = [];
  appState.hintUci = null;
  appState.threatUci = null;
  appState.viewIdx = -1;
  appState.resignConfirm = false;
  appState.coachRetryPending = false;

  const evalBefore = evalEngine.getCached(
    appState.variant === 'chess960' ? `960:${appState.game.toFEN()}` : appState.game.toFEN()
  );
  const entry = appState.game.makeMove(move);
  entry.evalBefore = evalBefore;

  const sanHistory = appState.game.history.map((h) => h.san);
  const opening = detectOpeningRich(appState.game);
  entry.openingName = opening.name;
  entry.openingEco = opening.eco;

  const isOpponentMove =
    (appState.mode === 'bot' || appState.mode === 'coach' || appState.mode === 'drill') &&
    mover !== appState.userColor;
  playMoveSound(move, entry.san, isOpponentMove);

  if (appState.mode === 'pvp') {
    if (appState.variant === 'fogofwar') {
      appState.fogRevealReady = false;
    }
    if (appState.settings.autoFlipPvp && !appState.online) {
      appState.flipped = appState.game.turn === 'b';
    }
  }

  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncClocks();
  hooks.syncPanel();

  const outcome = appState.game.getOutcome();
  if (outcome.over) {
    finishMatch(outcome.winner, outcome.reason);
    if (appState.variant !== 'fogofwar') {
      evaluateEntryAsync(entry, sanHistory, session);
    }
    return;
  }

  if (appState.variant !== 'fogofwar') {
    evaluateEntryAsync(entry, sanHistory, session);
  }

  if (
    (appState.mode === 'bot' || appState.mode === 'coach' || appState.mode === 'drill') &&
    appState.active &&
    appState.game.turn !== appState.userColor
  ) {
    triggerBotMove(session);
  }
}

async function evaluateEntryAsync(
  entry: HistoryEntry,
  sanHistory: string[],
  session: number
): Promise<void> {
  const token = ++evalAnalyzeToken;
  const is960 = appState.variant === 'chess960';
  const rulesBefore = new ChessRules(entry.fenBefore, appState.variant);
  let evalBefore =
    entry.evalBefore || evalEngine.getCached(is960 ? `960:${entry.fenBefore}` : entry.fenBefore);

  if (!evalBefore) {
    evalBefore = await evalEngine.analyzePosition(entry.fenBefore, {
      depth: 11,
      movetime: 240,
      preempt: false,
      chess960: is960,
    });
    if (session !== appState.gameSessionId) return;
    entry.evalBefore = evalBefore;
  }

  let evalAfter = getTerminalEval(entry.fenAfter, appState.variant);
  if (evalAfter) {
    evalEngine.setCached(is960 ? `960:${entry.fenAfter}` : entry.fenAfter, evalAfter);
    if (token === evalAnalyzeToken && appState.viewIdx === -1) {
      appState.latestEval = evalAfter;
      hooks.syncEvalBar();
    }
  } else {
    evalAfter = await evalEngine.analyzePosition(entry.fenAfter, {
      depth: 12,
      movetime: 360,
      preempt: false,
      chess960: is960,
      onUpdate: (live) => {
        if (session === appState.gameSessionId && token === evalAnalyzeToken && appState.viewIdx === -1) {
          appState.latestEval = live;
          hooks.syncEvalBar();
        }
      },
    });
  }

  if (session !== appState.gameSessionId || !evalAfter) return;
  entry.evalAfter = evalAfter;

  if (token === evalAnalyzeToken && appState.viewIdx === -1) {
    appState.latestEval = evalAfter;
    hooks.syncEvalBar();
  }

  if (evalBefore?.bestMove) {
    entry.bestMoveUci = evalBefore.bestMove;
    const bm = rulesBefore.uciToMove(evalBefore.bestMove);
    if (bm) entry.bestMoveSan = rulesBefore.toSAN(bm);
  }

  const clsRes = classifyPlayedMove({
    fenBefore: entry.fenBefore,
    fenAfter: entry.fenAfter,
    move: entry.move,
    uci: entry.uci,
    san: entry.san,
    evalBefore,
    evalAfter,
    sanHistory,
  });

  entry.classification = clsRes.classification;
  entry.epBefore = clsRes.epBefore;
  entry.epAfter = clsRes.epAfter;
  entry.epLoss = clsRes.epLoss;
  entry.coachText = generateCoachComment({
    san: entry.san,
    classification: clsRes.classification,
    move: entry.move,
    bestMoveSan: entry.bestMoveSan,
    openingName: entry.openingName,
  });

  // Update threat arrow if enabled
  if (appState.settings.showThreatArrow && appState.active && appState.game.turn === appState.userColor) {
    const threat = await evalEngine.analyzeThreat(entry.fenAfter, is960);
    if (session === appState.gameSessionId) {
      appState.threatUci = threat;
    }
  }

  if (appState.phase === 'playing' && (appState.mode === 'bot' || appState.mode === 'coach' || appState.mode === 'pvp')) {
    const bot = getBotById(appState.selectedBotId);
    const mover = entry.move.piece[0] as Color;
    if (appState.mode === 'coach' && mover === appState.userColor && ['mistake', 'miss', 'blunder'].includes(entry.classification)) {
      appState.coachRetryPending = true;
    }

    let text = entry.coachText;
    if (appState.mode === 'bot' && bot && appState.settings.botChatEnabled && mover !== appState.userColor) {
      if (['mistake', 'blunder'].includes(entry.classification)) text = pickBotQuip(bot, 'blunder');
      else if (entry.san.endsWith('+')) text = pickBotQuip(bot, 'check');
      else if (entry.move.captured) text = pickBotQuip(bot, 'capture');
    }

    appState.coachStatus = {
      classification: entry.classification,
      text,
    };
    hooks.renderBoard();
    hooks.syncPanel();
  }
}

export async function triggerBotMove(session: number): Promise<void> {
  appState.thinking = true;
  hooks.syncPlayerBars();

  const botColor: Color = appState.userColor === 'w' ? 'b' : 'w';
  const lastEntry = appState.game.history[appState.game.history.length - 1];
  const legalMoves = appState.game.legalMoves(botColor);
  const botRemainingMs = botColor === 'w' ? appState.whiteMs : appState.blackMs;

  const uci = await botEngine.chooseMove(appState.game.toFEN(), {
    elo: appState.elo,
    botColor,
    legalMoves,
    plyCount: appState.game.history.length,
    isInCheck: appState.game.inCheck(botColor),
    lastWasCapture: Boolean(lastEntry?.move.captured),
    timeControlSec: getTimeControl().baseSec,
    botRemainingMs,
    variant: appState.variant,
    checksGiven: appState.game.checksGiven,
  });

  if (session !== appState.gameSessionId || !appState.active) return;

  appState.thinking = false;
  hooks.syncPlayerBars();

  const move = (uci && appState.game.uciToMove(uci)) || legalMoves[0];
  if (!move) return;

  commitStandardMove(move);

  if (appState.active && appState.premove && appState.game.turn === appState.userColor) {
    const pm = appState.premove;
    appState.premove = null;
    const candidates = appState.game
      .legalMoves(appState.userColor)
      .filter((m) => m.from.r === pm.from.r && m.from.c === pm.from.c && m.to.r === pm.to.r && m.to.c === pm.to.c);

    if (candidates.length > 0) {
      const chosen = candidates.find((m) => m.promotion === 'Q') || candidates[0];
      window.setTimeout(() => {
        if (session === appState.gameSessionId && appState.active) {
          commitStandardMove(chosen);
        }
      }, 90);
    } else {
      hooks.renderBoard();
    }
  }
}

export function finishMatch(winner: Color | 'draw', reason: string): void {
  appState.active = false;
  appState.thinking = false;
  appState.premove = null;
  appState.resultOutcome = { winner, reason };
  reportOnlineEnd(winner, reason);
  botEngine.cancel();
  clearClockTimer();
  sound.gameEnd();

  const bot = getBotById(appState.selectedBotId);
  const wLabel =
    appState.mode === 'pvp'
      ? appState.pvpWhiteName || 'White'
      : appState.userColor === 'w'
      ? appState.profile.name || 'You'
      : appState.mode === 'coach'
      ? `Coach (${appState.elo})`
      : `${bot ? bot.name : 'Stockfish'} (${appState.elo})`;
  const bLabel =
    appState.mode === 'pvp'
      ? appState.pvpBlackName || 'Black'
      : appState.userColor === 'b'
      ? appState.profile.name || 'You'
      : appState.mode === 'coach'
      ? `Coach (${appState.elo})`
      : `${bot ? bot.name : 'Stockfish'} (${appState.elo})`;

  const resultStr: '1-0' | '0-1' | '1/2-1/2' = winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2';

  // Archive & record stats for genuine played games (>2 plies)
  if (
    (appState.mode === 'bot' || appState.mode === 'coach' || appState.mode === 'pvp') &&
    appState.game.history.length >= 2
  ) {
    const op = detectOpeningRich(appState.game);
    saveGameToArchive({
      id: `g-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      mode: appState.mode,
      variant: appState.variant,
      whiteName: wLabel,
      blackName: bLabel,
      userColor: appState.userColor,
      opponentElo: appState.mode === 'pvp' ? undefined : appState.elo,
      result: resultStr,
      winner,
      reason,
      openingEco: op.eco,
      openingName: op.name,
      movesCount: Math.ceil(appState.game.history.length / 2),
      timeControl: getTimeControl().label,
      pgn: appState.game.toPGN({ white: wLabel, black: bLabel, result: resultStr }),
    });

    appState.stats = recordGameResult(
      appState.stats,
      winner,
      appState.userColor,
      appState.mode === 'bot' || appState.mode === 'coach',
      Boolean(bot?.isAdaptive)
    );
  }

  hooks.syncPlayerBars();
  hooks.syncClocks();
  hooks.syncEvalBar();
  hooks.syncPanel();

  const overlay = document.getElementById('gameover-overlay');
  const titleEl = document.getElementById('gameover-title');
  const reasonEl = document.getElementById('gameover-reason');
  const headerEl = document.getElementById('gameover-header');
  const playersEl = document.getElementById('gameover-players');
  if (!overlay || !titleEl || !reasonEl || !headerEl || !playersEl) return;

  headerEl.className = 'cc-gameover-header';
  if (winner === 'draw') {
    titleEl.textContent = 'Draw';
    headerEl.classList.add('is-draw');
  } else if (appState.online) {
    const won = winner === appState.online.color;
    titleEl.textContent = won ? 'You Won!' : 'You Lost';
    if (!won) headerEl.classList.add('is-loss');
  } else if (appState.mode === 'pvp') {
    titleEl.textContent = winner === 'w' ? `${appState.pvpWhiteName || 'White'} Won` : `${appState.pvpBlackName || 'Black'} Won`;
  } else if (winner === appState.userColor) {
    titleEl.textContent = 'You Won!';
  } else {
    titleEl.textContent = `${bot ? bot.name : 'Stockfish'} (${appState.elo}) Won`;
    headerEl.classList.add('is-loss');
  }

  reasonEl.textContent = `by ${reason}`;
  const scoreStr = winner === 'w' ? '1 - 0' : winner === 'b' ? '0 - 1' : '1/2 - 1/2';
  playersEl.innerHTML = `<span>${escapeHtml(wLabel)}</span><span>${scoreStr}</span><span>${escapeHtml(bLabel)}</span>`;
  overlay.classList.remove('is-hidden');
}

function startClockLoop(): void {
  clearClockTimer();
  if (getTimeControl().baseSec === 0) return;
  appState.lastTickAt = performance.now();

  setClockTimer(() => {
    if (!appState.active || appState.game.history.length === 0) {
      appState.lastTickAt = performance.now();
      return;
    }
    const now = performance.now();
    const delta = now - appState.lastTickAt;
    appState.lastTickAt = now;

    if (appState.game.turn === 'w') {
      appState.whiteMs = Math.max(0, appState.whiteMs - delta);
      if (!appState.lowWarnedW && appState.whiteMs > 0 && appState.whiteMs <= 10000) {
        appState.lowWarnedW = true;
        sound.tenSeconds();
      }
      if (appState.whiteMs === 0) {
        finishMatch('b', 'Timeout');
        return;
      }
    } else {
      appState.blackMs = Math.max(0, appState.blackMs - delta);
      if (!appState.lowWarnedB && appState.blackMs > 0 && appState.blackMs <= 10000) {
        appState.lowWarnedB = true;
        sound.tenSeconds();
      }
      if (appState.blackMs === 0) {
        finishMatch('w', 'Timeout');
        return;
      }
    }
    hooks.syncClocks();
  }, 100);
}

export function jumpToPly(idx: number): void {
  const h = appState.game.history;
  if (!h.length) return;
  appState.variation = null;
  appState.viewIdx = idx >= h.length - 1 ? -1 : idx;
  appState.selected = null;
  appState.legalForSelected = [];
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncEvalBar();
  hooks.syncPanel();
  if (appState.mode === 'analysis') hooks.updateAnalysisEngine?.();
}

export function stepHistory(dir: 'first' | 'prev' | 'next' | 'last'): void {
  if (appState.mode === 'analysis' && appState.variation) {
    const v = appState.variation;
    if (dir === 'prev' && v.cursor > 0) {
      v.cursor--;
    } else if (dir === 'next' && v.cursor < v.moves.length - 1) {
      v.cursor++;
    } else if (dir === 'first' || (dir === 'prev' && v.cursor === 0)) {
      appState.variation = null;
    } else if (dir === 'last') {
      v.cursor = v.moves.length - 1;
    }
    hooks.renderBoard();
    hooks.syncPlayerBars();
    hooks.syncEvalBar();
    hooks.syncPanel();
    hooks.updateAnalysisEngine?.();
    return;
  }

  const h = appState.game.history;
  if (!h.length) return;
  const cur = appState.viewIdx === -1 ? h.length - 1 : appState.viewIdx;

  if (dir === 'first') appState.viewIdx = -2;
  else if (dir === 'prev') appState.viewIdx = cur <= 0 ? -2 : cur - 1;
  else if (dir === 'next') {
    if (cur === -2) appState.viewIdx = 0;
    else if (cur >= h.length - 1) appState.viewIdx = -1;
    else appState.viewIdx = cur + 1;
  } else {
    appState.viewIdx = -1;
  }

  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncEvalBar();
  hooks.syncPanel();
  if (appState.mode === 'analysis') hooks.updateAnalysisEngine?.();
}

export function flipBoard(): void {
  appState.flipped = !appState.flipped;
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncClocks();
  hooks.syncEvalBar();
}

function handleResignClick(): void {
  if (!appState.active) return;
  if (!appState.resignConfirm) {
    appState.resignConfirm = true;
    hooks.syncPanel();
    return;
  }
  const loser: Color = appState.online ? appState.online.color : appState.mode === 'pvp' ? appState.game.turn : appState.userColor;
  finishMatch(loser === 'w' ? 'b' : 'w', 'Resignation');
}

function handleUndoClick(): void {
  if (!appState.active || !appState.game.history.length) return;
  if (appState.online) {
    showToast('Takebacks are not available in online games.');
    return;
  }
  if (!appState.settings.allowTakebacks) {
    showToast('Takebacks are disabled in Settings.');
    return;
  }

  appState.gameSessionId++;
  botEngine.cancel();
  appState.thinking = false;
  appState.premove = null;
  appState.hintUci = null;
  appState.threatUci = null;
  appState.selected = null;
  appState.legalForSelected = [];
  appState.viewIdx = -1;
  appState.coachRetryPending = false;

  if (appState.mode === 'bot' || appState.mode === 'coach' || appState.mode === 'drill') {
    appState.game.undoMove();
    if (appState.game.turn !== appState.userColor && appState.game.history.length > 0) {
      appState.game.undoMove();
    }
  } else {
    appState.game.undoMove();
    if (appState.settings.autoFlipPvp) {
      appState.flipped = appState.game.turn === 'b';
    }
  }

  appState.coachStatus = {
    classification: null,
    text: 'Move taken back. Find a stronger move!',
  };

  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncClocks();
  hooks.syncPanel();
  if (appState.variant !== 'fogofwar') {
    evalEngine.analyzePosition(appState.game.toFEN(), {
      depth: 12,
      movetime: 300,
      chess960: appState.variant === 'chess960',
      onUpdate: (live) => {
        appState.latestEval = live;
        hooks.syncEvalBar();
      },
    });
  }
}

export async function handleHintClick(): Promise<void> {
  if (!appState.active || ((appState.mode === 'bot' || appState.mode === 'coach') && appState.thinking)) {
    showToast('Hint is available on your turn.');
    return;
  }
  if (appState.variant === 'fogofwar') {
    showToast('Hints are disabled in Fog of War.');
    return;
  }
  const bestUci = await evalEngine.getHint(appState.game.toFEN(), appState.variant === 'chess960');
  if (!bestUci) return;
  appState.hintUci = bestUci;
  const m = appState.game.uciToMove(bestUci);
  const san = m ? appState.game.toSAN(m) : bestUci;
  showToast(`Best move: ${san}`);
  hooks.renderBoard();
}
