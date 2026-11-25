import { ChessRules } from '../chess-rules';
import { UI_ICONS } from '../icons';
import { getPieceImgUrl, PIECE_SETS } from '../pieces';
import { sound, SOUND_THEMES } from '../sound';
import {
  applySettingsToDom,
  appState,
  BOARD_THEMES,
  escapeHtml,
  hooks,
  persistSettings,
  showToast,
} from '../state';
import type { BoardThemeId, ChessSettings, PieceSetId, SoundThemeId } from '../types';

export function openSettingsModal(): void {
  const modal = document.getElementById('settings-modal');
  const body = document.getElementById('settings-modal-body');
  if (!modal || !body) return;
  const s = appState.settings;

  body.innerHTML = `
    <div>
      <div class="cc-section-label">Piece Set (${PIECE_SETS.length})</div>
      <div class="cc-themes-grid">
        ${PIECE_SETS.map(
          (ps) => `
          <button type="button" class="cc-theme-btn ${s.pieceSet === ps.id ? 'is-active' : ''}" data-set-piece="${ps.id}">
            <img class="cc-piece-thumb" src="${getPieceImgUrl('wN', ps.id)}" alt="" />
            <span>${ps.name}</span>
          </button>
        `
        ).join('')}
      </div>
    </div>

    <div>
      <div class="cc-section-label">Board Theme (${BOARD_THEMES.length})</div>
      <div class="cc-themes-grid">
        ${BOARD_THEMES.map(
          (t) => `
          <button type="button" class="cc-theme-btn ${s.boardTheme === t.id ? 'is-active' : ''}" data-set-theme="${t.id}">
            <span class="cc-theme-swatch">
              <span style="background:${t.light}"></span>
              <span style="background:${t.dark}"></span>
              <span style="background:${t.dark}"></span>
              <span style="background:${t.light}"></span>
            </span>
            <span>${t.name}</span>
          </button>
        `
        ).join('')}
      </div>
    </div>

    <div>
      <div class="cc-section-label">Sound Pack (${SOUND_THEMES.length})</div>
      <div class="cc-tc-grid">
        ${SOUND_THEMES.map(
          (st) => `
          <button type="button" class="cc-tc-btn ${s.soundTheme === st.id ? 'is-active' : ''}" data-set-sound-theme="${st.id}">${st.name}</button>
        `
        ).join('')}
      </div>
    </div>

    <div class="cc-settings-two-col">
      <div>
        <div class="cc-section-label">Coordinates</div>
        <div class="cc-color-grid">
          ${(['inside', 'outside', 'off'] as const)
            .map(
              (m) => `
            <button type="button" class="cc-tc-btn ${s.coordsMode === m ? 'is-active' : ''}" data-set-coords="${m}" style="text-transform:capitalize;">${m}</button>
          `
            )
            .join('')}
        </div>
      </div>

      <div>
        <div class="cc-section-label">Animation Speed</div>
        <div class="cc-color-grid">
          ${(['normal', 'fast', 'off'] as const)
            .map(
              (sp) => `
            <button type="button" class="cc-tc-btn ${s.animationSpeed === sp ? 'is-active' : ''}" data-set-anim="${sp}" style="text-transform:capitalize;">${sp}</button>
          `
            )
            .join('')}
        </div>
      </div>
    </div>

    <div>
      <div class="cc-section-label">Analysis MultiPV Lines</div>
      <div class="cc-color-grid">
        ${[1, 2, 3]
          .map(
            (n) => `
          <button type="button" class="cc-tc-btn ${s.analysisMultiPV === n ? 'is-active' : ''}" data-set-multipv="${n}">${n} ${n === 1 ? 'Line' : 'Lines'}</button>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="cc-card">
      ${[
        ['soundEnabled', 'Move Sound Effects'],
        ['showEvalBar', 'Instant Evaluation Bar'],
        ['showBadges', 'Move Classification Badges'],
        ['showCoach', 'Coach Speech Bubble'],
        ['showLegalMoves', 'Show Legal Move Dots'],
        ['highlightLastMove', 'Highlight Last Move'],
        ['premovesEnabled', 'Enable Premoves'],
        ['autoPromoteQueen', 'Always Promote to Queen'],
        ['confirmMoves', 'Confirm Moves Before Submitting'],
        ['allowTakebacks', 'Allow Takebacks / Undo'],
        ['botChatEnabled', 'Bot Chat Reactions'],
        ['focusMode', 'Focus Mode (Hide Left Sidebar)'],
      ]
        .map(
          ([key, label]) => `
        <div class="cc-toggle-row">
          <span>${label}</span>
          <button type="button" class="cc-switch ${(s as unknown as Record<string, boolean>)[key] ? 'is-on' : ''}" data-set-toggle="${key}"></button>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="cc-card">
      <div class="cc-section-label">Keyboard Shortcuts</div>
      <div class="cc-shortcuts-grid">
        <span><kbd>←</kbd> / <kbd>→</kbd> Step moves</span>
        <span><kbd>↑</kbd> / <kbd>↓</kbd> Start / End</span>
        <span><kbd>F</kbd> Flip board</span>
        <span><kbd>Z</kbd> Focus Mode</span>
        <span><kbd>H</kbd> Hint</span>
        <span><kbd>Esc</kbd> Close modal</span>
      </div>
    </div>

    <button type="button" class="cc-btn-secondary" id="settings-open-credits" style="width:100%;">
      ${UI_ICONS.info}
      <span>Credits &amp; Contributors</span>
    </button>
  `;

  body.querySelectorAll<HTMLButtonElement>('[data-set-piece]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.pieceSet = b.dataset.setPiece as PieceSetId;
      persistSettings();
      applySettingsToDom();
      hooks.renderBoard();
      hooks.syncPlayerBars();
      hooks.syncPanel();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.boardTheme = b.dataset.setTheme as BoardThemeId;
      persistSettings();
      applySettingsToDom();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-sound-theme]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.soundTheme = b.dataset.setSoundTheme as SoundThemeId;
      persistSettings();
      applySettingsToDom();
      sound.moveSelf();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-coords]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.coordsMode = b.dataset.setCoords as ChessSettings['coordsMode'];
      persistSettings();
      applySettingsToDom();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-anim]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.animationSpeed = b.dataset.setAnim as ChessSettings['animationSpeed'];
      persistSettings();
      applySettingsToDom();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-multipv]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.settings.analysisMultiPV = Number(b.dataset.setMultipv) || 3;
      persistSettings();
      hooks.updateAnalysisEngine?.();
      hooks.syncPanel();
      openSettingsModal();
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-set-toggle]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.setToggle as keyof ChessSettings;
      (appState.settings as unknown as Record<string, boolean>)[k] = !appState.settings[k];
      persistSettings();
      applySettingsToDom();
      hooks.renderBoard();
      hooks.syncPanel();
      openSettingsModal();
    });
  });

  document.getElementById('settings-open-credits')?.addEventListener('click', () => {
    modal.classList.add('is-hidden');
    openCreditsModal();
  });

  modal.classList.remove('is-hidden');
}

export function openCreditsModal(): void {
  const modal = document.getElementById('credits-modal');
  const body = document.getElementById('credits-modal-body');
  if (!modal || !body) return;

  const sources = [
    {
      name: 'GiorgioMegrelli / chess.com-boards-and-pieces',
      url: 'https://github.com/GiorgioMegrelli/chess.com-boards-and-pieces',
      desc: '10 piece sets (Neo, Classic, Wood, Neo Wood, Tournament, Vintage, Marble, Glass, Icy Sea, Alpha) and 10 board textures, originally from Chess.com. Property of their owners; not covered by this site\'s license.',
      tag: 'Third-party',
    },
    {
      name: 'Orivoir / scraping-sound-effects-chess.com',
      url: 'https://github.com/Orivoir/scraping-sound-effects-chess.com',
      desc: '6 sound themes (Standard, Marble, Metal, Nature, Newspaper & Space), originally from Chess.com. Property of their owners; not covered by this site\'s license.',
      tag: 'Third-party',
    },
    {
      name: 'Stockfish 19 & nmrugg / stockfish.js',
      url: 'https://github.com/nmrugg/stockfish.js',
      desc: 'Single-threaded WebAssembly engine powering opponent Elo, Chess960, MultiPV Analysis & Game Review.',
      tag: 'GPLv3 Engine',
    },
    {
      name: 'Lichess CC0 Puzzle Database & lichess-org/chess-openings',
      url: 'https://database.lichess.org/#puzzles',
      desc: '600 curated tactical puzzles and 3,726 ECO opening book lines (7,672 EPDs) under CC0 1.0.',
      tag: 'CC0 1.0 Data',
    },
    {
      name: 'wdeloo / Brilliant-Chess & T-Julsgaard / Chess-Review',
      url: 'https://github.com/wdeloo/Brilliant-Chess',
      desc: 'Open-source inspiration for expected-points move classification, opening data & Game Review workflows.',
      tag: 'MIT / GPLv3',
    },
    {
      name: 'Chess.com brand resources & Rubik / Montserrat fonts',
      url: 'https://www.chess.com/article/view/chess-com-brand-resources',
      desc: 'Pawn logo, navigation icons, move-classification badges, time-control and variant icons from Chess.com, property of Chess.com and not covered by this site\'s license. Rubik & Montserrat are open-source fonts (OFL), self-hosted.',
      tag: 'Third-party',
    },
  ];

  body.innerHTML = `
    <div>
      <div class="cc-section-label">Contributor</div>
      <a href="https://masonmau.com" target="_blank" rel="noopener noreferrer" class="cc-credit-hero">
        <div>
          <div class="cc-credit-hero-name">Mason Mau</div>
          <div class="cc-credit-hero-url">masonmau.com</div>
          <div class="cc-credit-item-desc" style="color:#d6d5d3;margin-top:4px;">
            Chess.nova interface, Stockfish 19 integration, MultiPV Analysis, Variants, Puzzles suite &amp; Game Review.
          </div>
        </div>
        <span style="width:18px;height:18px;color:#a3d160;flex-shrink:0;">${UI_ICONS.externalLink}</span>
      </a>
    </div>

    <div>
      <div class="cc-section-label">Assets, Engine &amp; Open-Source Credits</div>
      <div class="cc-credit-list">
        ${sources
          .map(
            (src) => `
          <a href="${src.url}" target="_blank" rel="noopener noreferrer" class="cc-credit-item">
            <div>
              <div class="cc-credit-item-title">${escapeHtml(src.name)}</div>
              <div class="cc-credit-item-desc">${escapeHtml(src.desc)}</div>
            </div>
            <span class="cc-credit-tag">${escapeHtml(src.tag)}</span>
          </a>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  modal.classList.remove('is-hidden');
}

export function openShareModal(): void {
  const modal = document.getElementById('share-modal');
  const body = document.getElementById('share-modal-body');
  if (!modal || !body) return;

  const fen = appState.game.toFEN();
  const pgn = appState.game.toPGN({
    white:
      appState.mode === 'bot' || appState.mode === 'coach'
        ? appState.userColor === 'w'
          ? appState.profile.name || 'You'
          : `Stockfish ${appState.elo}`
        : appState.pvpWhiteName,
    black:
      appState.mode === 'bot' || appState.mode === 'coach'
        ? appState.userColor === 'b'
          ? appState.profile.name || 'You'
          : `Stockfish ${appState.elo}`
        : appState.pvpBlackName,
  });

  body.innerHTML = `
    <div>
      <div class="cc-section-label">Current FEN</div>
      <div style="display:flex;gap:8px;">
        <input type="text" class="cc-input" id="share-fen-input" value="${escapeHtml(fen)}" />
        <button type="button" class="cc-btn-secondary" id="copy-fen-btn" style="flex-shrink:0;">Copy</button>
      </div>
      <button type="button" class="cc-btn-secondary" id="load-fen-btn" style="width:100%;margin-top:8px;">Load FEN Into Board</button>
    </div>

    <div>
      <div class="cc-section-label">PGN (Paste &amp; Load or Export)</div>
      <textarea class="cc-input" id="share-pgn-text" rows="6" style="resize:vertical;font-family:monospace;font-size:12px;">${escapeHtml(pgn)}</textarea>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px;">
        <button type="button" class="cc-btn-secondary" id="copy-pgn-btn">Copy PGN</button>
        <button type="button" class="cc-btn-secondary" id="load-pgn-btn">Load PGN</button>
        <button type="button" class="cc-btn-secondary" id="dl-pgn-btn">Download .pgn</button>
      </div>
    </div>
  `;

  document.getElementById('copy-fen-btn')?.addEventListener('click', () => {
    const val = (document.getElementById('share-fen-input') as HTMLInputElement).value;
    navigator.clipboard?.writeText(val).then(() => showToast('FEN copied.')).catch(() => showToast('Copy failed.'));
  });

  document.getElementById('load-fen-btn')?.addEventListener('click', () => {
    const val = (document.getElementById('share-fen-input') as HTMLInputElement).value.trim();
    const test = new ChessRules();
    if (!test.loadFEN(val)) {
      showToast('Invalid or illegal FEN position.');
      return;
    }
    modal.classList.add('is-hidden');
    hooks.loadAnalysisFen?.(val);
    showToast('FEN loaded into Analysis.');
  });

  document.getElementById('copy-pgn-btn')?.addEventListener('click', () => {
    const txt = (document.getElementById('share-pgn-text') as HTMLTextAreaElement).value;
    navigator.clipboard?.writeText(txt).then(() => showToast('PGN copied.')).catch(() => showToast('Copy failed.'));
  });

  document.getElementById('load-pgn-btn')?.addEventListener('click', () => {
    const txt = (document.getElementById('share-pgn-text') as HTMLTextAreaElement).value.trim();
    const test = new ChessRules();
    const res = test.loadPGN(txt);
    if (!res.ok) {
      showToast(res.error || 'Could not parse PGN.');
      return;
    }
    modal.classList.add('is-hidden');
    hooks.loadAnalysisPgn?.(txt);
    showToast('PGN loaded into Analysis.');
  });

  document.getElementById('dl-pgn-btn')?.addEventListener('click', () => {
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessnova-${Date.now()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  });

  modal.classList.remove('is-hidden');
}
