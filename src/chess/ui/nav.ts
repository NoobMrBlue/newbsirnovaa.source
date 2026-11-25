import { UI_ICONS } from '../icons';
import { AVATAR_BLACK, AVATAR_COACH, AVATAR_ENGINE, AVATAR_USER, AVATAR_WHITE } from '../pieces';
import { appState, escapeHtml, hooks, persistSettings } from '../state';
import type { NavSection, RouteId } from '../types';

interface FlyoutItem {
  route: RouteId;
  label: string;
  desc: string;
  icon: keyof typeof UI_ICONS;
}

interface NavFlyoutConfig {
  section: NavSection;
  title: string;
  items: FlyoutItem[];
}

const FLYOUT_MENUS: Record<Exclude<NavSection, 'home'>, NavFlyoutConfig> = {
  play: {
    section: 'play',
    title: 'Play Chess',
    items: [
      { route: 'play-bots', label: 'Play Bots', desc: 'Stockfish 19 (250–3200 Elo) & personalities', icon: 'cpu' },
      { route: 'play-coach', label: 'Play Coach', desc: 'Guided game with real-time advice & retry', icon: 'coach' },
      { route: 'play-pvp', label: '1v1 Pass & Play', desc: 'Play locally on one board with clocks', icon: 'pvp' },
      { route: 'play-variants', label: 'Chess Variants', desc: 'Chess960, King of the Hill, 3-Check & Fog', icon: 'variants' },
      { route: 'play-hub', label: 'Play Hub', desc: 'Browse all play modes in one place', icon: 'play' },
    ],
  },
  puzzles: {
    section: 'puzzles',
    title: 'Puzzles',
    items: [
      { route: 'puzzles-rated', label: 'Rated Puzzles', desc: '600+ tactical positions scaled to your Elo', icon: 'puzzles' },
      { route: 'puzzles-daily', label: 'Daily Puzzle', desc: 'Solve today’s featured puzzle & build streaks', icon: 'daily' },
      { route: 'puzzles-rush', label: 'Puzzle Rush', desc: 'Beat the 3m, 5m, or Survival 3-strike clock', icon: 'rush' },
      { route: 'puzzles-custom', label: 'Custom Puzzles', desc: 'Filter by theme, rating band, or missed sets', icon: 'customPuzzles' },
      { route: 'more-solo', label: 'Solo Chess', desc: 'Capture every piece until one remains', icon: 'solo' },
    ],
  },
  learn: {
    section: 'learn',
    title: 'Learn',
    items: [
      { route: 'learn-lessons', label: 'Lessons', desc: 'Interactive Beginner to Advanced courses', icon: 'learn' },
      { route: 'learn-openings', label: 'Openings', desc: 'Explore theory for 1. e4, 1. d4 & flanks', icon: 'openings' },
      { route: 'learn-rules', label: 'Rules & Terms', desc: 'How to play & searchable chess glossary', icon: 'rules' },
    ],
  },
  train: {
    section: 'train',
    title: 'Train & Analyze',
    items: [
      { route: 'train-analysis', label: 'Analysis Board', desc: 'MultiPV Stockfish lines, threats & book explorer', icon: 'analysis' },
      { route: 'train-review', label: 'Game Review', desc: 'CAPS accuracy, graph, key moments & retry', icon: 'review' },
      { route: 'train-editor', label: 'Board Editor', desc: 'Set up custom FEN positions & analyze vs bot', icon: 'boardEditor' },
      { route: 'train-practice', label: 'Practice Drills', desc: 'Essential mates, tactics & master games', icon: 'practice' },
      { route: 'train-endgames', label: 'Endgames', desc: 'Lucena, Philidor & key king+pawn drills', icon: 'endgames' },
      { route: 'train-vision', label: 'Vision', desc: '30-second board coordinates & move speed test', icon: 'vision' },
    ],
  },
  more: {
    section: 'more',
    title: 'Archive & Tools',
    items: [
      { route: 'more-archive', label: 'Game Archive', desc: 'Review or export any of your saved games', icon: 'archive' },
      { route: 'more-stats', label: 'Profile & Stats', desc: 'Accuracy trends, records & rating insights', icon: 'stats' },
      { route: 'more-solo', label: 'Solo Chess', desc: '20 capture-chain single-player puzzles', icon: 'solo' },
      { route: 'home', label: 'Home Dashboard', desc: 'Overview of activity and quick launch', icon: 'home' },
    ],
  },
};

let hideFlyoutTimer: number | null = null;

function cancelHideFlyout(): void {
  if (hideFlyoutTimer !== null) {
    window.clearTimeout(hideFlyoutTimer);
    hideFlyoutTimer = null;
  }
}

function scheduleHideFlyout(): void {
  cancelHideFlyout();
  hideFlyoutTimer = window.setTimeout(() => {
    const el = document.getElementById('nav-flyout');
    if (el) el.classList.add('is-hidden');
  }, 150);
}

export function hideFlyoutImmediately(): void {
  cancelHideFlyout();
  const el = document.getElementById('nav-flyout');
  if (el) el.classList.add('is-hidden');
}

function showFlyout(section: Exclude<NavSection, 'home'>): void {
  cancelHideFlyout();
  const el = document.getElementById('nav-flyout');
  const cfg = FLYOUT_MENUS[section];
  if (!el || !cfg) return;

  el.innerHTML = `
    <div class="cc-flyout-head">${escapeHtml(cfg.title)}</div>
    <div class="cc-flyout-list">
      ${cfg.items
        .map(
          (item) => `
        <button type="button" class="cc-flyout-item ${appState.route === item.route ? 'is-active' : ''}" data-flyout-route="${item.route}">
          <span class="cc-flyout-icon">${UI_ICONS[item.icon]}</span>
          <span class="cc-flyout-text">
            <span class="cc-flyout-label">${escapeHtml(item.label)}</span>
            <span class="cc-flyout-desc">${escapeHtml(item.desc)}</span>
          </span>
        </button>
      `
        )
        .join('')}
    </div>
  `;

  el.querySelectorAll<HTMLButtonElement>('[data-flyout-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.flyoutRoute as RouteId;
      hideFlyoutImmediately();
      hooks.navigateTo(target);
    });
  });

  el.classList.remove('is-hidden');
}

export function syncNavRail(): void {
  document.querySelectorAll<HTMLButtonElement>('.cc-nav-btn[data-nav]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === appState.nav);
  });

  const profBtn = document.getElementById('rail-profile-btn');
  if (profBtn) {
    const avatars = {
      user: AVATAR_USER,
      white: AVATAR_WHITE,
      black: AVATAR_BLACK,
      coach: AVATAR_COACH,
      engine: AVATAR_ENGINE,
    };
    const avatarHtml = avatars[appState.profile.avatar] || AVATAR_USER;
    profBtn.innerHTML = `
      <span class="cc-rail-profile-avatar">${avatarHtml}</span>
      <span class="cc-meta-label">${escapeHtml(appState.profile.name || 'Guest')}</span>
    `;
  }
}

/** Rail layout (≥960px, chess.com's 60em breakpoint) vs the stacked mobile header. */
const wideLayout = window.matchMedia('(min-width: 60em)');

/**
 * Publish the page width without the scrollbar as --page-w. The stacked
 * layout sizes the full-width board from it; 100vw would include the
 * scrollbar and push the board past the right edge.
 */
function trackPageWidth(): void {
  const root = document.documentElement;
  const update = () => root.style.setProperty('--page-w', `${root.clientWidth}px`);
  update();
  new ResizeObserver(update).observe(root);
}

/** Stacked layout: the hamburger opens the section list as a drawer. */
function initMobileMenu(): void {
  const rail = document.querySelector<HTMLElement>('.cc-rail');
  const toggle = document.getElementById('rail-menu-toggle');
  if (!rail || !toggle) return;

  const setOpen = (open: boolean) => {
    rail.classList.toggle('is-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  toggle.addEventListener('click', () => setOpen(!rail.classList.contains('is-menu-open')));
  // Close after picking a section, on Escape, on an outside tap, or when the
  // window grows back into the rail layout.
  rail.querySelectorAll('.cc-nav-btn').forEach((btn) => btn.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') setOpen(false);
  });
  document.addEventListener('click', (ev) => {
    if (rail.classList.contains('is-menu-open') && !rail.contains(ev.target as Node)) setOpen(false);
  });
  wideLayout.addEventListener('change', () => setOpen(false));
}

export function initNavigation(): void {
  trackPageWidth();
  initMobileMenu();

  const brand = document.getElementById('brand-home');
  brand?.addEventListener('click', (ev) => {
    ev.preventDefault();
    hideFlyoutImmediately();
    hooks.navigateTo('home');
  });

  const flyoutEl = document.getElementById('nav-flyout');
  flyoutEl?.addEventListener('mouseenter', cancelHideFlyout);
  flyoutEl?.addEventListener('mouseleave', scheduleHideFlyout);

  const defaultRouteMap: Record<NavSection, RouteId> = {
    home: 'home',
    play: 'play-hub',
    puzzles: 'puzzles-rated',
    learn: 'learn-lessons',
    train: 'train-analysis',
    more: 'more-archive',
  };

  document.querySelectorAll<HTMLButtonElement>('.cc-nav-btn[data-nav]').forEach((btn) => {
    const sec = btn.dataset.nav as NavSection;
    btn.addEventListener('click', () => {
      hideFlyoutImmediately();
      hooks.navigateTo(defaultRouteMap[sec] || 'home');
    });
    if (sec !== 'home') {
      btn.addEventListener('mouseenter', () => {
        if (wideLayout.matches && !appState.settings.focusMode) {
          showFlyout(sec);
        }
      });
      btn.addEventListener('mouseleave', scheduleHideFlyout);
    }
  });

  document.getElementById('rail-profile-btn')?.addEventListener('click', () => {
    hideFlyoutImmediately();
    hooks.navigateTo('more-stats');
  });

  document.getElementById('rail-focus-btn')?.addEventListener('click', () => {
    appState.settings.focusMode = !appState.settings.focusMode;
    persistSettings();
    document.body.classList.toggle('is-focus-mode', appState.settings.focusMode);
    document.getElementById('rail-focus-btn')?.classList.toggle('is-on', appState.settings.focusMode);
    document.getElementById('focus-exit-btn')?.classList.toggle('is-hidden', !appState.settings.focusMode);
  });

  document.getElementById('focus-exit-btn')?.addEventListener('click', () => {
    appState.settings.focusMode = false;
    persistSettings();
    document.body.classList.remove('is-focus-mode');
    document.getElementById('rail-focus-btn')?.classList.remove('is-on');
    document.getElementById('focus-exit-btn')?.classList.add('is-hidden');
  });

  syncNavRail();
}
