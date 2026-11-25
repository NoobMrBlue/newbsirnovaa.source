// Light/dark mode plus the theme modes (Default / Autumn / Midnight).
//
// The saved choices are restored before first paint by the inline script in
// BaseLayout.astro; this module only wires up the controls. The mode is
// stored on <html data-easter> ('autumn' | 'midnight', absent for Default)
// because it started life as an easter egg on the name.

const root = document.documentElement;
const THEME_KEY = 'newbsirnovaa-theme';
const SEASON_KEY = 'newbsirnovaa-season';
/** The seasonal palette. Change this plus the seasonal CSS tokens to rotate it. */
const SEASON = 'autumn';
const seasonLabel = SEASON.charAt(0).toUpperCase() + SEASON.slice(1);

type Theme = 'light' | 'dark';
type Mode = 'default' | 'autumn' | 'midnight';

const themeToggle = document.getElementById('theme-toggle');
const themeSwitch = document.getElementById('theme-switch');
const themeColor = document.getElementById('theme-color');
const nameEaster = document.getElementById('name-easter');
const modeButtons = document.querySelectorAll<HTMLElement>('.mode-btn');

const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable in private modes; the controls still work.
  }
};

const currentTheme = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');

const currentMode = (): Mode => {
  if (root.dataset.easter === 'midnight') return 'midnight';
  if (root.dataset.easter === SEASON) return 'autumn';
  return 'default';
};

const syncThemeControls = (theme: Theme) => {
  const dark = theme === 'dark';
  themeToggle?.setAttribute('aria-pressed', String(dark));
  themeToggle?.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  themeSwitch?.setAttribute('aria-checked', String(dark));
  themeColor?.setAttribute('content', dark ? '#191a19' : '#ffffff');
};

/** Midnight has its own browser-chrome colour; other modes follow light/dark. */
const syncThemeMeta = () => {
  if (root.dataset.easter === 'midnight') {
    themeColor?.setAttribute('content', currentTheme() === 'light' ? '#eef2f7' : '#0c1830');
  } else {
    syncThemeControls(currentTheme());
  }
};

const setTheme = (theme: Theme) => {
  root.dataset.theme = theme;
  store(THEME_KEY, theme);
  syncThemeControls(theme);
  syncThemeMeta();
};

const syncModeControls = () => {
  const mode = currentMode();
  nameEaster?.setAttribute('aria-pressed', String(mode === 'autumn'));
  nameEaster?.setAttribute(
    'aria-label',
    mode === 'autumn'
      ? `NewbSirNovaa — turn off the ${seasonLabel} theme`
      : mode === 'midnight'
        ? `NewbSirNovaa — leave the Midnight theme for the ${seasonLabel} theme`
        : `NewbSirNovaa — turn the ${seasonLabel} theme back on`,
  );
  modeButtons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode)));
  syncThemeMeta();
};

const setMode = (mode: Mode) => {
  if (mode === 'midnight') root.dataset.easter = 'midnight';
  else if (mode === 'autumn') root.dataset.easter = SEASON;
  else delete root.dataset.easter;
  store(SEASON_KEY, mode);
  syncModeControls();
};

const isMode = (value: string | undefined): value is Mode =>
  value === 'default' || value === 'autumn' || value === 'midnight';

export const initTheme = () => {
  const toggleTheme = () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  themeToggle?.addEventListener('click', toggleTheme);
  themeSwitch?.addEventListener('click', toggleTheme);

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (isMode(btn.dataset.mode)) setMode(btn.dataset.mode);
    });
  });

  // Clicking the name: outside Midnight it toggles Autumn on/off. Inside
  // Midnight one click steps back out into the seasonal theme.
  nameEaster?.addEventListener('click', () => {
    const mode = currentMode();
    if (mode === 'midnight') setMode('autumn');
    else setMode(mode === 'autumn' ? 'default' : 'autumn');
  });
  nameEaster?.addEventListener('dblclick', (event) => event.preventDefault());

  // Typing NOVA (capital letters only) anywhere jumps straight into Midnight.
  // Only real character keys count, so it never interferes with typing.
  const novaBuffer: string[] = [];
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    novaBuffer.push(event.key);
    if (novaBuffer.length > 4) novaBuffer.shift();
    if (novaBuffer.join('') === 'NOVA' && currentMode() !== 'midnight') {
      novaBuffer.length = 0;
      setMode('midnight');
    }
  });

  syncThemeControls(currentTheme());
  syncModeControls();
};
