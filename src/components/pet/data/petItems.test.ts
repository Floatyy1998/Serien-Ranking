import { afterEach, describe, expect, it, vi } from 'vitest';
import { ITEM_POOLS, PET_ITEMS, readPetItems, rollPetItem, type PetItemSource } from './petItems';

afterEach(() => vi.restoreAllMocks());

const SOURCES: PetItemSource[] = ['spin', 'box'];
const RARITIES = Object.keys(ITEM_POOLS.spin) as (keyof typeof ITEM_POOLS.spin)[];

const share = (source: PetItemSource, rarity: keyof typeof ITEM_POOLS.spin, id: string): number => {
  const pool = ITEM_POOLS[source][rarity];
  const total = pool.reduce((sum, [, weight]) => sum + weight, 0);
  return (pool.find(([item]) => item === id)?.[1] ?? 0) / total;
};

describe('Vorrats-Töpfe', () => {
  it('enthalten nur bekannte Verbrauchsgüter', () => {
    for (const source of SOURCES) {
      for (const pool of Object.values(ITEM_POOLS[source])) {
        expect(pool.length).toBeGreaterThan(0);
        for (const [id, weight] of pool) {
          expect(PET_ITEMS[id], id).toBeDefined();
          expect(weight).toBeGreaterThan(0);
        }
      }
    }
  });

  it('das Glücksrad gibt nie einen Extra-Dreh, eine Box nie eine Bonus-Box', () => {
    for (const rarity of RARITIES) {
      expect(share('spin', rarity, 'extraSpin'), rarity).toBe(0);
      expect(share('box', rarity, 'bonusBox'), rarity).toBe(0);
    }
    expect(share('spin', 'rare', 'bonusBox')).toBeGreaterThan(0);
    expect(share('box', 'rare', 'extraSpin')).toBeGreaterThan(0);
  });

  it('der Streak-Freischein steckt nur im epischen und legendären Topf, je mit einem Sechstel', () => {
    for (const source of SOURCES) {
      expect(share(source, 'common', 'streakPass')).toBe(0);
      expect(share(source, 'uncommon', 'streakPass')).toBe(0);
      expect(share(source, 'rare', 'streakPass')).toBe(0);
      expect(share(source, 'epic', 'streakPass')).toBeCloseTo(1 / 6);
      expect(share(source, 'legendary', 'streakPass')).toBeCloseTo(1 / 6);
    }
    expect(PET_ITEMS.streakPass.rarity).toBe('legendary');
  });
});

describe('rollPetItem', () => {
  it('würfelt nach Gewicht', () => {
    const at = (roll: number) => {
      vi.spyOn(Math, 'random').mockReturnValue(roll);
      return rollPetItem('spin', 'epic');
    };
    expect(at(0)).toBe('bonusBox');
    expect(at(0.49)).toBe('bonusBox');
    expect(at(0.5)).toBe('streakPass');
    expect(at(0.66)).toBe('streakPass');
    expect(at(0.67)).toBe('elixir');
    expect(at(0.999)).toBe('elixir');
  });

  it('gleich gewichtete Töpfe verteilen gleichmäßig', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    expect(rollPetItem('box', 'uncommon')).toBe('extraSpin');
    expect(rollPetItem('spin', 'uncommon')).toBe('feast');
    expect(rollPetItem('spin', 'rare')).toBe('bonusBox');
    expect(rollPetItem('box', 'rare')).toBe('extraSpin');
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(rollPetItem('box', 'common')).toBe('treat');
    expect(rollPetItem('spin', 'rare')).toBe('feast');
    expect(rollPetItem('box', 'epic')).toBe('extraSpin');
  });
});

describe('readPetItems', () => {
  it('liest nur gültige Zählerstände', () => {
    expect(readPetItems(null).treat).toBe(0);
    expect(readPetItems({ treat: 2, toy: -1, elixir: '3' })).toMatchObject({
      treat: 2,
      toy: 0,
      elixir: 0,
    });
  });
});
