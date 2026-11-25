import type { SoundThemeId } from './types';

export interface SoundThemeMeta {
  id: SoundThemeId;
  name: string;
}

export const SOUND_THEMES: SoundThemeMeta[] = [
  { id: 'default', name: 'Standard' },
  { id: 'marble', name: 'Marble' },
  { id: 'metal', name: 'Metal' },
  { id: 'nature', name: 'Nature' },
];

type SoundKey =
  | 'move-self'
  | 'move-opponent'
  | 'capture'
  | 'castle'
  | 'move-check'
  | 'promote'
  | 'premove'
  | 'illegal'
  | 'game-start'
  | 'game-end'
  | 'drawoffer'
  | 'tenseconds';

const ALL_SOUNDS: SoundKey[] = [
  'move-self',
  'move-opponent',
  'capture',
  'castle',
  'move-check',
  'promote',
  'premove',
  'illegal',
  'game-start',
  'game-end',
  'drawoffer',
  'tenseconds',
];

/**
 * Low-latency Chess.com MP3 sound engine using decoded Web Audio buffers
 * with HTMLAudio fallback and procedural wooden fallback if offline/blocked.
 */
class ChessSound {
  enabled = true;
  theme: SoundThemeId = 'default';
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private loadingMap = new Map<string, Promise<AudioBuffer | null>>();

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setTheme(theme: SoundThemeId): void {
    this.theme = theme;
    this.preload();
  }

  preload(): void {
    if (typeof window === 'undefined' || !this.enabled) return;
    for (const key of ALL_SOUNDS) {
      this.loadBuffer(this.theme, key).catch(() => {});
    }
  }

  private async loadBuffer(theme: SoundThemeId, key: SoundKey): Promise<AudioBuffer | null> {
    const cacheKey = `${theme}/${key}`;
    const cached = this.bufferCache.get(cacheKey);
    if (cached) return cached;

    const existing = this.loadingMap.get(cacheKey);
    if (existing) return existing;

    const p = (async () => {
      try {
        const res = await fetch(`/chess/sounds/${theme}/${key}.mp3`);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const ctx = this.getCtx();
        if (!ctx) return null;
        const decoded = await ctx.decodeAudioData(arr);
        this.bufferCache.set(cacheKey, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loadingMap.delete(cacheKey);
      }
    })();

    this.loadingMap.set(cacheKey, p);
    return p;
  }

  private play(key: SoundKey): void {
    if (!this.enabled || typeof window === 'undefined') return;
    const theme = this.theme;
    const cacheKey = `${theme}/${key}`;
    const ctx = this.getCtx();

    const cached = this.bufferCache.get(cacheKey);
    if (ctx && cached) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = cached;
        src.connect(ctx.destination);
        src.start(0);
        return;
      } catch {
        // Fall through to HTMLAudio
      }
    }

    // Play immediately via Audio element while populating decoded buffer for next time
    try {
      const audio = new Audio(`/chess/sounds/${theme}/${key}.mp3`);
      audio.volume = 0.85;
      audio.play().catch(() => {
        this.fallbackThock();
      });
      if (ctx) {
        this.loadBuffer(theme, key).catch(() => {});
      }
    } catch {
      this.fallbackThock();
    }
  }

  private fallbackThock(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.065);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    } catch {
      // Ignore
    }
  }

  moveSelf(): void {
    this.play('move-self');
  }

  moveOpponent(): void {
    this.play('move-opponent');
  }

  capture(): void {
    this.play('capture');
  }

  castle(): void {
    this.play('castle');
  }

  check(): void {
    this.play('move-check');
  }

  promote(): void {
    this.play('promote');
  }

  premove(): void {
    this.play('premove');
  }

  illegal(): void {
    this.play('illegal');
  }

  gameStart(): void {
    this.play('game-start');
  }

  gameEnd(): void {
    this.play('game-end');
  }

  drawOffer(): void {
    this.play('drawoffer');
  }

  tenSeconds(): void {
    this.play('tenseconds');
  }
}

export const sound = new ChessSound();
