import { useTheme } from '../../contexts/ThemeContext';
import { PetItemsPanel } from '../Pets/PetItemsPanel';
import { PetReviveConfirm } from '../Pets/PetReviveConfirm';
import { StreakShieldDialog } from '../HomePage/sheets/StreakShieldDialog';
import { makeDevPet } from './devPets';
import { XpBoostList } from '../Pets/XpBoostList';

/** Vorrats-Liste mit allen sieben Verbrauchsgütern, daneben der leere Zustand. */
export const PetItemsPreview = () => {
  const { currentTheme } = useTheme();
  const card = {
    width: 260,
    borderRadius: 16,
    background: currentTheme.background.card,
    border: `1px solid ${currentTheme.border.default}`,
    overflow: 'hidden',
  } as const;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 16 }}>
      <div style={card}>
        <PetItemsPanel
          items={{
            treat: 3,
            toy: 1,
            feast: 2,
            extraSpin: 1,
            bonusBox: 2,
            streakPass: 1,
            elixir: 1,
          }}
          onUseItem={async () => true}
          onOpenBonusBox={() => {}}
        />
      </div>
      <div style={card}>
        <PetItemsPanel
          items={{
            treat: 0,
            toy: 0,
            feast: 0,
            extraSpin: 0,
            bonusBox: 0,
            streakPass: 0,
            elixir: 0,
          }}
          onOpenBonusBox={() => {}}
        />
      </div>
    </div>
  );
};

export const PetReviveElixirPreview = () => (
  <PetReviveConfirm
    pet={makeDevPet('hedgehog', 14, { name: 'Stachel', isAlive: false })}
    show
    elixirs={2}
    onClose={() => {}}
    onConfirm={() => {}}
  />
);

export const StreakPassPreview = () => (
  <StreakShieldDialog
    showConfirm
    freePass
    pet={null}
    streak={{ currentStreak: 23, longestStreak: 40, lastWatchDate: '2026-11-22' }}
    flameColor="#f59e0b"
    shieldLoading={false}
    onClose={() => {}}
    onActivate={() => {}}
  />
);

const boosts = (list: [number, number, number][]) =>
  list.flatMap(([multiplier, episodeCount, n]) =>
    Array.from({ length: n }, () => ({ multiplier, episodeCount }))
  );

/** XP-Boost-Menü: volle Liste, laufender Boost, leer. */
export const XpBoostListPreview = () => {
  const { currentTheme } = useTheme();
  const card = {
    width: 260,
    borderRadius: 16,
    background: currentTheme.background.card,
    border: `1px solid ${currentTheme.border.default}`,
    overflow: 'hidden',
  } as const;
  const inv = boosts([
    [2, 5, 4],
    [3, 10, 21],
    [2, 2, 3],
    [3, 5, 10],
    [2, 10, 2],
    [3, 15, 1],
  ]);
  return (
    <div
      style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 16, alignItems: 'flex-start' }}
    >
      <div style={card}>
        <XpBoostList inventory={inv} activeBoost={null} onActivate={() => {}} />
      </div>
      <div style={card}>
        <XpBoostList
          inventory={inv.slice(0, 8)}
          activeBoost={{ multiplier: 3, remainingEpisodes: 7, originalEpisodes: 10 }}
          onActivate={() => {}}
        />
      </div>
      <div style={card}>
        <XpBoostList inventory={[]} activeBoost={null} onActivate={() => {}} />
      </div>
    </div>
  );
};
