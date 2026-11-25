// Decorative effects: the showcase-arrow confetti and the faint falling code
// fragments in the background. Both respect prefers-reduced-motion.
import { reducedMotion } from './dialogs';

const CONFETTI_COLORS = ['#f59e0b', '#ef4444', '#f97316', '#84cc16', '#38bdf8', '#f472b6', '#fde68a', '#a78bfa', '#34d399', '#fb7185'];

export const initConfetti = () => {
  const confettiRoot = document.createElement('div');
  confettiRoot.className = 'confetti-root';
  confettiRoot.setAttribute('aria-hidden', 'true');
  document.body.appendChild(confettiRoot);

  // One burst at a time, with a cooldown so repeated clicks can't pile up.
  let busy = false;
  const burst = () => {
    if (reducedMotion.matches || busy) return;
    busy = true;
    window.setTimeout(() => {
      busy = false;
    }, 1800);
    for (let i = 0; i < 160; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      const size = 5 + Math.random() * 11;
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = `${-8 - Math.random() * 18}vh`;
      piece.style.width = `${size}px`;
      piece.style.height = `${size * (0.45 + Math.random() * 1.1)}px`;
      piece.style.background = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 520}px`);
      piece.style.setProperty('--spin', `${Math.random() * 1400 - 700}deg`);
      piece.style.setProperty('--dur', `${2.6 + Math.random() * 2.8}s`);
      piece.style.borderRadius = Math.random() > 0.55 ? '999px' : '2px';
      piece.style.animationDelay = `${Math.random() * 0.9}s`;
      confettiRoot.appendChild(piece);
      window.setTimeout(() => piece.remove(), 6500);
    }
  };

  document.getElementById('showcase-confetti-trigger')?.addEventListener('click', burst);
};

const CODE_SNIPPETS = [
  'const nova = true;',
  'if (darkMode) glow();',
  'export default journey;',
  'npm run build',
  'git commit -m "create"',
  '<NewbSirNovaa />',
  'for (const season of years)',
  'await fetch("/works")',
  'function create() {}',
  'theme === "autumn"',
  'return <Portfolio />;',
  'let ideas = [];',
  'opacity: 0.05;',
  'display: grid;',
  'console.log("hello")',
  'map((work) => work)',
  'z-index: 1;',
  'aria-hidden="true"',
];

const pickSnippet = () => CODE_SNIPPETS[Math.floor(Math.random() * CODE_SNIPPETS.length)];

/**
 * CSS drives the falling motion; this only re-seeds a fragment (text, spot,
 * drift, size, pace) each time its loop ends, so nothing teleports mid-fall.
 */
const seedCode = (frag: HTMLElement, initial = false) => {
  frag.textContent = pickSnippet();
  frag.style.left = `${Math.random() * 88 + 2}%`;
  frag.style.setProperty('--rot', `${(Math.random() - 0.5) * 44}deg`);
  frag.style.setProperty('--shift', `${(Math.random() - 0.5) * 130}px`);
  frag.style.setProperty('--code-peak', `${0.03 + Math.random() * 0.055}`);
  frag.style.fontSize = `${10 + Math.random() * 6}px`;
  const dur = 14 + Math.random() * 26;
  frag.style.setProperty('--dur', `${dur}s`);
  if (initial) frag.style.animationDelay = `${-Math.random() * dur}s`;
};

export const initCodeRain = () => {
  const frags = document.querySelectorAll<HTMLElement>('.code-frag');
  if (reducedMotion.matches) {
    frags.forEach((frag, index) => {
      frag.textContent = CODE_SNIPPETS[index % CODE_SNIPPETS.length];
    });
    return;
  }
  frags.forEach((frag) => {
    seedCode(frag, true);
    frag.addEventListener('animationiteration', () => seedCode(frag));
  });
};
