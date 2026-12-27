import { describe, expect, it } from 'vitest';
import { buildFirework } from './firework';
import { buildMirrorBall } from './mirrorBall';
import { buildSkyline } from './skyline';
import { buildCoil, buildSwag } from './streamer';

const isDrawable = (d: string) => d.startsWith('M') && !/NaN|Infinity|undefined/.test(d);

describe('newYearArt', () => {
  it('builds valid ribbons with a front and a back side', () => {
    const shapes = [
      buildCoil({ length: 100, turns: 3.5, radius: 6, band: 6 }),
      buildSwag({ span: 120, top: 4, drop: 15, band: 6, twists: 4 }),
    ];
    for (const shape of shapes) {
      expect(isDrawable(shape.front)).toBe(true);
      expect(isDrawable(shape.back)).toBe(true);
    }
  });

  it.each(['chrysanthemum', 'willow', 'peony'] as const)('builds a valid %s shell', (kind) => {
    const art = buildFirework(kind, 1);
    expect(isDrawable(art.outer)).toBe(true);
    expect(isDrawable(art.inner)).toBe(true);
    expect(isDrawable(art.stars)).toBe(true);
    for (const spark of [...art.tips, ...art.glows, ...art.glitter]) {
      expect(Number.isFinite(spark.x + spark.y + spark.r)).toBe(true);
    }
  });

  it('builds a valid mirror ball and skyline', () => {
    const ball = buildMirrorBall(7);
    expect(ball.tiles.every((tile) => isDrawable(tile.d))).toBe(true);
    expect(ball.tiles.every((tile) => /^#[0-9a-f]{6}$/.test(tile.fill))).toBe(true);
    const city = buildSkyline(5);
    for (const d of [city.far, city.farLit, city.near, city.warm, city.cool]) {
      expect(isDrawable(d)).toBe(true);
    }
  });

  it('draws the same picture for the same seed', () => {
    expect(buildSkyline(5)).toEqual(buildSkyline(5));
    expect(buildFirework('willow', 23)).toEqual(buildFirework('willow', 23));
  });
});
