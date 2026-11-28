// Entry point for the home page's client-side behaviour (loaded once from
// src/pages/index.astro; Astro bundles it).
import { getDialog, wireDialog } from './dialogs';
import { initCodeRain, initConfetti } from './effects';
import { initMenu } from './menu';
import { initMidnightRain } from './midnight-rain';
import { initPlayers } from './players';
import { initTheme } from './theme';

for (const id of ['menu-dialog', 'about-dialog', 'tools-dialog', 'videos-dialog']) {
  wireDialog(getDialog(id));
}

initTheme();
initConfetti();
initCodeRain();
initMenu();
initPlayers();
initMidnightRain();
