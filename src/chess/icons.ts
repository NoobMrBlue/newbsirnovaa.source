import type { Classification } from './types';

export interface ClassificationMeta {
  id: Classification;
  label: string;
  color: string;
  textColor: string;
  badgeSvg: string;
}

function officialIcon(name: string, extraClass = ''): string {
  const cls = extraClass ? `cc-official-icon ${extraClass}` : 'cc-official-icon';
  return `<img class="${cls}" src="/chess/official/${name}.png" alt="" draggable="false" />`;
}

/**
 * Official Chess.com Game Review move classification badges (real downloaded PNG assets, zero emojis).
 */
export const CLASSIFICATION_META: Record<Classification, ClassificationMeta> = {
  brilliant: {
    id: 'brilliant',
    label: 'Brilliant',
    color: '#26c2a3',
    textColor: '#ffffff',
    badgeSvg: officialIcon('brilliant'),
  },
  great: {
    id: 'great',
    label: 'Great',
    color: '#5c8bb0',
    textColor: '#ffffff',
    badgeSvg: officialIcon('great'),
  },
  best: {
    id: 'best',
    label: 'Best',
    color: '#81b64c',
    textColor: '#ffffff',
    badgeSvg: officialIcon('best'),
  },
  excellent: {
    id: 'excellent',
    label: 'Excellent',
    color: '#96bc4b',
    textColor: '#ffffff',
    badgeSvg: officialIcon('excellent'),
  },
  good: {
    id: 'good',
    label: 'Good',
    color: '#96af8b',
    textColor: '#ffffff',
    badgeSvg: officialIcon('good'),
  },
  book: {
    id: 'book',
    label: 'Book',
    color: '#a88865',
    textColor: '#ffffff',
    badgeSvg: officialIcon('book'),
  },
  forced: {
    id: 'forced',
    label: 'Forced',
    color: '#96af8b',
    textColor: '#ffffff',
    badgeSvg: officialIcon('forced'),
  },
  inaccuracy: {
    id: 'inaccuracy',
    label: 'Inaccuracy',
    color: '#f7c631',
    textColor: '#262421',
    badgeSvg: officialIcon('inaccuracy'),
  },
  mistake: {
    id: 'mistake',
    label: 'Mistake',
    color: '#e58f2a',
    textColor: '#ffffff',
    badgeSvg: officialIcon('mistake'),
  },
  miss: {
    id: 'miss',
    label: 'Miss',
    color: '#ff7769',
    textColor: '#ffffff',
    badgeSvg: officialIcon('miss'),
  },
  blunder: {
    id: 'blunder',
    label: 'Blunder',
    color: '#ca3431',
    textColor: '#ffffff',
    badgeSvg: officialIcon('blunder'),
  },
};

/**
 * Chess.com navigation, mode, time-control, variant & utility icons (official brand PNGs + clean UI glyphs, zero emojis).
 */
export const UI_ICONS = {
  brandPawn: officialIcon('pawn', 'cc-brand-pawn-img'),

  home: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#a3d160" d="M12 3 3 10.5V21h6.2v-6h5.6v6H21V10.5L12 3z"/>
    <path fill="#6d9c3d" d="M12 3v12h2.8v6H21V10.5L12 3z"/>
  </svg>`,

  play: officialIcon('play'),

  puzzles: officialIcon('puzzles'),

  learn: officialIcon('learn'),

  watch: officialIcon('watch'),

  news: officialIcon('news'),

  social: officialIcon('social'),

  train: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.2" cy="10.2" r="6.4" fill="#a8d166" stroke="#75a33e" stroke-width="1.8"/>
    <path fill="#81b64c" d="M10.2 5.2v5h5a5 5 0 0 1-5 5v-5h-5a5 5 0 0 1 5-5z"/>
    <path stroke="#d9d7d2" stroke-width="2.6" stroke-linecap="round" d="m15 15 5 5"/>
  </svg>`,

  more: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="5.5" cy="12" r="2.1" fill="#c7c6c2"/>
    <circle cx="12" cy="12" r="2.1" fill="#c7c6c2"/>
    <circle cx="18.5" cy="12" r="2.1" fill="#c7c6c2"/>
  </svg>`,

  review: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.2" cy="10.2" r="6.4" fill="#a8d166" stroke="#75a33e" stroke-width="1.8"/>
    <path fill="#81b64c" d="M10.2 5.2v5h5a5 5 0 0 1-5 5v-5h-5a5 5 0 0 1 5-5z"/>
    <path stroke="#d9d7d2" stroke-width="2.6" stroke-linecap="round" d="m15 15 5 5"/>
  </svg>`,

  openings: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4ba3eb" d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5z"/>
    <path fill="#2a79bf" d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16h5.5a2.5 2.5 0 0 1 2.5 2.5V5.5z"/>
  </svg>`,

  bullet: officialIcon('bullet'),
  blitz: officialIcon('blitz'),
  rapid: officialIcon('rapid'),

  rush: officialIcon('puzzle-rush'),
  daily: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2.5" fill="#46433f"/><path fill="#81b64c" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5V9H3V6.5z"/><rect x="7" y="2" width="2" height="4" rx="1" fill="#e5e5e3"/><rect x="15" y="2" width="2" height="4" rx="1" fill="#e5e5e3"/><path fill="#f7c631" d="m12 11.4 1.1 2.3 2.5.3-1.8 1.7.4 2.5L12 17l-2.2 1.2.4-2.5-1.8-1.7 2.5-.3L12 11.4z"/></svg>`,
  customPuzzles: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4ba3eb" d="M4 6h10v2H4V6zm14 0h2v2h-2V6zM4 11h4v2H4v-2zm8 0h8v2h-8v-2zM4 16h12v2H4v-2zm16 0h0z"/><circle cx="16" cy="7" r="2.2" fill="#f7c631"/><circle cx="10" cy="12" r="2.2" fill="#81b64c"/><circle cx="17" cy="17" r="2.2" fill="#f5a02c"/></svg>`,

  coach: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="#f0c8a0"/><path fill="#81b64c" d="M5 20c.5-4 3.4-6.2 7-6.2s6.5 2.2 7 6.2H5z"/></svg>`,
  variants: officialIcon('variants'),
  chess960: officialIcon('chess960'),
  koth: officialIcon('koth'),
  threecheck: officialIcon('three-check'),
  fogofwar: officialIcon('fog-of-war'),

  analysis: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#a3d160" d="M4 19h16v2H4v-2zm3-4 4-6 3 4 4-7 2 1-5 8-3-4-3 5-2-1z"/><circle cx="18" cy="6" r="2.2" fill="#f7c631"/></svg>`,
  explorer: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="#4ba3eb" stroke-width="2"/><path fill="#81b64c" d="m15.8 8.2-2.6 5.4-5.4 2.6 2.6-5.4 5.4-2.6z"/></svg>`,
  boardEditor: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="#c7c6c2" stroke-width="1.8"/><rect x="4.5" y="4.5" width="7.5" height="7.5" fill="#ebecd0"/><rect x="12" y="12" width="7.5" height="7.5" fill="#81b64c"/></svg>`,
  practice: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#81b64c" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#f7c631" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="#ca3431"/></svg>`,
  endgames: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f7c631" d="M11 3h2v2h2v2h-2v2.2c1.5.5 2.5 1.8 2.5 3.3 0 1-.4 1.9-1.1 2.6l2.6 3.9H7l2.6-3.9A3.5 3.5 0 0 1 8.5 12.5c0-1.5 1-2.8 2.5-3.3V7H9V5h2V3zM6 20h12v2H6v-2z"/></svg>`,
  vision: officialIcon('watch'),
  solo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f5a02c" d="m12 3 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8L12 3z"/></svg>`,
  archive: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#c7c6c2" d="M13 3a9 9 0 1 0 8.5 12h-2.1A7 7 0 1 1 13 5c1.9 0 3.7.8 4.9 2.1L15 10h6.5V3.5l-2.2 2.2A8.96 8.96 0 0 0 13 3zm-1 5v5.2l4.2 2.5.8-1.3-3.5-2.1V8H12z"/></svg>`,
  stats: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="13" width="4" height="8" rx="1" fill="#4ba3eb"/><rect x="10" y="8" width="4" height="13" rx="1" fill="#81b64c"/><rect x="16" y="4" width="4" height="17" rx="1" fill="#f7c631"/></svg>`,
  rules: officialIcon('news'),

  cpu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#81b64c" d="M9 3v2H7a2 2 0 0 0-2 2v2H3v2h2v2H3v2h2v2a2 2 0 0 0 2 2h2v2h2v-2h2v2h2v-2h2a2 2 0 0 0 2-2v-2h2v-2h-2v-2h2V9h-2V7a2 2 0 0 0-2-2h-2V3h-2v2h-2V3H9zm-2 4h10v10H7V7zm2 2v6h6V9H9z"/></svg>`,
  pvp: officialIcon('social'),
  settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.14 12.94a7.43 7.43 0 0 0 .05-.94c0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.1 7.1 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54a7.1 7.1 0 0 0-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.04.7 1.62.94l.36 2.54c.05.24.26.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.58-.24 1.12-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.48.48 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z"/></svg>`,
  evalBar: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="8" y="12" width="8" height="8" fill="currentColor"/></svg>`,
  focus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9V4h5v2H6v3H4zm14-3h-3V4h5v5h-2V6zM6 18h3v2H4v-5h2v3zm12-3h2v5h-5v-2h3v-3z"/></svg>`,
  flip: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16 17.01V10h-2v7.01h-3L15 21l4-3.99h-3zM9 3 5 6.99h3V14h2V6.99h3L9 3z"/></svg>`,
  resign: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"/></svg>`,
  retry: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-1.76-4.24L13 11h7V4l-2.35 2.35z"/></svg>`,
  hint: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>`,
  first: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.41 16.59 13.82 12l4.59-4.59L17 6l-6 6 6 6zM6 6h2v12H6z"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>`,
  last: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.59 7.41 10.18 12l-4.59 4.59L7 18l6-6-6-6zM16 6h2v12h-2z"/></svg>`,
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`,
  handshake: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11 6h2v2h-2V6zm8.5 3.5-3.2-3.2c-.8-.8-2-.8-2.8 0L12 7.8l-1.5-1.5c-.8-.8-2-.8-2.8 0L4.5 9.5c-.8.8-.8 2 0 2.8l6.1 6.1c.8.8 2 .8 2.8 0l6.1-6.1c.8-.8.8-2 0-2.8z"/></svg>`,
  info: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`,
  externalLink: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zm5 16H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7z"/></svg>`,
  colorRandom: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffffff" d="M3 4h9v16H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path fill="#1e1c1a" d="M12 4h9a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-9V4z"/><path fill="#81b64c" d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#81b64c" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`,
  heartLost: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#45433f" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#81b64c" d="M9.5 16.2 4.8 11.5l1.4-1.4 3.3 3.3 8.3-8.3 1.4 1.4-9.7 9.7z"/></svg>`,
  strike: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e05347" d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3 10.6 10.6 16.9 4.3l1.4 1.4z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`,
  threat: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e05347" d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m10 6-1.4 1.4 4.6 4.6-4.6 4.6L10 18l6-6-6-6z"/></svg>`,
  chevronDown: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6 1.4-1.4z"/></svg>`,
};
