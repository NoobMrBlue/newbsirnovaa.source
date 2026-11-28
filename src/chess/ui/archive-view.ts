import { UI_ICONS } from '../icons';
import { getDisplayName } from '../online';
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
  persistStats,
  showToast,
} from '../state';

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

const RING_LEN = 2 * Math.PI * 52;

function resultRing(wins: number, draws: number, losses: number): string {
  const total = wins + draws + losses;
  const parts = [
    { n: wins, color: '#81b64c' },
    { n: draws, color: '#8b8987' },
    { n: losses, color: '#ca3431' },
  ];
  let offset = 0;
  const arcs = parts
    .filter((p) => p.n > 0)
    .map((p) => {
      const len = (p.n / total) * RING_LEN;
      const arc = `<circle class="cc-st-arc" cx="70" cy="70" r="52" fill="none" stroke="${p.color}" stroke-width="16" stroke-dasharray="${len.toFixed(2)} ${(RING_LEN - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`;
      offset += len;
      return arc;
    })
    .join('');
  return `<svg class="cc-st-ring" viewBox="0 0 140 140" role="img" aria-label="Win, draw and loss split">
    <circle cx="70" cy="70" r="52" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="16" />
    <g transform="rotate(-90 70 70)">${arcs}</g>
  </svg>`;
}

function progressRow(label: string, done: number, total: number, color: string): string {
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return `
    <div class="cc-st-prog">
      <div class="cc-st-prog-head"><span>${label}</span><strong>${done}<em>/${total}</em></strong></div>
      <div class="cc-st-bar"><span style="width:${pct}%;background:${color}"></span></div>
    </div>`;
}

export function renderStatsProfilePage(container: HTMLElement): void {
  const s = appState.stats;
  const games = getGamesArchive();
  const winPct = s.gamesPlayed ? Math.round((s.wins / s.gamesPlayed) * 100) : 0;
  const rushBest = Math.max(s.rushBest3, s.rushBest5, s.rushBestSurvival);
  const visionBest = Math.max(s.visionBestCoords, s.visionBestMoves, s.visionBestBoth);
  const puzzleTotal = s.puzzleSolved + s.puzzleFailed;
  const puzzleAcc = puzzleTotal ? Math.round((s.puzzleSolved / puzzleTotal) * 100) : 0;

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
  const maxOpening = topOpenings[0]?.count ?? 1;

  // Last ten results, newest first
  const form = games.slice(0, 10).map((g) => (g.winner === 'draw' ? 'D' : g.winner === g.userColor ? 'W' : 'L'));

  const tiles: { icon: keyof typeof UI_ICONS; label: string; value: string; sub: string; tone: string }[] = [
    { icon: 'play', label: 'Games played', value: String(s.gamesPlayed), sub: `${s.wins}W · ${s.draws}D · ${s.losses}L`, tone: '#81b64c' },
    { icon: 'puzzles', label: 'Puzzle rating', value: String(s.puzzleRating), sub: `Best streak ${s.bestPuzzleStreak}`, tone: '#e0a526' },
    { icon: 'rush', label: 'Rush best', value: String(rushBest), sub: `3m ${s.rushBest3} · 5m ${s.rushBest5} · ∞ ${s.rushBestSurvival}`, tone: '#e58f2a' },
    { icon: 'vision', label: 'Vision best', value: String(visionBest), sub: '30 second sprints', tone: '#4ba3eb' },
  ];

  container.innerHTML = `
    <div class="cc-page-shell cc-st">
      <header class="cc-st-hero cc-hm-rise" style="--i:0">
        <div class="cc-st-hero-main">
          <span class="cc-st-hero-icon">${UI_ICONS.brandPawn}</span>
          <div>
            <div class="cc-hm-eyebrow">Your progress</div>
            <h1 class="cc-st-title">Stats</h1>
            <div class="cc-st-sub">Playing as <strong>${escapeHtml(getDisplayName())}</strong> · Adaptive bot Elo <strong>${s.adaptiveElo}</strong></div>
          </div>
        </div>
        <div class="cc-st-actions">
          <button type="button" class="cc-btn-secondary" id="stats-export-json">Export backup</button>
          <button type="button" class="cc-btn-secondary cc-st-danger" id="stats-reset-btn">Reset stats</button>
        </div>
      </header>

      <div class="cc-st-tiles">
        ${tiles
          .map(
            (t, i) => `
          <div class="cc-st-tile cc-hm-rise" style="--i:${i + 1};--tone:${t.tone}">
            <span class="cc-st-tile-icon">${UI_ICONS[t.icon]}</span>
            <div>
              <div class="cc-st-tile-label">${t.label}</div>
              <div class="cc-st-tile-value">${t.value}</div>
              <div class="cc-st-tile-sub">${escapeHtml(t.sub)}</div>
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div class="cc-st-row">
        <section class="cc-st-card cc-hm-rise" style="--i:5">
          <h2>Results</h2>
          <div class="cc-st-donut">
            <div class="cc-st-ring-wrap">
              ${resultRing(s.wins, s.draws, s.losses)}
              <div class="cc-st-ring-center"><strong>${winPct}%</strong><span>win rate</span></div>
            </div>
            <ul class="cc-st-legend">
              <li><i style="background:#81b64c"></i>Wins<b>${s.wins}</b></li>
              <li><i style="background:#8b8987"></i>Draws<b>${s.draws}</b></li>
              <li><i style="background:#ca3431"></i>Losses<b>${s.losses}</b></li>
            </ul>
          </div>
          <div class="cc-st-formrow">
            <span class="cc-st-formlabel">Recent form</span>
            ${
              form.length
                ? `<span class="cc-st-form">${form.map((f) => `<i class="is-${f}" title="${f === 'W' ? 'Win' : f === 'D' ? 'Draw' : 'Loss'}">${f}</i>`).join('')}</span>`
                : '<span class="cc-st-muted">No games yet</span>'
            }
          </div>
        </section>

        <section class="cc-st-card cc-hm-rise" style="--i:6">
          <h2>Training progress</h2>
          <div class="cc-st-progs">
            ${progressRow('Lessons', s.completedLessons.length, 15, '#4ba3eb')}
            ${progressRow('Drills', s.completedDrills.length, 20, '#81b64c')}
            ${progressRow('Solo levels', s.completedSolo.length, 20, '#e58f2a')}
          </div>
          <div class="cc-st-mini">
            <div><strong>${s.puzzleSolved}</strong><span>puzzles solved</span></div>
            <div><strong>${puzzleAcc}%</strong><span>puzzle accuracy</span></div>
            <div><strong>${s.dailySolvedDates.length}</strong><span>daily puzzles</span></div>
          </div>
        </section>
      </div>

      <section class="cc-st-card cc-hm-rise" style="--i:7">
        <h2>Most played openings</h2>
        ${
          topOpenings.length === 0
            ? `<div class="cc-st-empty">${UI_ICONS.news}<span>Play a few games and your favourite openings show up here.</span></div>`
            : `<div class="cc-st-openings">
                ${topOpenings
                  .map((o) => {
                    const wr = Math.round((o.wins / o.count) * 100);
                    return `
                  <div class="cc-st-opening">
                    <div class="cc-st-opening-head">
                      <span>${escapeHtml(o.name)}</span>
                      <b>${o.count} game${o.count === 1 ? '' : 's'} · ${wr}% W</b>
                    </div>
                    <div class="cc-st-bar"><span style="width:${Math.max(6, Math.round((o.count / maxOpening) * 100))}%"></span></div>
                  </div>`;
                  })
                  .join('')}
              </div>`
        }
      </section>
    </div>
  `;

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

  // Two clicks to reset, so a stray tap can't wipe everything.
  const resetBtn = document.getElementById('stats-reset-btn');
  let resetArmed: number | undefined;
  resetBtn?.addEventListener('click', () => {
    if (resetArmed === undefined) {
      resetBtn.textContent = 'Click again to confirm';
      resetArmed = window.setTimeout(() => {
        resetBtn.textContent = 'Reset stats';
        resetArmed = undefined;
      }, 3000);
      return;
    }
    window.clearTimeout(resetArmed);
    persistStats(resetAllProgress());
    showToast('Local stats & archive reset.');
    renderStatsProfilePage(container);
  });
}
