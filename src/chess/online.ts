import type { SupabaseClient } from '@supabase/supabase-js';
import { START_FEN } from './chess-rules';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './online-config';
import { sound } from './sound';
import { appState, escapeHtml, hooks, showToast } from './state';
import type { Color, Move } from './types';
import { runNextPremove } from './ui/premoves';
import { commitStandardMove, finishMatch, startGameFromSetup } from './ui/play-view';

/**
 * Online play by 6-digit room code. The database (Supabase) stores the move list
 * and who sits where; each browser keeps a private seat token in sessionStorage.
 * supabase-js is loaded on demand so it costs nothing until someone plays online.
 */

const STORAGE_KEY = 'chessnova-online-session';
const POLL_MS = 3000;

interface RoomRow {
  code: string;
  status: 'waiting' | 'playing' | 'over';
  moves: string[];
  result: 'w' | 'b' | 'draw' | null;
  reason: string | null;
  draw_offer: Color | null;
  white_name: string | null;
  black_name: string | null;
}

interface SavedSession {
  code: string;
  token: string;
  color: Color;
  name: string;
}

const ADJECTIVES = ['Swift', 'Clever', 'Brave', 'Sneaky', 'Calm', 'Bold', 'Witty', 'Lucky', 'Sly', 'Mighty', 'Quiet', 'Fierce', 'Jolly', 'Nimble', 'Daring', 'Cosmic'];
const CHESS_TITLES = ['Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King', 'Gambit', 'Castle', 'Grandmaster', 'Master'];
const NAME_KEY = 'chessnova-online-name';

/** A random display name like "Swift-Knight-4821": word, chess title, four digits. */
export function randomPlayerName(): string {
  const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
  const digits = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `${pick(ADJECTIVES)}-${pick(CHESS_TITLES)}-${digits}`;
}

/** This tab's display name: generated once, kept for the session, or re-rolled on request. */
export function getDisplayName(reroll = false): string {
  try {
    const existing = sessionStorage.getItem(NAME_KEY);
    if (existing && !reroll) return existing;
    const name = randomPlayerName();
    sessionStorage.setItem(NAME_KEY, name);
    return name;
  } catch {
    return randomPlayerName();
  }
}

let client: SupabaseClient | null = null;
let channel: ReturnType<SupabaseClient['channel']> | null = null;
let pollTimer: number | undefined;
let inFlight = 0;
let queue: Promise<unknown> = Promise.resolve();

async function getClient(): Promise<SupabaseClient> {
  if (client) return client;
  const { createClient } = await import('@supabase/supabase-js');
  client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

function loadSaved(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedSession) : null;
  } catch {
    return null;
  }
}

function save(s: SavedSession | null): void {
  try {
    if (s) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: online play still works, but refresh can't rejoin */
  }
}

/** Run RPCs strictly in order so a move always reaches the server before the game-end report. */
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const sb = await getClient();
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

async function fetchRoom(code: string): Promise<RoomRow | null> {
  const sb = await getClient();
  const { data, error } = await sb.from('rooms').select('code,status,moves,result,reason,draw_offer,white_name,black_name').eq('code', code).maybeSingle();
  if (error) return null;
  return (data as RoomRow | null) ?? null;
}

// ---------------------------------------------------------------------------
// Session lifecycle
// ---------------------------------------------------------------------------

export function isOnlineGame(): boolean {
  return appState.online !== null;
}

export async function createOnlineRoom(color: Color | 'random'): Promise<void> {
  try {
    const token = crypto.randomUUID();
    const name = getDisplayName();
    const res = await rpc<{ code: string; color: Color }>('create_room', { p_token: token, p_color: color, p_name: name });
    save({ code: res.code, token, color: res.color, name });
    await beginSession(res.code, token, res.color);
  } catch (err) {
    showToast(`Could not create room: ${(err as Error).message}`);
  }
}

export async function joinOnlineRoom(rawCode: string): Promise<void> {
  const code = rawCode.replace(/\D/g, '');
  if (code.length !== 6) {
    showToast('Enter the 6-digit room code.');
    return;
  }
  try {
    const saved = loadSaved();
    const token = saved && saved.code === code ? saved.token : crypto.randomUUID();
    const name = saved && saved.code === code ? saved.name : getDisplayName();
    const res = await rpc<{ code: string; color: Color | 'spectator' }>('join_room', { p_code: code, p_token: token, p_name: name });
    if (res.color === 'spectator') {
      showToast('That room is already full.');
      return;
    }
    save({ code, token, color: res.color, name });
    await beginSession(code, token, res.color);
  } catch (err) {
    const msg = (err as Error).message;
    showToast(msg.includes('not found') ? 'No room with that code.' : `Could not join: ${msg}`);
  }
}

async function beginSession(code: string, token: string, color: Color): Promise<void> {
  const row = await fetchRoom(code);
  closeOnlineDialog();
  hooks.navigateTo('play-pvp');

  appState.mode = 'pvp';
  appState.variant = 'standard';
  appState.timeControlId = 'untimed';
  setNames(row);
  startGameFromSetup();
  appState.userColor = color;
  appState.flipped = color === 'b';
  appState.online = { code, token, color, status: row?.status ?? 'waiting', drawOffer: null };

  subscribe(code);
  if (row && row.moves.length > 0) rebuildFromMoves(row.moves);
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();

  if (row) applyRow(row);
  if (appState.online?.status === 'waiting') showWaiting();
}

/** Drop the connection (not the seat, so the same browser can rejoin). */
export function leaveOnline(): void {
  hideWaiting();
  if (pollTimer !== undefined) window.clearInterval(pollTimer);
  pollTimer = undefined;
  if (channel && client) void client.removeChannel(channel);
  channel = null;
  if (appState.online?.status === 'over') save(null);
  appState.online = null;
}

function subscribe(code: string): void {
  void getClient().then((sb) => {
    if (appState.online?.code !== code) return;
    channel = sb
      .channel(`room-${code}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `code=eq.${code}` }, (payload) => {
        applyRow(payload.new as RoomRow);
      })
      .subscribe();
  });
  if (pollTimer !== undefined) window.clearInterval(pollTimer);
  pollTimer = window.setInterval(() => {
    const o = appState.online;
    if (!o || o.status === 'over') return;
    void fetchRoom(o.code).then((row) => row && applyRow(row));
  }, POLL_MS);
}

// ---------------------------------------------------------------------------
// Applying server state
// ---------------------------------------------------------------------------

function rebuildFromMoves(moves: string[]): void {
  const game = appState.game;
  game.loadFEN(START_FEN, 'standard');
  for (const uci of moves) {
    const m = game.uciToMove(uci);
    if (!m) break;
    game.makeMove(m);
  }
  appState.viewIdx = -1;
  appState.selected = null;
  appState.legalForSelected = [];
  hooks.renderBoard();
  hooks.syncPlayerBars();
  hooks.syncPanel();
}

function setNames(row: RoomRow | null): void {
  const waiting = 'Waiting for opponent…';
  appState.pvpWhiteName = row?.white_name ?? waiting;
  appState.pvpBlackName = row?.black_name ?? waiting;
}

function applyRow(row: RoomRow): void {
  const o = appState.online;
  if (!o || row.code !== o.code) return;

  const prevStatus = o.status;
  const prevOffer = o.drawOffer;
  if (prevStatus !== 'over') o.status = row.status;
  o.drawOffer = row.draw_offer;

  setNames(row);
  hooks.syncPlayerBars();

  if (prevStatus === 'waiting' && row.status !== 'waiting') {
    hideWaiting();
    sound.gameStart();
    const oppName = o.color === 'w' ? row.black_name : row.white_name;
    showToast(`${oppName ?? 'Your opponent'} joined. Good luck!`);
  }

  // Don't compare moves while one of ours is still on its way to the server.
  if (inFlight === 0) {
    const hist = appState.game.history;
    let diverged = hist.length > row.moves.length;
    for (let i = 0; !diverged && i < hist.length; i++) {
      if (hist[i].uci !== row.moves[i]) diverged = true;
    }
    if (diverged) {
      rebuildFromMoves(row.moves);
    } else {
      for (let i = hist.length; i < row.moves.length; i++) {
        const m = appState.game.uciToMove(row.moves[i]);
        if (!m) {
          rebuildFromMoves(row.moves);
          break;
        }
        commitStandardMove(m);
      }
    }
  }

  if (row.status === 'over' && appState.active) {
    finishMatch(row.result ?? 'draw', row.reason ?? 'Game Over');
  }

  if (row.draw_offer && row.draw_offer !== o.color && prevOffer !== row.draw_offer) {
    sound.drawOffer();
    showToast('Your opponent offered a draw. Use the Draw button to accept.');
  }
  runPremove();
  hooks.syncPanel();
}

/** Play the next queued premove once it is our turn (see ui/premoves.ts). */
function runPremove(): void {
  const o = appState.online;
  if (!o || o.status !== 'playing') return;
  runNextPremove(o.color, () => appState.online === o);
}

// ---------------------------------------------------------------------------
// Actions from the UI
// ---------------------------------------------------------------------------

/** Called before a local move is committed, so it is queued ahead of any game-end report. */
export function sendOnlineMove(move: Move, ply: number): void {
  const o = appState.online;
  if (!o) return;
  const uci = appState.game.moveToUCI(move, false);
  inFlight++;
  let failed = false;
  enqueue(() => rpc('make_move', { p_code: o.code, p_token: o.token, p_uci: uci, p_ply: ply }))
    .catch((err: Error) => {
      failed = true;
      showToast(`Move not sent: ${err.message}`);
    })
    .finally(() => {
      inFlight--;
      if (failed) void fetchRoom(o.code).then((row) => row && applyRow(row));
    });
}

export function reportOnlineEnd(winner: Color | 'draw', reason: string): void {
  const o = appState.online;
  if (!o || o.status === 'over') return;
  o.status = 'over';
  enqueue(() => rpc('end_game', { p_code: o.code, p_token: o.token, p_result: winner, p_reason: reason })).catch(() => {
    /* the opponent's client reports the same result; nothing more to do */
  });
}

export function onlineDrawAction(): void {
  const o = appState.online;
  if (!o || o.status !== 'playing') return;
  const accept = o.drawOffer !== null && o.drawOffer !== o.color;
  enqueue(() => rpc('draw_action', { p_code: o.code, p_token: o.token, p_accept: accept }))
    .then(() => {
      if (!accept) showToast('Draw offered.');
      return fetchRoom(o.code);
    })
    .then((row) => row && applyRow(row))
    .catch((err: Error) => showToast(`Draw failed: ${err.message}`));
}

export function onlineDrawLabel(): string {
  const o = appState.online;
  if (o && o.drawOffer && o.drawOffer !== o.color) return 'Accept Draw';
  if (o && o.drawOffer === o.color) return 'Draw Offered';
  return 'Draw';
}

// ---------------------------------------------------------------------------
// Dialogs
// ---------------------------------------------------------------------------

function ensureOverlay(id: string): HTMLDivElement {
  document.getElementById(id)?.remove();
  const el = document.createElement('div');
  el.id = id;
  el.className = 'cc-online-backdrop';
  document.body.appendChild(el);
  return el;
}

export function closeOnlineDialog(): void {
  document.getElementById('online-dialog')?.remove();
}

function hideWaiting(): void {
  document.getElementById('online-waiting')?.remove();
}

function showWaiting(): void {
  const o = appState.online;
  if (!o) return;
  const el = ensureOverlay('online-waiting');
  el.innerHTML = `
    <div class="cc-online-card" role="dialog" aria-label="Waiting for opponent">
      <div class="cc-online-title">Waiting for your opponent</div>
      <div class="cc-online-sub">Tell them to choose Play Online, then Join, and type this code:</div>
      <div class="cc-online-code" id="online-code-text">${o.code.slice(0, 3)} ${o.code.slice(3)}</div>
      <div class="cc-online-sub">Your display name is: <strong>${escapeHtml(getDisplayName())}</strong><br />You are playing ${o.color === 'w' ? 'White' : 'Black'}.</div>
      <div class="cc-online-row">
        <button type="button" class="cc-btn-secondary" id="online-copy">Copy code</button>
        <button type="button" class="cc-btn-secondary" id="online-cancel">Cancel</button>
      </div>
    </div>`;
  document.getElementById('online-copy')?.addEventListener('click', () => {
    void navigator.clipboard?.writeText(o.code).then(() => showToast('Code copied.'));
  });
  document.getElementById('online-cancel')?.addEventListener('click', () => {
    save(null);
    hooks.navigateTo('play-hub');
  });
}

export function openOnlineDialog(): void {
  const saved = loadSaved();
  const el = ensureOverlay('online-dialog');
  let pick: Color | 'random' = 'random';

  el.innerHTML = `
    <div class="cc-online-card" role="dialog" aria-label="Play online">
      <div class="cc-online-title">Play Online</div>
      <div class="cc-online-name">Your display name is: <strong id="online-display-name">${escapeHtml(getDisplayName())}</strong>
        <button type="button" class="cc-text-link" id="online-reroll">New name</button></div>
      ${
        saved
          ? `<button type="button" class="cc-btn-primary" id="online-resume">Resume game ${saved.code}</button>`
          : ''
      }
      <div class="cc-online-sub">Create a room and share the 6-digit code with a friend.</div>
      <div class="cc-online-row" id="online-colors">
        <button type="button" class="cc-btn-secondary" data-oc="w">White</button>
        <button type="button" class="cc-btn-secondary is-active" data-oc="random">Random</button>
        <button type="button" class="cc-btn-secondary" data-oc="b">Black</button>
      </div>
      <button type="button" class="cc-btn-primary" id="online-create">Create room</button>
      <div class="cc-online-or">or join one</div>
      <input type="text" class="cc-input cc-online-input" id="online-code-input" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" aria-label="6-digit room code" />
      <button type="button" class="cc-btn-primary" id="online-join">Join room</button>
      <button type="button" class="cc-text-link" id="online-close">Close</button>
    </div>`;

  el.querySelectorAll<HTMLButtonElement>('[data-oc]').forEach((b) => {
    b.addEventListener('click', () => {
      pick = b.dataset.oc as Color | 'random';
      el.querySelectorAll('[data-oc]').forEach((x) => x.classList.toggle('is-active', x === b));
    });
  });
  document.getElementById('online-reroll')?.addEventListener('click', () => {
    const nameEl = document.getElementById('online-display-name');
    if (nameEl) nameEl.textContent = getDisplayName(true);
  });
  document.getElementById('online-create')?.addEventListener('click', () => void createOnlineRoom(pick));
  const input = document.getElementById('online-code-input') as HTMLInputElement;
  const join = () => void joinOnlineRoom(input.value);
  document.getElementById('online-join')?.addEventListener('click', join);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') join();
  });
  document.getElementById('online-resume')?.addEventListener('click', () => {
    if (saved) void joinOnlineRoom(saved.code);
  });
  document.getElementById('online-close')?.addEventListener('click', closeOnlineDialog);
  el.addEventListener('click', (e) => {
    if (e.target === el) closeOnlineDialog();
  });
  input.focus();
}
