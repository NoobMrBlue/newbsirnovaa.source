import { UI_ICONS } from '../icons';
import { getAvatarSvg } from '../pieces';
import {
  clearGamesArchive,
  deleteArchivedGame,
  exportAllBackupJson,
  getGamesArchive,
  resetAllProgress,
} from '../storage';
import {
  appState,
  escapeHtml,
  hooks,
  persistProfile,
  persistStats,
  showToast,
} from '../state';
import { syncNavRail } from './nav';
import type { AvatarId } from '../types';

let archiveFilter: 'all' | 'bot' | 'pvp' | 'variants' | 'wins' | 'losses' | 'draws' = 'all';

export function renderArchivePage(container: HTMLElement): void {
  const allGames = getGamesArchive();
  const filtered = allGames.filter((g) => {
    if (archiveFilter === 'bot') return g.mode === 'bot' || g.mode === 'coach';
    if (archiveFilter === 'pvp') return g.mode === 'pvp';
    if (archiveFilter === 'variants') return g.variant !== 'standard';
    if (archiveFilter === 'wins') return g.winner === g.userColor;
    if (archiveFilter === 'losses') return g.winner !== 'draw' && g.winner !== g.userColor;
    if (archiveFilter === 'draws') return g.winner === 'draw';
    return true;
  });

  container.innerHTML = `
    <div class="cc-page-shell">
      <div class="cc-page-header">
        <div>
          <h1>Game Archive</h1>
          <p>${allGames.length} local games saved in browser storage. Open any game straight into Game Review or Analysis.</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="cc-btn-secondary" id="arch-import-btn">Import PGN</button>
          ${allGames.length ? `<button type="button" class="cc-btn-secondary" id="arch-clear-btn">Clear Archive</button>` : ''}
        </div>
      </div>

      <div class="cc-filter-pills">
        ${(
          [
            ['all', 'All Games'],
            ['bot', 'vs Computer / Coach'],
            ['pvp', '1v1 Local'],
            ['variants', 'Variants'],
            ['wins', 'Wins'],
            ['losses', 'Losses'],
            ['draws', 'Draws'],
          ] as const
        )
          .map(
            ([f, lbl]) => `
          <button type="button" class="cc-chip ${archiveFilter === f ? 'is-active' : ''}" data-af="${f}">${lbl}</button>
        `
          )
          .join('')}
      </div>

      ${
        filtered.length === 0
          ? `<div class="cc-empty-card">No matching games found. Complete a game in Play or import a PGN in Analysis!</div>`
          : `<div class="cc-games-table">
              ${filtered
                .map(
                  (g) => `
                <div class="cc-game-row">
                  <div class="cc-game-main">
                    <span class="cc-game-badge ${g.winner === g.userColor ? 'is-win' : g.winner === 'draw' ? 'is-draw' : 'is-loss'}">
                      ${g.result}
                    </span>
                    <div>
                      <div class="cc-game-players">${escapeHtml(g.whiteName)} vs ${escapeHtml(g.blackName)}</div>
                      <div class="cc-game-meta">
                        ${escapeHtml(g.openingName)} · ${escapeHtml(g.reason)} · ${g.movesCount} moves · ${escapeHtml(g.timeControl)} · ${g.date}
                      </div>
                    </div>
                  </div>
                  <div class="cc-game-actions">
                    <button type="button" class="cc-btn-primary cc-btn-sm" data-arch-rev="${g.id}">Review</button>
                    <button type="button" class="cc-btn-secondary cc-btn-sm" data-arch-ana="${g.id}">Analyze</button>
                    <button type="button" class="cc-btn-secondary cc-btn-sm" data-arch-pgn="${g.id}">PGN</button>
                    <button type="button" class="cc-icon-mini" data-arch-del="${g.id}" title="Delete">${UI_ICONS.trash}</button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
      }
    </div>
  `;

  document.getElementById('arch-import-btn')?.addEventListener('click', () => {
    hooks.navigateTo('train-analysis');
    appState.analysisTab = 'import';
    hooks.syncPanel();
  });

  document.getElementById('arch-clear-btn')?.addEventListener('click', () => {
    clearGamesArchive();
    showToast('Game archive cleared.');
    renderArchivePage(container);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-af]').forEach((b) => {
    b.addEventListener('click', () => {
      archiveFilter = b.dataset.af as typeof archiveFilter;
      renderArchivePage(container);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-arch-rev]').forEach((b) => {
    b.addEventListener('click', () => {
      const g = getGamesArchive().find((x) => x.id === b.dataset.archRev);
      if (g) hooks.loadReviewPgn?.(g.pgn, { white: g.whiteName, black: g.blackName });
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-arch-ana]').forEach((b) => {
    b.addEventListener('click', () => {
      const g = getGamesArchive().find((x) => x.id === b.dataset.archAna);
      if (g) hooks.loadAnalysisPgn?.(g.pgn);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-arch-pgn]').forEach((b) => {
    b.addEventListener('click', () => {
      const g = getGamesArchive().find((x) => x.id === b.dataset.archPgn);
      if (!g) return;
      const blob = new Blob([g.pgn], { type: 'application/x-chess-pgn' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chessnova-${g.id}.pgn`;
      a.click();
      URL.revokeObjectURL(url);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-arch-del]').forEach((b) => {
    b.addEventListener('click', () => {
      deleteArchivedGame(b.dataset.archDel!);
      renderArchivePage(container);
    });
  });
}

export function renderStatsProfilePage(container: HTMLElement): void {
  const s = appState.stats;
  const p = appState.profile;
  const games = getGamesArchive();
  const winPct = s.gamesPlayed ? Math.round((s.wins / s.gamesPlayed) * 100) : 0;
  const drawPct = s.gamesPlayed ? Math.round((s.draws / s.gamesPlayed) * 100) : 0;
  const lossPct = Math.max(0, 100 - winPct - drawPct);

  // Aggregate top played openings
  const openingMap = new Map<string, { name: string; count: number; wins: number }>();
  for (const g of games) {
    const k = g.openingName || 'Custom Play';
    const entry = openingMap.get(k) || { name: k, count: 0, wins: 0 };
    entry.count++;
    if (g.winner === g.userColor) entry.wins++;
    openingMap.set(k, entry);
  }
  const topOpenings = Array.from(openingMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const avatars: AvatarId[] = ['user', 'white', 'black', 'coach', 'engine'];

  container.innerHTML = `
    <div class="cc-page-shell">
      <div class="cc-home-hero">
        <div class="cc-home-profile">
          <div class="cc-home-avatar">${getAvatarSvg(p.avatar)}</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div class="cc-section-label" style="margin:0;">Local Player Profile</div>
            <div style="display:flex;gap:8px;align-items:center;">
              <input type="text" class="cc-input" id="prof-name-input" value="${escapeHtml(p.name)}" maxlength="24" style="max-width:210px;" />
              <button type="button" class="cc-btn-primary cc-btn-sm" id="prof-save-btn">Save</button>
            </div>
            <div style="display:flex;gap:6px;">
              ${avatars
                .map(
                  (av) => `
                <button type="button" class="cc-avatar-pick ${p.avatar === av ? 'is-active' : ''}" data-pick-avatar="${av}">
                  ${getAvatarSvg(av)}
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="cc-btn-secondary" id="stats-export-json">Export JSON Backup</button>
          <button type="button" class="cc-btn-secondary" id="stats-reset-btn">Reset All Stats</button>
        </div>
      </div>

      <div class="cc-stats-cards">
        <div class="cc-acc-card">
          <div class="cc-section-label">Games Played</div>
          <div class="cc-acc-val is-white">${s.gamesPlayed}</div>
          <div class="cc-acc-est">${s.wins}W · ${s.draws}D · ${s.losses}L</div>
        </div>
        <div class="cc-acc-card">
          <div class="cc-section-label">Puzzle Rating</div>
          <div class="cc-acc-val is-white">${s.puzzleRating}</div>
          <div class="cc-acc-est">Best Streak: ${s.bestPuzzleStreak}</div>
        </div>
        <div class="cc-acc-card">
          <div class="cc-section-label">Puzzle Rush Best</div>
          <div class="cc-acc-val is-black" style="border-color:#e58f2a;">${Math.max(s.rushBest3, s.rushBest5, s.rushBestSurvival)}</div>
          <div class="cc-acc-est">3m:${s.rushBest3} · 5m:${s.rushBest5} · Surv:${s.rushBestSurvival}</div>
        </div>
        <div class="cc-acc-card">
          <div class="cc-section-label">Vision Sprint Best</div>
          <div class="cc-acc-val is-black" style="border-color:#4ba3eb;">${Math.max(s.visionBestCoords, s.visionBestMoves, s.visionBestBoth)}</div>
          <div class="cc-acc-est">30s Coordinate Sprint</div>
        </div>
      </div>

      <div class="cc-rules-grid">
        <div class="cc-opening-fullcard">
          <h3 style="margin:0;font-size:15px;color:#fff;">Match Result Breakdown</h3>
          <div class="cc-wdl-bar" style="height:14px;">
            <div style="width:${winPct}%;background:#81b64c;" title="Wins ${winPct}%"></div>
            <div style="width:${drawPct}%;background:#7c7a77;" title="Draws ${drawPct}%"></div>
            <div style="width:${lossPct}%;background:#ca3431;" title="Losses ${lossPct}%"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#c7c6c2;font-weight:700;">
            <span style="color:#81b64c;">Wins ${winPct}%</span>
            <span>Draws ${drawPct}%</span>
            <span style="color:#ff7769;">Losses ${lossPct}%</span>
          </div>
          <div style="font-size:12.5px;color:#9e9d9a;">
            Training Progress: <strong>${s.completedLessons.length}/15</strong> Lessons · <strong>${s.completedDrills.length}/20</strong> Drills · <strong>${s.completedSolo.length}/20</strong> Solo Levels · Adaptive Bot Elo: <strong>${s.adaptiveElo}</strong>
          </div>
        </div>

        <div class="cc-opening-fullcard">
          <h3 style="margin:0;font-size:15px;color:#fff;">Most Played Openings</h3>
          ${
            topOpenings.length === 0
              ? `<div style="font-size:12.5px;color:#8b8987;">Play a few games to populate your opening repertoire insights.</div>`
              : `<div style="display:flex;flex-direction:column;gap:6px;">
                  ${topOpenings
                    .map(
                      (o) => `
                    <div style="display:flex;justify-content:space-between;font-size:12.5px;padding:6px 8px;background:#262522;border-radius:4px;">
                      <span style="color:#fff;font-weight:600;">${escapeHtml(o.name)}</span>
                      <span style="color:#a3d160;font-weight:700;">${o.count} games (${Math.round((o.wins / o.count) * 100)}% W)</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('prof-save-btn')?.addEventListener('click', () => {
    const val = (document.getElementById('prof-name-input') as HTMLInputElement).value.trim() || 'Guest';
    persistProfile({ ...appState.profile, name: val });
    syncNavRail();
    showToast('Profile saved.');
  });

  container.querySelectorAll<HTMLButtonElement>('[data-pick-avatar]').forEach((b) => {
    b.addEventListener('click', () => {
      persistProfile({ ...appState.profile, avatar: b.dataset.pickAvatar as AvatarId });
      syncNavRail();
      renderStatsProfilePage(container);
    });
  });

  document.getElementById('stats-export-json')?.addEventListener('click', () => {
    const json = exportAllBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessnova-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('stats-reset-btn')?.addEventListener('click', () => {
    persistStats(resetAllProgress());
    showToast('Local stats & archive reset.');
    renderStatsProfilePage(container);
  });
}
