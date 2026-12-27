import { seeded } from './seeded';

const fmt = (n: number) => String(Math.round(n * 10) / 10);
const rad = (deg: number) => (deg * Math.PI) / 180;

type Rgb = [number, number, number];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const hex = (c: Rgb) =>
  `#${c
    .map((v) =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;

const SHADE: Rgb = [22, 28, 58];
const SILVER: Rgb = [236, 241, 255];
const WHITE: Rgb = [255, 255, 255];
const TINTS: Rgb[] = [
  [255, 214, 130],
  [255, 150, 190],
  [150, 195, 255],
];

export interface BallTile {
  d: string;
  fill: string;
}

export interface MirrorBallArt {
  tiles: BallTile[];
  glints: [string, string, string];
}

export function buildMirrorBall(seed: number, radius = 27): MirrorBallArt {
  const rand = seeded(seed);
  const light = [-0.42, 0.58, 0.7];
  const lightLen = Math.hypot(light[0], light[1], light[2]);
  const half = [light[0], light[1], light[2] + lightLen];
  const halfLen = Math.hypot(half[0], half[1], half[2]);

  const tiles: BallTile[] = [];
  const glints: [string, string, string] = ['', '', ''];
  const band = 17;
  const gap = 1.5;

  for (let lat = -85; lat < 85; lat += band) {
    const mid = rad(lat + band / 2);
    const count = Math.max(4, Math.round(11 * Math.cos(mid)));
    const step = 180 / count;
    const shift = rand() * step;
    for (let lon = -90 - shift; lon < 90; lon += step) {
      const l1 = Math.max(-90, lon + gap / Math.max(0.3, Math.cos(mid)) / 2);
      const l2 = Math.min(90, lon + step - gap / Math.max(0.3, Math.cos(mid)) / 2);
      if (l2 - l1 < 2) continue;
      const p1 = rad(lat + gap / 2);
      const p2 = rad(lat + band - gap / 2);
      const corner = (lo: number, la: number) =>
        `${fmt(radius * Math.cos(la) * Math.sin(rad(lo)))} ${fmt(-radius * Math.sin(la))}`;
      const d = `M${corner(l1, p1)}L${corner(l2, p1)}L${corner(l2, p2)}L${corner(l1, p2)}Z`;

      const lo = rad((l1 + l2) / 2);
      const n = [Math.cos(mid) * Math.sin(lo), Math.sin(mid), Math.cos(mid) * Math.cos(lo)];
      const lambert = Math.max(0, (n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / lightLen);
      const spec = Math.pow(
        Math.max(0, (n[0] * half[0] + n[1] * half[1] + n[2] * half[2]) / halfLen),
        26
      );
      const roll = rand();
      let value = Math.max(0.04, Math.min(1, 0.12 + 0.5 * lambert + (rand() - 0.5) * 0.34));
      let color = mix(SHADE, SILVER, value);
      if (roll < 0.3) {
        value = Math.max(value, 0.62 + rand() * 0.3);
        color = mix(SHADE, TINTS[Math.floor(roll * 10)], value);
      }
      tiles.push({ d, fill: hex(mix(color, WHITE, Math.min(1, spec * 1.4))) });

      if (n[2] > 0.45 && rand() < 0.34) glints[Math.floor(rand() * 3)] += d;
    }
  }
  return { tiles, glints };
}
