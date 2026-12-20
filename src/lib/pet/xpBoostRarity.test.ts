import { describe, expect, it } from 'vitest';
import { groupXpBoosts, xpBoostRarity } from './xpBoostRarity';

describe('xpBoostRarity', () => {
  it('folgt den Stufen der Mystery-Box', () => {
    expect(xpBoostRarity(2, 2)).toBe('common');
    expect(xpBoostRarity(2, 5)).toBe('uncommon');
    expect(xpBoostRarity(2, 10)).toBe('rare');
    expect(xpBoostRarity(3, 5)).toBe('rare');
    expect(xpBoostRarity(3, 10)).toBe('epic');
    expect(xpBoostRarity(3, 15)).toBe('legendary');
  });
});

describe('groupXpBoosts', () => {
  it('fasst gleiche Boosts zusammen und sortiert die seltensten nach oben', () => {
    const groups = groupXpBoosts([
      { multiplier: 2, episodeCount: 5 },
      { multiplier: 3, episodeCount: 10 },
      { multiplier: 2, episodeCount: 2 },
      { multiplier: 2, episodeCount: 5 },
      { multiplier: 3, episodeCount: 5 },
      { multiplier: 2, episodeCount: 10 },
    ]);
    expect(groups.map((g) => g.key)).toEqual(['3x10', '3x5', '2x10', '2x5', '2x2']);
    expect(groups.find((g) => g.key === '2x5')?.indices).toEqual([0, 3]);
  });
});
