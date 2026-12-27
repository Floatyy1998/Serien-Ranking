import { seeded } from './seeded';

const fmt = (n: number) => String(Math.round(n * 10) / 10);

export const SKYLINE_WIDTH = 480;
export const SKYLINE_HEIGHT = 100;

export interface SkylineArt {
  far: string;
  farLit: string;
  near: string;
  warm: string;
  cool: string;
  beacon: { x: number; y: number };
}

const box = (x: number, y: number, w: number, h: number) =>
  `M${fmt(x)} ${fmt(y)}h${fmt(w)}v${fmt(h)}h${fmt(-w)}Z`;

function tvTower(x: number): string {
  const base = SKYLINE_HEIGHT;
  return (
    `M${fmt(x - 4)} ${base}L${fmt(x - 1.7)} 36h3.4L${fmt(x + 4)} ${base}Z` +
    `M${fmt(x - 7.5)} 31a7.5 6.2 0 1 0 15 0a7.5 6.2 0 1 0 -15 0Z` +
    `M${fmt(x - 1.2)} 26L${fmt(x - 0.6)} 11h1.2L${fmt(x + 1.2)} 26Z` +
    box(x - 0.35, 2, 0.7, 10) +
    box(x - 2.2, 16, 4.4, 1.2)
  );
}

export function buildSkyline(seed: number): SkylineArt {
  const rand = seeded(seed);
  const art: SkylineArt = {
    far: '',
    farLit: '',
    near: '',
    warm: '',
    cool: '',
    beacon: { x: 0, y: 0 },
  };
  const ground = SKYLINE_HEIGHT;

  const towerX = SKYLINE_WIDTH * 0.3;
  art.beacon = { x: towerX, y: 2 };
  for (let x = 10; x < SKYLINE_WIDTH - 30;) {
    const w = 13 + rand() * 15;
    const h = 44 + rand() * 34;
    if (Math.abs(x + w / 2 - towerX) > 24) {
      art.far += box(x, ground - h, w, h);
      const roof = rand();
      if (roof < 0.35) art.far += box(x + w * 0.25, ground - h - 5, w * 0.5, 5);
      else if (roof < 0.6)
        art.far += `M${fmt(x)} ${fmt(ground - h)}L${fmt(x + w / 2)} ${fmt(ground - h - 9)}L${fmt(x + w)} ${fmt(ground - h)}Z`;
      else if (roof < 0.8) art.far += box(x + w / 2 - 0.4, ground - h - 9, 0.8, 9);
      for (let wy = ground - h + 4; wy < ground - 44; wy += 5) {
        for (let wx = x + 2.5; wx < x + w - 3; wx += 4) {
          if (rand() < 0.16) art.farLit += box(wx, wy, 1.4, 1.8);
        }
      }
    }
    x += w + 8 + rand() * 30;
  }
  art.far += tvTower(towerX);

  for (let x = 0; x < SKYLINE_WIDTH;) {
    const w = Math.min(SKYLINE_WIDTH - x, 18 + rand() * 24);
    const h = 18 + rand() * 26 + (rand() < 0.22 ? 16 : 0);
    const top = ground - h;
    art.near += box(x, top, w, h);

    const roof = rand();
    if (roof < 0.25 && w > 22) {
      const inset = 4 + rand() * 3;
      const rise = 5 + rand() * 6;
      art.near += box(x + inset, top - rise, w - inset * 2, rise);
      if (rand() < 0.5) art.near += box(x + w / 2 - 0.5, top - rise - 8, 1, 8);
    } else if (roof < 0.42) {
      art.near += box(x + w * 0.3, top - 10 - rand() * 6, 1, 16);
    } else if (roof < 0.56) {
      art.near += `M${fmt(x)} ${fmt(top)}L${fmt(x + w * 0.5)} ${fmt(top - 7)}L${fmt(x + w)} ${fmt(top)}Z`;
    } else if (roof < 0.7) {
      art.near += box(x + 3, top - 3.5, 5.5, 3.5) + box(x + 4.6, top - 5.5, 2.2, 2);
    } else if (roof < 0.8) {
      art.near += `M${fmt(x + w * 0.2)} ${fmt(top)}q${fmt(w * 0.3)} ${fmt(-9)} ${fmt(w * 0.6)} 0Z`;
    }

    const lit = 0.05 + rand() * 0.24;
    const cols = Math.floor((w - 5) / 4.6);
    const rows = Math.floor((h - 7) / 5.6);
    const left = x + (w - (cols * 4.6 - 2.4)) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rand() > lit) continue;
        const pane = box(left + c * 4.6, top + 4.5 + r * 5.6, 1.8, 2.3);
        if (rand() < 0.16) art.cool += pane;
        else art.warm += pane;
      }
    }
    x += w;
  }
  return art;
}
