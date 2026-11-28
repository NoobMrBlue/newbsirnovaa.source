// Showcase video players (ShowcasePlayer.astro) and the "View all" gallery
// (VideosDialog.astro). Only one clip plays at a time, and clips pause when
// they leave the screen or their dialog closes.
import { closeDialog, getDialog, openDialog } from './dialogs';

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const inlineVideos = () => document.querySelectorAll<HTMLVideoElement>('[data-player] .player-video');

const initPlayer = (player: HTMLElement) => {
  const video = player.querySelector<HTMLVideoElement>('.player-video');
  const progress = player.querySelector<HTMLInputElement>('.player-progress');
  if (!video || !progress) return;
  const timeLabel = player.querySelector('[data-time]');
  const durationLabel = player.querySelector('[data-duration]');
  const toggleButtons = player.querySelectorAll('[data-action="toggle"]');
  const muteBtn = player.querySelector('[data-action="mute"]');
  const fsBtn = player.querySelector('[data-action="fullscreen"]');

  const togglePlay = () => {
    if (video.paused || video.ended) {
      inlineVideos().forEach((v) => {
        if (v !== video) v.pause();
      });
      video.play().catch(() => {
        // Autoplay policies can refuse; the user can press again.
      });
    } else {
      video.pause();
    }
  };

  const syncPlaying = () => {
    const playing = !video.paused && !video.ended;
    player.classList.toggle('is-playing', playing);
    toggleButtons.forEach((btn) => btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video'));
  };

  toggleButtons.forEach((btn) => btn.addEventListener('click', togglePlay));
  video.addEventListener('click', togglePlay);
  video.addEventListener('play', syncPlaying);
  video.addEventListener('pause', syncPlaying);
  video.addEventListener('ended', syncPlaying);

  video.addEventListener('loadedmetadata', () => {
    if (durationLabel) durationLabel.textContent = formatTime(video.duration);
  });

  video.addEventListener('timeupdate', () => {
    // Don't fight the user while they drag the seek bar.
    if (document.activeElement === progress) return;
    progress.value = video.duration ? String((video.currentTime / video.duration) * 100) : '0';
    if (timeLabel) timeLabel.textContent = formatTime(video.currentTime);
  });

  progress.addEventListener('input', () => {
    if (!video.duration) return;
    video.currentTime = (Number(progress.value) / 100) * video.duration;
    if (timeLabel) timeLabel.textContent = formatTime(video.currentTime);
  });

  muteBtn?.addEventListener('click', () => {
    video.muted = !video.muted;
    player.classList.toggle('is-muted', video.muted);
    muteBtn.setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute');
  });

  fsBtn?.addEventListener('click', () => {
    if (document.fullscreenElement === player) {
      document.exitFullscreen();
    } else if (player.requestFullscreen) {
      player.requestFullscreen().catch(() => {
        // Full screen can be denied; the inline view still works.
      });
    } else {
      // iPhone Safari only allows full screen on the <video> itself, using
      // the native player instead of these custom controls.
      (video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
    }
  });

  document.addEventListener('fullscreenchange', () => {
    const isFull = document.fullscreenElement === player;
    player.classList.toggle('is-fullscreen', isFull);
    fsBtn?.setAttribute('aria-label', isFull ? 'Exit full screen' : 'Full screen');
  });
};

/** Pause a clip once it scrolls fully out of view, so it doesn't play unseen. */
const pauseWhenOffscreen = () => {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const video = entry.target;
      if (entry.isIntersecting || !(video instanceof HTMLVideoElement) || video.paused) return;
      if (document.fullscreenElement?.contains(video)) return;
      video.pause();
    });
  });
  inlineVideos().forEach((v) => observer.observe(v));
};

const initGallery = () => {
  const videosDialog = getDialog('videos-dialog');
  if (!videosDialog) return;

  document.getElementById('videos-full-trigger')?.addEventListener('click', () => {
    // The inline players stay silent while the gallery is up.
    inlineVideos().forEach((v) => v.pause());
    openDialog(videosDialog);
  });
  videosDialog.querySelector('[data-close-videos]')?.addEventListener('click', () => closeDialog(videosDialog));

  // Following the TikTok link opens a new tab; tuck the gallery away.
  videosDialog.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', () => closeDialog(videosDialog));
  });

  // Cards preview on hover (or tap on touch): one muted clip at a time.
  const galleryVideos = videosDialog.querySelectorAll<HTMLVideoElement>('.videos-video');
  videosDialog.querySelectorAll<HTMLElement>('.videos-card').forEach((card) => {
    const video = card.querySelector<HTMLVideoElement>('.videos-video');
    if (!video) return;

    const soloPlay = () => {
      galleryVideos.forEach((v) => {
        if (v !== video) v.pause();
      });
      video.play().catch(() => {
        // Autoplay policies can refuse; the user can tap again.
      });
    };

    card.addEventListener('mouseenter', soloPlay);
    card.addEventListener('mouseleave', () => video.pause());
    card.addEventListener('click', () => {
      if (video.paused) soloPlay();
      else video.pause();
    });
  });
};

export const initPlayers = () => {
  document.querySelectorAll<HTMLElement>('[data-player]').forEach(initPlayer);
  pauseWhenOffscreen();
  initGallery();
};
