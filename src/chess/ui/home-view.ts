import { UI_ICONS } from '../icons';
import { getGamesArchive } from '../storage';
import { getDailyPuzzle, getSyncPuzzles, loadPuzzlesLibrary } from '../data/puzzles-loader';
import { getDisplayName, joinOnlineRoom, openOnlineDialog } from '../online';
import { appState, escapeHtml, hooks, showToast } from '../state';
import type { RouteId } from '../types';

/** Shown in the "What's new" card. Newest first; add a line here when something ships. */
const UPDATED_ON = 'Nov 27, 2026';
const WHATS_NEW: { title: string; body: string; isNew: boolean }[] = [
  {
    title: 'Online 1v1 by room code',
    body: 'Create a room, share the 6-digit code and play anyone, anywhere. No account, no link to send.',
    isNew: true,
  },
  {
    title: 'Multiple premoves',
    body: 'Queue up to five premoves while your opponent thinks. Right-click the board to clear them.',
    isNew: true,
  },
  {
    title: 'Post-game highlights',
    body: 'When a game ends you see your best move types and your biggest mistake, counted up on the result card.',
    isNew: true,
  },
  {
    title: 'Fresh look',
    body: 'A roomier Play Hub, a new logo and a simpler Play panel with the computer level below 1v1.',
    isNew: false,
  },
];

export function renderHomeDashboard(container: HTMLElement): void {
  const games = getGamesArchive();
  const s = appState.stats;
  const winPct = s.gamesPlayed ? Math.round((s.wins / s.gamesPlayed) * 100) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const dailyDone = s.dailySolvedDates.includes(today);
  const dailyPuz = getDailyPuzzle(getSyncPuzzles(), today);

  const statTiles: { label: string; value: string; sub: string }[] = [
    { label: 'Games played', value: String(s.gamesPlayed), sub: `${s.wins}W · ${s.draws}D · ${s.losses}L` },
    { label: 'Win rate', value: `${winPct}%`, sub: s.gamesPlayed ? 'across all games' : 'play a game to start' },
    { label: 'Puzzle rating', value: String(s.puzzleRating), sub: `Best streak ${s.bestPuzzleStreak}` },
    {
      label: 'Learning',
      value: `${s.completedLessons.length}/15`,
      sub: `${s.completedDrills.length}/20 drills done`,
    },
  ];

  const quickCards: {
    route: RouteId | 'online';
    title: string;
    sub: string;
    icon: keyof typeof UI_ICONS;
    badge?: string;
    featured?: boolean;
  }[] = [
    {
      route: 'online',
      title: 'Play Online',
      sub: 'Private 6-digit room code. Play a friend anywhere.',
      icon: 'pvp',
      badge: 'New',
      featured: true,
    },
    {
      route: 'play-bots',
      title: 'Play Computer',
      sub: `Stockfish 19 (250–3200 Elo)`,
      icon: 'cpu',
    },
    {
      route: 'puzzles-daily',
      title: 'Daily Puzzle',
      sub: dailyDone ? 'Today’s puzzle solved' : `Rating ${dailyPuz.rating} · 5 hearts`,
      icon: 'daily',
      badge: dailyDone ? 'Solved' : 'Today',
    },
    {
      route: 'puzzles-rush',
      title: 'Puzzle Rush',
      sub: `Best today: ${s.rushTodayBest} · Record: ${Math.max(s.rushBest3, s.rushBest5, s.rushBestSurvival)}`,
      icon: 'rush',
    },
    {
      route: 'train-analysis',
      title: 'Analysis Board',
      sub: 'Engine lines, opening explorer & board editor',
      icon: 'analysis',
    },
    {
      route: 'learn-lessons',
      title: 'Lessons',
      sub: `${s.completedLessons.length}/15 courses completed`,
      icon: 'learn',
    },
    {
      route: 'train-vision',
      title: 'Vision Trainer',
      sub: `Best 30s score: ${Math.max(s.visionBestCoords, s.visionBestMoves, s.visionBestBoth)}`,
      icon: 'vision',
    },
    {
      route: 'play-variants',
      title: 'Chess Variants',
      sub: 'Chess960, King of the Hill, 3-Check & Fog',
      icon: 'variants',
    },
  ];

  container.innerHTML = `
    <div class="cc-page-shell cc-hm">
      <div class="cc-hm-banner cc-hm-rise" style="--i:0">
        <span class="cc-hm-banner-label">Your Chess.nova name is:</span>
        <strong class="cc-hm-banner-name" id="home-display-name">${escapeHtml(getDisplayName())}</strong>
        <button type="button" class="cc-btn-secondary cc-btn-sm cc-hm-banner-btn" id="home-new-name">New name</button>
      </div>

      <div class="cc-hm-top">
        <section class="cc-hm-hero cc-hm-rise" style="--i:0">
          <div class="cc-hm-eyebrow">Welcome back</div>
          <h1 class="cc-hm-title">Play a friend,<br /><span>anywhere in the world.</span></h1>
          <p class="cc-hm-lead">Share a 6-digit code and you're in. No account, no link to send, no matchmaking.</p>
          <div class="cc-hm-cta">
            <button type="button" class="cc-btn-primary cc-hm-online" id="home-online">
              ${UI_ICONS.pvp}<span>Play online</span>
            </button>
            <form class="cc-hm-join" id="home-join-form" autocomplete="off">
              <input type="text" id="home-join-code" inputmode="numeric" maxlength="7" placeholder="Enter code" aria-label="6-digit room code" />
              <button type="submit" class="cc-btn-secondary">Join</button>
            </form>
          </div>
          <div class="cc-hm-links">
            <button type="button" class="cc-text-link" id="home-quick-play">Play the computer</button>
            <span aria-hidden="true">·</span>
            <button type="button" class="cc-text-link" id="home-local-pvp">Pass &amp; play</button>
            <span aria-hidden="true">·</span>
            <button type="button" class="cc-text-link" id="home-edit-profile">Your stats</button>
          </div>
        </section>

        <aside class="cc-hm-news cc-hm-rise" style="--i:1" aria-label="What's new">
          <div class="cc-hm-news-head">
            <h2>What's new</h2>
            <span class="cc-hm-updated">Updated ${UPDATED_ON}</span>
          </div>
          <ul class="cc-hm-news-list">
            ${WHATS_NEW.map(
              (n) => `
              <li>
                <span class="cc-hm-news-dot${n.isNew ? ' is-new' : ''}"></span>
                <div>
                  <div class="cc-hm-news-title">${escapeHtml(n.title)}${n.isNew ? '<span class="cc-pill is-green">New</span>' : ''}</div>
                  <div class="cc-hm-news-body">${escapeHtml(n.body)}</div>
                </div>
              </li>`
            ).join('')}
          </ul>
        </aside>
      </div>

      <div class="cc-hm-stats">
        ${statTiles
          .map(
            (t, i) => `
          <div class="cc-hm-stat cc-hm-rise" style="--i:${i + 2}">
            <div class="cc-hm-stat-label">${t.label}</div>
            <div class="cc-hm-stat-value">${t.value}</div>
            <div class="cc-hm-stat-sub">${escapeHtml(t.sub)}</div>
          </div>`
          )
          .join('')}
      </div>

      <div class="cc-page-section">
        <div class="cc-page-section-head">
          <h2>Modes &amp; Tools</h2>
        </div>
        <div class="cc-dash-grid">
          ${quickCards
            .map(
              (c, i) => `
            <button type="button" class="cc-dash-card cc-hm-rise${c.featured ? ' is-featured' : ''}" style="--i:${i + 6}" data-home-route="${c.route}">
              <span class="cc-dash-icon">${UI_ICONS[c.icon]}</span>
              <span class="cc-dash-info">
                <span class="cc-dash-title">
                  <span>${escapeHtml(c.title)}</span>
                  ${c.badge ? `<span class="cc-pill ${c.featured || (dailyDone && c.route === 'puzzles-daily') ? 'is-green' : ''}">${c.badge}</span>` : ''}
                </span>
                <span class="cc-dash-sub">${escapeHtml(c.sub)}</span>
              </span>
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="cc-page-section">
        <div class="cc-page-section-head">
          <h2>Recent Games</h2>
          <button type="button" class="cc-text-link" id="home-view-archive">
            <span>View Full Archive (${games.length})</span>
            ${UI_ICONS.chevronRight}
          </button>
        </div>
        ${
          games.length === 0
            ? `<div class="cc-empty-card">No games yet. Play a friend online or take on Stockfish and your games save here automatically for Game Review.</div>`
            : `<div class="cc-games-table">
                ${games
                  .slice(0, 8)
                  .map(
                    (g) => `
                  <div class="cc-game-row">
                    <div class="cc-game-main">
                      <span class="cc-game-badge ${g.winner === g.userColor ? 'is-win' : g.winner === 'draw' ? 'is-draw' : 'is-loss'}">
                        ${g.winner === 'draw' ? 'Draw' : g.winner === g.userColor || g.mode === 'pvp' ? g.result : 'Loss'}
                      </span>
                      <div>
                        <div class="cc-game-players">${escapeHtml(g.whiteName)} vs ${escapeHtml(g.blackName)}</div>
                        <div class="cc-game-meta">${escapeHtml(g.openingName)} · ${g.movesCount} moves · ${g.variant !== 'standard' ? g.variant.toUpperCase() + ' · ' : ''}${g.date}</div>
                      </div>
                    </div>
                    <div class="cc-game-actions">
                      <button type="button" class="cc-btn-secondary cc-btn-sm" data-home-review="${g.id}">Review</button>
                      <button type="button" class="cc-btn-secondary cc-btn-sm" data-home-analyze="${g.id}">Analyze</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>
    </div>
  `;

  document.getElementById('home-new-name')?.addEventListener('click', () => {
    const nameEl = document.getElementById('home-display-name');
    if (!nameEl) return;
    nameEl.textContent = getDisplayName(true);
    nameEl.classList.remove('is-fresh');
    void nameEl.offsetWidth; // restart the pop animation
    nameEl.classList.add('is-fresh');
  });
  document.getElementById('home-online')?.addEventListener('click', openOnlineDialog);
  document.getElementById('home-quick-play')?.addEventListener('click', () => hooks.navigateTo('play-bots'));
  document.getElementById('home-local-pvp')?.addEventListener('click', () => hooks.navigateTo('play-pvp'));
  document.getElementById('home-edit-profile')?.addEventListener('click', () => hooks.navigateTo('more-stats'));
  document.getElementById('home-view-archive')?.addEventListener('click', () => hooks.navigateTo('more-archive'));

  const joinInput = document.getElementById('home-join-code') as HTMLInputElement | null;
  joinInput?.addEventListener('input', () => {
    const digits = joinInput.value.replace(/\D/g, '').slice(0, 6);
    joinInput.value = digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
  });
  document.getElementById('home-join-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const digits = (joinInput?.value ?? '').replace(/\D/g, '');
    if (digits.length !== 6) {
      showToast('Enter the 6-digit room code.');
      joinInput?.focus();
      return;
    }
    void joinOnlineRoom(digits);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-home-route]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.homeRoute === 'online') openOnlineDialog();
      else hooks.navigateTo(b.dataset.homeRoute as RouteId);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-home-review]').forEach((b) => {
    b.addEventListener('click', () => {
      const g = getGamesArchive().find((x) => x.id === b.dataset.homeReview);
      if (g) hooks.loadReviewPgn?.(g.pgn, { white: g.whiteName, black: g.blackName });
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-home-analyze]').forEach((b) => {
    b.addEventListener('click', () => {
      const g = getGamesArchive().find((x) => x.id === b.dataset.homeAnalyze);
      if (g) hooks.loadAnalysisPgn?.(g.pgn);
    });
  });

  loadPuzzlesLibrary().then(() => {
    // Warm up puzzles silently
  });
}
