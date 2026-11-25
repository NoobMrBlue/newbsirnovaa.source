import type { PieceCode, PieceSetId, PieceType } from './types';

export interface PieceSetMeta {
  id: PieceSetId;
  name: string;
}

export const PIECE_SETS: PieceSetMeta[] = [
  { id: 'neo', name: 'Neo' },
  { id: 'classic', name: 'Classic' },
  { id: 'wood', name: 'Wood' },
  { id: 'neo_wood', name: 'Neo Wood' },
  { id: 'tournament', name: 'Tournament' },
  { id: 'vintage', name: 'Vintage' },
  { id: 'marble', name: 'Marble' },
  { id: 'glass', name: 'Glass' },
  { id: 'icy_sea', name: 'Icy Sea' },
  { id: 'alpha', name: 'Alpha' },
];

const ALL_PIECE_CODES: PieceCode[] = [
  'wP', 'wN', 'wB', 'wR', 'wQ', 'wK',
  'bP', 'bN', 'bB', 'bR', 'bQ', 'bK',
];

const preloadedSets = new Set<PieceSetId>();

export function getPieceImgUrl(code: PieceCode, set: PieceSetId = 'neo'): string {
  return `/chess/pieces/${set}/${code.toLowerCase()}.png`;
}

export function renderPieceImg(code: PieceCode, set: PieceSetId = 'neo', cls = ''): string {
  const url = getPieceImgUrl(code, set);
  const classAttr = cls ? ` class="${cls}"` : '';
  return `<img${classAttr} src="${url}" alt="" draggable="false" decoding="async" />`;
}

export function preloadPieceSet(set: PieceSetId): void {
  if (typeof window === 'undefined' || preloadedSets.has(set)) return;
  preloadedSets.add(set);
  for (const code of ALL_PIECE_CODES) {
    const img = new Image();
    img.src = getPieceImgUrl(code, set);
  }
}

/**
 * Crisp miniature figurine SVGs for Chess.com-style move notation.
 */
export const FIGURINE_SVG: Record<Exclude<PieceType, 'P'>, string> = {
  K: `<svg class="cc-figurine" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11 3h2v2.2h2.2v2H13v2c1.2.4 2 1.5 2 2.8 0 .7-.2 1.3-.6 1.8 2-.9 4.6-.1 5.4 2 .7 1.8-.1 4.1-2.4 5.2V21H6.6v-1c-2.3-1.1-3.1-3.4-2.4-5.2.8-2.1 3.4-2.9 5.4-2-.4-.5-.6-1.1-.6-1.8 0-1.3.8-2.4 2-2.8v-2H8.8v-2H11V3z"/></svg>`,
  Q: `<svg class="cc-figurine" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.2 9.2a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4-2.1a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zM12 6.3a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm3.8.8a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4 2.1a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zM6.2 17.5 4.4 10l4 5 1-5.8 2.6 5.6 2.6-5.6 1 5.8 4-5-1.8 7.5H6.2zm.3 1.5h11v2h-11v-2z"/></svg>`,
  R: `<svg class="cc-figurine" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4h2.5v2h2V4h3v2h2V4H18v4.2l-1.5 1.5v6.8l1.3 1.5V20H6.2v-2l1.3-1.5V9.7L6 8.2V4z"/></svg>`,
  B: `<svg class="cc-figurine" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zm0 3.8c3.6 2.2 5 6 3.5 9.5l-1 1.4V19H9.5v-1.1l-1-1.4C7 13 8.4 9.2 12 7zm-1.4 5.9 3.2-3.1-.9-.9-3.2 3.1.9.9zM6 20h12v1.6H6V20z"/></svg>`,
  N: `<svg class="cc-figurine" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.2 20h10.6c.2-4.6-.2-9.2-2.2-12.2-1-1.5-2.6-2.6-4.6-3l-.7-1.8-.9 2-1.2-.3.5 1.4-2.5 3c-.6.8-.6 1.8-.1 2.6.5.7 1.4.9 2.2.6l2-.6c-.9 1.9-2.8 3-3.8 4.6-.8 1.2-1 2.4-.7 3.7z"/></svg>`,
};

/**
 * Crisp Chess.com-style vector avatars (zero emojis).
 */
export const AVATAR_ENGINE = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect width="48" height="48" rx="4" fill="#3a3834"/>
  <rect x="11" y="11" width="26" height="26" rx="4" fill="#262421" stroke="#81b64c" stroke-width="2"/>
  <path d="M17 7v4M24 7v4M31 7v4M17 37v4M24 37v4M31 37v4M7 17h4M7 24h4M7 31h4M37 17h4M37 24h4M37 31h4" stroke="#81b64c" stroke-width="2" stroke-linecap="round"/>
  <path d="M24 16.5a2.8 2.8 0 0 0-2.8 2.8c0 1 .5 1.8 1.2 2.3-1.3.7-2.1 2-2.1 3.6 0 1 .4 1.9 1.1 2.6-2 .9-3.6 2.9-3.9 5.5h13c-.3-2.6-1.9-4.6-3.9-5.5.7-.7 1.1-1.6 1.1-2.6 0-1.6-.8-2.9-2.1-3.6.7-.5 1.2-1.3 1.2-2.3a2.8 2.8 0 0 0-2.8-2.8z" fill="#e5e5e3"/>
</svg>`;

export const AVATAR_COACH = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect width="48" height="48" rx="4" fill="#4c6b3c"/>
  <circle cx="24" cy="19" r="8.5" fill="#f0c8a0"/>
  <path d="M15.5 18.5c.6-5.2 4.3-8.5 8.8-8.5 4.8 0 8.2 3.2 8.4 8.2-2-1.5-4.3-2.2-8.4-2.2-3.9 0-6.5.8-8.8 2.5z" fill="#3a2c24"/>
  <path d="M11 45c.8-7.5 6.2-11.5 13-11.5S36.2 37.5 37 45H11z" fill="#2d343b"/>
  <path d="M20.5 33.5 24 39l3.5-5.5" fill="#ffffff"/>
  <circle cx="21" cy="19.5" r="1.1" fill="#2c2420"/>
  <circle cx="27" cy="19.5" r="1.1" fill="#2c2420"/>
  <path d="M21 23.2c1.8 1.4 4.2 1.4 6 0" fill="none" stroke="#8a5640" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

export const AVATAR_USER = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect width="48" height="48" rx="4" fill="#d9d9d7"/>
  <path d="M24 11c-2.8 0-5 2.2-5 5 0 1.7.8 3.2 2.1 4.1-2.2 1.3-3.6 3.7-3.6 6.4 0 1.8.7 3.4 1.8 4.6-3.7 1.6-6.7 5.7-7.3 11.4h24c-.6-5.7-3.6-9.8-7.3-11.4 1.1-1.2 1.8-2.8 1.8-4.6 0-2.7-1.4-5.1-3.6-6.4 1.3-.9 2.1-2.4 2.1-4.1 0-2.8-2.2-5-5-5z" fill="#f7f7f5" stroke="#8c8b88" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`;

export const AVATAR_WHITE = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect width="48" height="48" rx="4" fill="#e5e5e2"/>
  <path d="M24 12.5V8M21.5 10.2h5" stroke="#3c3a37" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M14.5 38h19v-3.5s5.8-3.4 4.4-8.8c-1.3-4.9-8.8-5.5-12.9-.5V22c2-2.6 2.8-5.4 1.8-7.4-.5-1-1.5-1.6-2.8-1.6s-2.3.6-2.8 1.6c-1 2-.2 4.8 1.8 7.4v3.2c-4.1-5-11.6-4.4-12.9.5-1.4 5.4 4.4 8.8 4.4 8.8V38z" fill="#ffffff" stroke="#3c3a37" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`;

export const AVATAR_BLACK = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect width="48" height="48" rx="4" fill="#46433f"/>
  <path d="M24 12.5V8M21.5 10.2h5" stroke="#e5e5e3" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M14.5 38h19v-3.5s5.8-3.4 4.4-8.8c-1.3-4.9-8.8-5.5-12.9-.5V22c2-2.6 2.8-5.4 1.8-7.4-.5-1-1.5-1.6-2.8-1.6s-2.3.6-2.8 1.6c-1 2-.2 4.8 1.8 7.4v3.2c-4.1-5-11.6-4.4-12.9.5-1.4 5.4 4.4 8.8 4.4 8.8V38z" fill="#262421" stroke="#151412" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`;

export function getAvatarSvg(id: 'user' | 'white' | 'black' | 'coach' | 'engine'): string {
  switch (id) {
    case 'white':
      return AVATAR_WHITE;
    case 'black':
      return AVATAR_BLACK;
    case 'coach':
      return AVATAR_COACH;
    case 'engine':
      return AVATAR_ENGINE;
    default:
      return AVATAR_USER;
  }
}

export function renderBotAvatar(bg: string, shirt: string, hair: string, glasses = false): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="4" fill="${bg}"/>
    <circle cx="24" cy="19" r="8.2" fill="#ecc19c"/>
    <path d="M15.6 18.5c.6-5 4.2-8.2 8.4-8.2 4.5 0 8 3.2 8.2 8-1.8-1.6-4.2-2.4-8.2-2.4-3.8 0-6.2.9-8.4 2.6z" fill="${hair}"/>
    <path d="M11 46c.8-7.6 6.2-11.8 13-11.8S36.2 38.4 37 46H11z" fill="${shirt}"/>
    <circle cx="21" cy="19.5" r="1.1" fill="#231c18"/>
    <circle cx="27" cy="19.5" r="1.1" fill="#231c18"/>
    ${
      glasses
        ? `<rect x="17.8" y="17.3" width="5" height="4.2" rx="1" fill="none" stroke="#231c18" stroke-width="1.2"/>
           <rect x="25.2" y="17.3" width="5" height="4.2" rx="1" fill="none" stroke="#231c18" stroke-width="1.2"/>
           <line x1="22.8" y1="19.2" x2="25.2" y2="19.2" stroke="#231c18" stroke-width="1.2"/>`
        : ''
    }
    <path d="M21.2 23.4c1.6 1.2 4 1.2 5.6 0" fill="none" stroke="#8a5640" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`;
}
