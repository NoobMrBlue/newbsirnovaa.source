import type { Classification } from './types';

export interface ClassificationMeta {
  id: Classification;
  label: string;
  color: string;
  textColor: string;
  badgeSvg: string;
}

/**
 * Authentic Chess.com Game Review move classification badges (100% crisp SVG, zero emojis).
 */
export const CLASSIFICATION_META: Record<Classification, ClassificationMeta> = {
  brilliant: {
    id: 'brilliant',
    label: 'Brilliant',
    color: '#26c2a3',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#26c2a3" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="M7.6 6.2h2.8l-.6 8.3H8.2L7.6 6.2zm6 0h2.8l-.6 8.3h-1.6l-.6-8.3zM9 18.6a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm6 0a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z"/></svg>`,
  },
  great: {
    id: 'great',
    label: 'Great',
    color: '#5c8bb0',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#5c8bb0" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="M10.4 5.8h3.2l-.7 9.2h-1.8l-.7-9.2zm1.6 13.4a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2z"/></svg>`,
  },
  best: {
    id: 'best',
    label: 'Best',
    color: '#81b64c',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#81b64c" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="m12 5.2 1.9 4.2 4.6.5-3.4 3.1.9 4.5L12 15.2 8 17.5l.9-4.5-3.4-3.1 4.6-.5L12 5.2z"/></svg>`,
  },
  excellent: {
    id: 'excellent',
    label: 'Excellent',
    color: '#96bc4b',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#96bc4b" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="M8.5 10.5H6v7h2.5v-7zm10.2.3c0-.8-.6-1.4-1.4-1.4h-4.1l.6-3.1v-.2c0-.3-.1-.6-.3-.8l-.8-.8-4.2 4.2c-.3.3-.5.7-.5 1.1v6.2c0 .8.7 1.5 1.5 1.5h5.8c.6 0 1.2-.4 1.4-.9l2-4.6c.1-.2.1-.4.1-.6v-.6z"/></svg>`,
  },
  good: {
    id: 'good',
    label: 'Good',
    color: '#96af8b',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#96af8b" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="M10 16.4 5.9 12.3l1.6-1.6 2.5 2.5 6.5-6.5 1.6 1.6-8.1 8.1z"/></svg>`,
  },
  book: {
    id: 'book',
    label: 'Book',
    color: '#a88865',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#a88865" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="M6.5 7.5c1.8 0 3.7.5 4.9 1.4v8.2c-1.2-.8-3.1-1.3-4.9-1.3V7.5zm11 0v8.3c-1.8 0-3.7.5-4.9 1.3V8.9c1.2-.9 3.1-1.4 4.9-1.4z"/></svg>`,
  },
  inaccuracy: {
    id: 'inaccuracy',
    label: 'Inaccuracy',
    color: '#f7c631',
    textColor: '#262421',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#f7c631" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#262421" d="M7.6 14.3c0-1.5.7-2.4 1.9-3.2.8-.6 1.2-1 1.2-1.7 0-.8-.6-1.3-1.5-1.3-.9 0-1.5.5-1.8 1.3l-2-.8C5.9 6.9 7.3 6 9.3 6c2.2 0 3.7 1.2 3.7 3.2 0 1.4-.7 2.3-1.8 3.1-.8.6-1.1 1-1.1 1.7v.4H7.6v-.1zm1.3 4.5a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zM15.2 6.2h2.6l-.5 8.2h-1.6l-.5-8.2zm1.3 12.6a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z"/></svg>`,
  },
  mistake: {
    id: 'mistake',
    label: 'Mistake',
    color: '#e58f2a',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e58f2a" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="M10.5 14.4c0-1.6.7-2.6 2-3.5.9-.6 1.4-1.1 1.4-1.9 0-.9-.7-1.4-1.7-1.4-1 0-1.8.6-2.1 1.5l-2.3-.9C8.4 6.2 10 5.2 12.3 5.2c2.6 0 4.4 1.4 4.4 3.6 0 1.6-.8 2.6-2.1 3.5-.9.7-1.3 1.1-1.3 1.9v.5h-2.8v-.3zm1.5 4.8a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2z"/></svg>`,
  },
  miss: {
    id: 'miss',
    label: 'Miss',
    color: '#ff7769',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ff7769" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="m16.2 9.4-1.6-1.6L12 10.4 9.4 7.8 7.8 9.4l2.6 2.6-2.6 2.6 1.6 1.6 2.6-2.6 2.6 2.6 1.6-1.6-2.6-2.6 2.6-2.6z"/></svg>`,
  },
  blunder: {
    id: 'blunder',
    label: 'Blunder',
    color: '#ca3431',
    textColor: '#ffffff',
    badgeSvg: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ca3431" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><path fill="#fff" d="M6.4 14.3c0-1.4.6-2.2 1.7-3 .7-.5 1.1-.9 1.1-1.5 0-.7-.5-1.1-1.3-1.1-.8 0-1.3.4-1.6 1.2l-1.9-.7C4.9 7.4 6.2 6.5 8 6.5c2 0 3.4 1.1 3.4 2.9 0 1.3-.6 2.1-1.6 2.8-.7.5-1 .9-1 1.5v.4H6.4v-.2zm1.2 4.3a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm6.5-4.3c0-1.4.6-2.2 1.7-3 .7-.5 1.1-.9 1.1-1.5 0-.7-.5-1.1-1.3-1.1-.8 0-1.3.4-1.6 1.2l-1.9-.7c.5-1.8 1.8-2.7 3.6-2.7 2 0 3.4 1.1 3.4 2.9 0 1.3-.6 2.1-1.6 2.8-.7.5-1 .9-1 1.5v.4h-2.4v-.2zm1.2 4.3a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z"/></svg>`,
  },
};

/**
 * Multi-tone Chess.com left-rail & control icons (zero emojis).
 */
export const UI_ICONS = {
  brandPawn: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path fill="#81b64c" d="M16 3a4.3 4.3 0 0 0-4.3 4.3c0 1.5.7 2.8 1.8 3.6-2 1.1-3.2 3.1-3.2 5.4 0 1.5.6 2.9 1.6 3.9-3.4 1.4-6 4.8-6.4 9.3h21c-.4-4.5-3-7.9-6.4-9.3 1-1 1.6-2.4 1.6-3.9 0-2.3-1.2-4.3-3.2-5.4 1.1-.8 1.8-2.1 1.8-3.6A4.3 4.3 0 0 0 16 3z"/>
    <path fill="#67983b" d="M16 3a4.3 4.3 0 0 1 4.3 4.3c0 1.5-.7 2.8-1.8 3.6 2 1.1 3.2 3.1 3.2 5.4 0 1.5-.6 2.9-1.6 3.9 3.4 1.4 6 4.8 6.4 9.3H16V3z"/>
  </svg>`,

  // Chess.com-style hand holding white pawn
  play: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#f2efe9" d="M13.5 3.2a2.6 2.6 0 0 0-2.6 2.6c0 .9.4 1.7 1.1 2.2-1.3.7-2.1 2-2.1 3.4 0 1 .4 1.9 1.1 2.6H16c.7-.7 1.1-1.6 1.1-2.6 0-1.4-.8-2.7-2.1-3.4.7-.5 1.1-1.3 1.1-2.2a2.6 2.6 0 0 0-2.6-2.6z"/>
    <path fill="#dcd7cd" d="M13.5 3.2a2.6 2.6 0 0 1 2.6 2.6c0 .9-.4 1.7-1.1 2.2 1.3.7 2.1 2 2.1 3.4 0 1-.4 1.9-1.1 2.6h-2.5V3.2z"/>
    <path fill="#e39d66" d="M4.2 14.8c0-.9.7-1.6 1.6-1.6h4.4l2.4 1.5h5.2c.9 0 1.6.7 1.6 1.6 0 .8-.5 1.4-1.3 1.6l-5.7 1.8c-.9.3-1.9.2-2.8-.2L4.2 17v-2.2z"/>
    <path fill="#c97d46" d="M4.2 17l5.4 2.5c.9.4 1.9.5 2.8.2l5.7-1.8c.5-.1.9-.5 1.1-.9.2.2.3.5.3.8 0 .8-.5 1.5-1.3 1.7l-5.8 1.9c-.9.3-2 .2-2.9-.2L4.2 18.8V17z"/>
  </svg>`,

  // Chess.com-style 2-tone orange puzzle piece
  puzzles: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#f5a02c" d="M19.5 11.2H18V7.4c0-1-.8-1.8-1.8-1.8h-3.6V4.2a2.2 2.2 0 1 0-4.4 0v1.4H4.6c-1 0-1.8.8-1.8 1.8v3.4h1.3a2.2 2.2 0 1 1 0 4.4H2.8v3.6c0 1 .8 1.8 1.8 1.8h3.4v-1.3a2.2 2.2 0 1 1 4.4 0v1.3h3.8c1 0 1.8-.8 1.8-1.8v-3.6h1.5a2 2 0 1 0 0-4z"/>
    <path fill="#d67c14" d="M19.5 11.2H18V7.4c0-1-.8-1.8-1.8-1.8h-3.6V4.2c0-.9-.5-1.7-1.3-2v18.4h4.9c1 0 1.8-.8 1.8-1.8v-3.6h1.5a2 2 0 1 0 0-4z"/>
  </svg>`,

  // Chess.com-style green board magnifier
  review: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.2" cy="10.2" r="6.4" fill="#a8d166" stroke="#75a33e" stroke-width="1.8"/>
    <path fill="#81b64c" d="M10.2 5.2v5h5a5 5 0 0 1-5 5v-5h-5a5 5 0 0 1 5-5z"/>
    <path stroke="#d9d7d2" stroke-width="2.6" stroke-linecap="round" d="m15 15 5 5"/>
  </svg>`,

  // Chess.com-style blue graduation cap (Learn / Openings)
  openings: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4ba3eb" d="M12 4.5 2 9.5l10 5 10-5-10-5z"/>
    <path fill="#2a79bf" d="M6 12.2v4.6c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.6l-6 3-6-3z"/>
    <path stroke="#f7c631" stroke-width="1.8" stroke-linecap="round" d="M20 10.5v5.8"/>
    <circle cx="20" cy="17.2" r="1.3" fill="#f7c631"/>
  </svg>`,

  cpu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#81b64c" d="M9 3v2H7a2 2 0 0 0-2 2v2H3v2h2v2H3v2h2v2a2 2 0 0 0 2 2h2v2h2v-2h2v2h2v-2h2a2 2 0 0 0 2-2v-2h2v-2h-2v-2h2V9h-2V7a2 2 0 0 0-2-2h-2V3h-2v2h-2V3H9zm-2 4h10v10H7V7zm2 2v6h6V9H9z"/></svg>`,
  pvp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.14 12.94a7.43 7.43 0 0 0 .05-.94c0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.1 7.1 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54a7.1 7.1 0 0 0-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.04.7 1.62.94l.36 2.54c.05.24.26.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.58-.24 1.12-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.48.48 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z"/></svg>`,
  evalBar: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="8" y="12" width="8" height="8" fill="currentColor"/></svg>`,
  flip: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16 17.01V10h-2v7.01h-3L15 21l4-3.99h-3zM9 3 5 6.99h3V14h2V6.99h3L9 3z"/></svg>`,
  resign: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"/></svg>`,
  hint: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>`,
  first: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.41 16.59 13.82 12l4.59-4.59L17 6l-6 6 6 6zM6 6h2v12H6z"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>`,
  last: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.59 7.41 10.18 12l-4.59 4.59L7 18l6-6-6-6zM16 6h2v12h-2z"/></svg>`,
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`,
  handshake: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11 6h2v2h-2V6zm8.5 3.5-3.2-3.2c-.8-.8-2-.8-2.8 0L12 7.8l-1.5-1.5c-.8-.8-2-.8-2.8 0L4.5 9.5c-.8.8-.8 2 0 2.8l6.1 6.1c.8.8 2 .8 2.8 0l6.1-6.1c.8-.8.8-2 0-2.8z"/></svg>`,
  info: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`,
  externalLink: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zm5 16H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7z"/></svg>`,
  colorRandom: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffffff" d="M3 4h9v16H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path fill="#1e1c1a" d="M12 4h9a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-9V4z"/><path fill="#81b64c" d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>`,
};
