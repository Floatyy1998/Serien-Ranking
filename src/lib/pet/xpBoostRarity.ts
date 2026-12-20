import type { AccessoryRarity } from '../../types/pet.types';

export interface XpBoostLike {
  multiplier: number;
  episodeCount: number;
}

export interface XpBoostGroup {
  key: string;
  multiplier: number;
  episodeCount: number;
  rarity: AccessoryRarity;
  indices: number[];
}

const RARITY_RANK: Record<AccessoryRarity, number> = {
  legendary: 0,
  epic: 1,
  rare: 2,
  uncommon: 3,
  common: 4,
};

export const RARITY_INK: Record<AccessoryRarity, string> = {
  common: '#161616',
  uncommon: '#0b1f0c',
  rare: '#06182b',
  epic: '#ffffff',
  legendary: '#241400',
};

function extraXp(multiplier: number, episodes: number): number {
  return (multiplier - 1) * episodes;
}

export function xpBoostRarity(multiplier: number, episodes: number): AccessoryRarity {
  const extra = extraXp(multiplier, episodes);
  if (extra >= 30) return 'legendary';
  if (extra >= 20) return 'epic';
  if (extra >= 10) return 'rare';
  if (extra >= 5) return 'uncommon';
  return 'common';
}

export function groupXpBoosts(inventory: XpBoostLike[]): XpBoostGroup[] {
  const groups = new Map<string, XpBoostGroup>();
  inventory.forEach((boost, index) => {
    const key = `${boost.multiplier}x${boost.episodeCount}`;
    const existing = groups.get(key);
    if (existing) {
      existing.indices.push(index);
      return;
    }
    groups.set(key, {
      key,
      multiplier: boost.multiplier,
      episodeCount: boost.episodeCount,
      rarity: xpBoostRarity(boost.multiplier, boost.episodeCount),
      indices: [index],
    });
  });
  return [...groups.values()].sort(
    (a, b) =>
      RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity] ||
      extraXp(b.multiplier, b.episodeCount) - extraXp(a.multiplier, a.episodeCount) ||
      b.multiplier - a.multiplier
  );
}
