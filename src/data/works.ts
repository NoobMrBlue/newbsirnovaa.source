// Showcase clips — each card carries its own custom player. No names: the
// description tells you what you are looking at. Only the ranked top three
// appear on the page; "View all" opens the complete gallery. Order = ranking
// (Showcase 2 file is the best one), then the rest of the kit below.
// Each clip has a matching still in /videos/posters/ (same file name, .jpg),
// shown before the clip loads so cards never sit black or empty.
export type Work = { description: string; video: string; rank?: 1 | 2 | 3 };
export const works: Work[] = [
  { description: 'A first-person rifle inspection animation — the one I am proudest of.', video: '/videos/showcase-02.mp4', rank: 1 },
  { description: 'A screen capture from inside Eclipse Animator — a rig mid-swing with fiery effects.', video: '/videos/showcase-06.mp4', rank: 2 },
  { description: 'A first-person machine-gun inspection, ammo belt and all.', video: '/videos/showcase-05.mp4', rank: 3 },
  { description: 'A get-up animation: the character rolls across a baseplate and finds their feet.', video: '/videos/showcase-01.mp4' },
  { description: 'A wooden shotgun handled in first person while a van rolls past.', video: '/videos/showcase-03.mp4' },
  { description: 'A first-person sniper rifle inspection out on the range.', video: '/videos/showcase-04.mp4' },
];

export const posterFor = (video: string) => video.replace('/videos/', '/videos/posters/').replace(/\.mp4$/, '.jpg');
export const rankLabel = { 1: '1st place', 2: '2nd place', 3: '3rd place' } as const;

export const featuredWorks = works.filter((work) => work.rank);
