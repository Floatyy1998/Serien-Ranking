import { seeded } from './seeded';

const fmt = (n: number) => String(Math.round(n * 10) / 10);

export type ShellKind = 'chrysanthemum' | 'willow' | 'peony';

export interface Spark {
  x: number;
  y: number;
  r: number;
}

export interface FireworkArt {
  outer: string;
  inner: string;
  tips: Spark[];
  glows: Spark[];
  glitter: Spark[];
  stars: string;
}

const star = (x: number, y: number, r: number) => {
  const k = r * 0.2;
  return (
    `M${fmt(x)} ${fmt(y - r)}Q${fmt(x + k)} ${fmt(y - k)} ${fmt(x + r)} ${fmt(y)}` +
    `Q${fmt(x + k)} ${fmt(y + k)} ${fmt(x)} ${fmt(y + r)}` +
    `Q${fmt(x - k)} ${fmt(y + k)} ${fmt(x - r)} ${fmt(y)}` +
    `Q${fmt(x - k)} ${fmt(y - k)} ${fmt(x)} ${fmt(y - r)}Z`
  );
};

interface Ray {
  angle: number;
  from: number;
  reach: number;
  sag: number;
  width: number;
  lift?: number;
}

function comet({ angle, from, reach, sag, width, lift = 0 }: Ray): { d: string; head: Spark } {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const p0 = [cos * from, sin * from];
  const p1 = [cos * reach * 0.6, sin * reach * 0.6 - lift];
  const p2 = [cos * reach, sin * reach + sag];
  const steps = sag > 6 ? 9 : 5;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const len = Math.hypot(dx, dy) || 1;
    const half = (width / 2) * (0.08 + 0.92 * t);
    left.push(`${fmt(x - (dy / len) * half)} ${fmt(y + (dx / len) * half)}`);
    right.push(`${fmt(x + (dy / len) * half)} ${fmt(y - (dx / len) * half)}`);
  }
  return {
    d: `M${left.join('L')}L${right.reverse().join('L')}Z`,
    head: { x: p2[0], y: p2[1], r: width * 0.62 },
  };
}

export function buildFirework(kind: ShellKind, seed: number): FireworkArt {
  const rand = seeded(seed);
  const art: FireworkArt = { outer: '', inner: '', tips: [], glows: [], glitter: [], stars: '' };
  const add = (ray: Ray, layer: 'outer' | 'inner', glow: boolean) => {
    const { d, head } = comet(ray);
    art[layer] += d;
    art.tips.push(head);
    if (glow) art.glows.push({ ...head, r: head.r * 4.2 });
  };
  const spread = (count: number, i: number, jitter: number) =>
    ((i + (rand() - 0.5) * jitter) / count) * Math.PI * 2;

  if (kind === 'chrysanthemum') {
    for (let i = 0; i < 40; i++) {
      const reach = 46 * (0.72 + 0.28 * rand());
      add(
        {
          angle: spread(40, i, 0.6),
          from: 9 + rand() * 7,
          reach,
          sag: 4 * Math.pow(reach / 46, 2),
          width: 1.1 + rand() * 0.5,
        },
        'outer',
        i % 2 === 0
      );
    }
    for (let i = 0; i < 22; i++) {
      add(
        {
          angle: spread(22, i + 0.5, 0.5),
          from: 4 + rand() * 3,
          reach: 26 * (0.7 + 0.3 * rand()),
          sag: 1.2,
          width: 0.9 + rand() * 0.3,
        },
        'inner',
        false
      );
    }
  } else if (kind === 'willow') {
    for (let i = 0; i < 20; i++) {
      const angle = spread(20, i, 0.5);
      const reach = 44 * (0.78 + 0.22 * rand());
      add(
        {
          angle,
          from: 5 + rand() * 4,
          reach,
          sag: 12 + 9 * rand() + 5 * Math.max(0, -Math.sin(angle)),
          lift: 4,
          width: 1.5 + rand() * 0.6,
        },
        'outer',
        true
      );
    }
    for (let i = 0; i < 12; i++) {
      add(
        {
          angle: spread(12, i + 0.5, 0.5),
          from: 3,
          reach: 20 * (0.7 + 0.3 * rand()),
          sag: 3,
          width: 1,
        },
        'inner',
        false
      );
    }
  } else {
    const rings = [
      { radius: 44, count: 22, layer: 'outer' as const },
      { radius: 30, count: 15, layer: 'outer' as const },
      { radius: 16, count: 9, layer: 'inner' as const },
    ];
    rings.forEach((ring, index) => {
      for (let i = 0; i < ring.count; i++) {
        const reach = ring.radius * (0.94 + 0.1 * rand());
        add(
          {
            angle: spread(ring.count, i + index * 0.5, 0.35),
            from: reach * 0.74,
            reach,
            sag: 3.5 * Math.pow(reach / 46, 2),
            width: 2 + rand() * 0.5,
          },
          ring.layer,
          index < 2
        );
      }
    });
  }

  for (let i = 0; i < 44; i++) {
    const angle = rand() * Math.PI * 2;
    const reach = 16 + Math.sqrt(rand()) * 34;
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach + (kind === 'willow' ? 16 : 5) * Math.pow(reach / 46, 2);
    if (i % 7 === 0) art.stars += star(x, y, 1.5 + rand() * 1.2);
    else art.glitter.push({ x, y, r: 0.4 + rand() * 0.55 });
  }
  return art;
}
