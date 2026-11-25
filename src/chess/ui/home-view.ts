import { UI_ICONS } from '../icons';
import { getGamesArchive } from '../storage';
import { getDailyPuzzle, getSyncPuzzles, loadPuzzlesLibrary } from '../data/puzzles-loader';
import { getAvatarSvg } from '../pieces';
import { appState, escapeHtml, hooks } from '../state';
import type { RouteId } from '../types';

export function renderHomeDashboard(container: HTMLElement): void {
  const games = getGamesArchive();
  const s = appState.stats;
  const winPct = s.gamesPlayed ? Math.round((s.wins / s.gamesPlayed) * 100) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const dailyDone = s.dailySolvedDates.includes(today);
  const dailyPuz = getDailyPuzzle(getSyncPuzzles(), today);

  const quickCards: { route: RouteId; title: string; sub: string; icon: keyof typeof UI_ICONS; badge?: string }[] = [
    {
      route: 'play-bots',
      title: 'Play Bots',
      sub: `Stockfish 19 (250–3200 Elo) · Adaptive: ${s.adaptiveElo}`,
      icon: 'cpu',
    },
    {
      route: 'play-coach',
      title: 'Play Coach',
      sub: 'Live move feedback & blunder retries',
      icon: 'coach',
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
      sub: `Best Today: ${s.rushTodayBest} · Record: ${Math.max(s.rushBest3, s.rushBest5, s.rushBestSurvival)}`,
      icon: 'rush',
    },
    {
      route: 'train-analysis',
      title: 'Analysis Board',
      sub: 'MultiPV lines, book explorer & Board Editor',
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
    <div class="cc-page-shell">
      <div class="cc-home-hero">
        <div class="cc-home-profile">
          <div class="cc-home-avatar">${getAvatarSvg(appState.profile.avatar)}</div>
          <div>
            <div class="cc-home-eyebrow">Welcome back</div>
            <h1 class="cc-home-name">${escapeHtml(appState.profile.name || 'Guest')}</h1>
            <div class="cc-home-stats-strip">
              <span><strong>${s.gamesPlayed}</strong> Games (${winPct}% Win)</span>
              <span><strong>${s.puzzleRating}</strong> Puzzle Rating</span>
              <span><strong>${s.completedLessons.length}</strong>/15 Lessons</span>
              <span><strong>${s.completedDrills.length}</strong>/20 Drills</span>
            </div>
          </div>
        </div>
        <div class="cc-home-hero-actions">
          <button type="button" class="cc-btn-primary" id="home-quick-play" style="padding:0 22px;height:42px;font-size:15px;">Play Computer</button>
          <button type="button" class="cc-btn-secondary" id="home-edit-profile" style="height:42px;">Profile &amp; Stats</button>
        </div>
      </div>

      <div class="cc-page-section">
        <div class="cc-page-section-head">
          <h2>Chess.com Modes &amp; Tools</h2>
        </div>
        <div class="cc-dash-grid">
          ${quickCards
            .map(
              (c) => `
            <button type="button" class="cc-dash-card" data-home-route="${c.route}">
              <span class="cc-dash-icon">${UI_ICONS[c.icon]}</span>
              <span class="cc-dash-info">
                <span class="cc-dash-title">
                  <span>${escapeHtml(c.title)}</span>
                  ${c.badge ? `<span class="cc-pill ${dailyDone && c.route === 'puzzles-daily' ? 'is-green' : ''}">${c.badge}</span>` : ''}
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
            ? `<div class="cc-empty-card">No completed games archived yet. Play against Stockfish or pass-and-play and your games will automatically save here for Game Review.</div>`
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

  document.getElementById('home-quick-play')?.addEventListener('click', () => hooks.navigateTo('play-bots'));
  document.getElementById('home-edit-profile')?.addEventListener('click', () => hooks.navigateTo('more-stats'));
  document.getElementById('home-view-archive')?.addEventListener('click', () => hooks.navigateTo('more-archive'));

  container.querySelectorAll<HTMLButtonElement>('[data-home-route]').forEach((b) => {
    b.addEventListener('click', () => hooks.navigateTo(b.dataset.homeRoute as RouteId));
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
