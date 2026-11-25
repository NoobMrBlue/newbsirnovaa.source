// Seeded tree generator for the background tree line. Runs at build time
// only (from BackgroundScene.astro), so every build draws the same scene and
// visitors download plain SVG paths, not this code.

const random = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export type FoliageCluster = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
  shade: number;
};

export type TreeShape = {
  seed: number;
  size?: number;
  /** Widening of branch angles — higher = broad, low = tall & narrow. */
  spread?: number;
  /** Trunk lean in radians for off-centre silhouettes. */
  lean?: number;
  /** How much branches bow instead of running straight. */
  curl?: number;
};

// Trees grow as real wood does: a two-segment trunk first, then curved branch
// forks that spread with intent, carrying leaf clumps (one soft canopy mass +
// 2–4 detail ellipses) on the outer growth. A clump budget per tree keeps the
// DOM light while every silhouette stays one of a kind.
export const buildTree = ({ seed, size = 1000, spread = 0.55, lean = 0, curl = 0.12 }: TreeShape) => {
  const rand = random(seed);
  const groups = new Map<number, string>();
  const foliage: FoliageCluster[] = [];
  let clumps = 0;
  const CLUMP_BUDGET = 36 + Math.floor(rand() * 9); // 36–44 clumps per tree

  // A clump = one large canopy mass (unifies the crown from afar) plus small
  // detail ellipses (texture inside the crown).
  const leafClump = (x: number, y: number, scale: number) => {
    if (clumps >= CLUMP_BUDGET) return;
    clumps++;
    if (rand() > 0.28) {
      foliage.push({
        cx: x + (rand() - 0.5) * size * 0.02 * scale,
        cy: y + (rand() - 0.5) * size * 0.016 * scale,
        rx: size * (0.042 + rand() * 0.028) * scale,
        ry: size * (0.03 + rand() * 0.02) * scale,
        rot: (rand() - 0.5) * 70,
        shade: 9,
      });
    }
    const details = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < details; i++) {
      foliage.push({
        cx: x + (rand() - 0.5) * size * 0.055 * scale,
        cy: y + (rand() - 0.5) * size * 0.04 * scale,
        rx: size * (0.014 + rand() * 0.018) * scale,
        ry: size * (0.01 + rand() * 0.012) * scale,
        rot: (rand() - 0.5) * 85,
        shade: Math.floor(rand() * 3),
      });
    }
  };

  const grow = (x: number, y: number, length: number, angle: number, depth: number, width: number) => {
    if (depth <= 0) return;

    const ex = x + Math.cos(angle) * length;
    const ey = y + Math.sin(angle) * length;

    // Bow the branch sideways around its midpoint for organic, imperfect lines.
    const bend = (rand() - 0.5) * curl * length;
    const mx = (x + ex) / 2 - Math.sin(angle) * bend;
    const my = (y + ey) / 2 + Math.cos(angle) * bend;

    const w = Math.max(0.5, Math.round(width * 2) / 2);
    groups.set(
      w,
      `${groups.get(w) ?? ''}M${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}Q${Math.round(mx * 10) / 10} ${Math.round(my * 10) / 10} ${Math.round(ex * 10) / 10} ${Math.round(ey * 10) / 10}`,
    );

    // Foliage rides the outer growth only — inner wood stays bare.
    if (depth <= 3 && clumps < CLUMP_BUDGET && rand() > 0.3) leafClump(ex, ey, 1);

    const spreadAngle = depth > 3 ? 0.7 + spread * 0.5 : 1.1 + spread * 0.4;
    const forks = depth > 4 ? 2 : rand() > 0.75 - spread * 0.35 ? 3 : 2;
    for (let i = 0; i < forks; i++) {
      // Fork bias: triple forks split left/centre/right, pairs open as a
      // deliberate V; young branches near the trunk stay close to its line.
      const bias = forks === 3 ? (i - 1) * 0.9 : i === 0 ? -1 : 1;
      const jitter = depth > 4 ? 0.3 + rand() * 0.3 : 0.55 + rand() * 0.55;
      grow(
        ex,
        ey,
        length * (0.64 + rand() * 0.16),
        angle + bias * spreadAngle * jitter,
        depth - 1,
        width * 0.66,
      );
    }
  };

  // Trunk: two continuing, gently bowed segments before any branching, so the
  // bole reads as one rising piece of wood instead of identical forks.
  let tx = 0;
  let ty = 0;
  let tAngle = -Math.PI / 2 + lean + (rand() - 0.5) * 0.06;
  let tLen = size * 0.14;
  let tWidth = size * 0.02;
  for (let t = 0; t < 2; t++) {
    const ex = tx + Math.cos(tAngle) * tLen;
    const ey = ty + Math.sin(tAngle) * tLen;
    const bend = (rand() - 0.5) * curl * tLen * 0.7;
    const mx = (tx + ex) / 2 - Math.sin(tAngle) * bend;
    const my = (ty + ey) / 2 + Math.cos(tAngle) * bend;
    const w = Math.max(0.5, Math.round(tWidth * 2) / 2);
    groups.set(
      w,
      `${groups.get(w) ?? ''}M${Math.round(tx * 10) / 10} ${Math.round(ty * 10) / 10}Q${Math.round(mx * 10) / 10} ${Math.round(my * 10) / 10} ${Math.round(ex * 10) / 10} ${Math.round(ey * 10) / 10}`,
    );
    tAngle += lean * 0.4 + (rand() - 0.5) * 0.05;
    tx = ex;
    ty = ey;
    tLen *= 0.94;
    tWidth *= 0.84;
  }

  // The crown takes over from the trunk top.
  grow(tx, ty, size * 0.17, tAngle, 6, size * 0.014);

  return {
    branches: [...groups.entries()].map(([w, d]) => ({ w, d })),
    foliage,
  };
};
