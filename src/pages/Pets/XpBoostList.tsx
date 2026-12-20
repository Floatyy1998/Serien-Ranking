import PlayArrow from '@mui/icons-material/PlayArrow';
import { motion } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { RARITY_COLORS, RARITY_LABELS, type AccessoryRarity } from '../../types/pet.types';
import {
  RARITY_INK,
  groupXpBoosts,
  xpBoostRarity,
  type XpBoostLike,
} from '../../lib/pet/xpBoostRarity';
import { t } from '../../services/i18n';

export interface ActiveXpBoost {
  multiplier: number;
  remainingEpisodes: number;
  originalEpisodes: number;
}

interface XpBoostListProps {
  inventory: XpBoostLike[];
  activeBoost: ActiveXpBoost | null;
  busy?: boolean;
  onActivate: (index: number) => void;
}

function rarityText(rarity: AccessoryRarity): string {
  return `color-mix(in srgb, ${RARITY_COLORS[rarity]} 70%, #ffffff)`;
}

const BoostTile = ({
  rarity,
  multiplier,
  size,
}: {
  rarity: AccessoryRarity;
  multiplier: number;
  size: number;
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 10,
      background: RARITY_COLORS[rarity],
      color: RARITY_INK[rarity],
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      lineHeight: 1,
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -2px 0 rgba(0,0,0,0.18)',
    }}
  >
    <span
      style={{
        fontFamily: 'var(--font-display)',
        fontWeight: 900,
        fontSize: 15,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {multiplier}×
    </span>
    <span style={{ fontSize: 8, fontWeight: 800, letterSpacing: '0.08em', marginTop: 2 }}>XP</span>
  </div>
);

export const XpBoostList: React.FC<XpBoostListProps> = ({
  inventory,
  activeBoost,
  busy = false,
  onActivate,
}) => {
  const { currentTheme } = useTheme();
  const groups = groupXpBoosts(inventory);
  const disabled = !!activeBoost || busy;

  const activeRarity = activeBoost
    ? xpBoostRarity(activeBoost.multiplier, activeBoost.originalEpisodes)
    : null;
  const activeShare = activeBoost
    ? Math.max(
        0,
        Math.min(100, (activeBoost.remainingEpisodes / activeBoost.originalEpisodes) * 100)
      )
    : 0;

  return (
    <>
      {activeBoost && activeRarity && (
        <div
          style={{
            margin: '10px 10px 0',
            padding: '10px 12px 11px 10px',
            borderRadius: 12,
            background: currentTheme.background.surface,
            border: `1px solid ${RARITY_COLORS[activeRarity]}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BoostTile rarity={activeRarity} multiplier={activeBoost.multiplier} size={38} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: currentTheme.text.primary }}>
                {t('{x}x XP aktiv', { x: activeBoost.multiplier })}
              </div>
              <div style={{ fontSize: 11, color: currentTheme.text.muted, marginTop: 1 }}>
                {activeBoost.remainingEpisodes === 1
                  ? t('Noch 1 Episode')
                  : t('Noch {n} Episoden', { n: activeBoost.remainingEpisodes })}
              </div>
            </div>
          </div>
          <div
            style={{
              marginTop: 10,
              height: 4,
              borderRadius: 2,
              background: currentTheme.border.default,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${activeShare}%`,
                height: '100%',
                borderRadius: 2,
                background: RARITY_COLORS[activeRarity],
              }}
            />
          </div>
        </div>
      )}

      <div style={{ padding: 10 }}>
        {groups.length === 0 && !activeBoost && (
          <div
            style={{
              padding: '20px 10px',
              textAlign: 'center',
              color: currentTheme.text.muted,
              fontSize: 13,
            }}
          >
            {t('Keine Boosts vorhanden.')}
            <br />
            <span style={{ fontSize: 11, opacity: 0.7 }}>
              {t("Boosts gibt's beim Daily Spin & in Mystery Boxen!")}
            </span>
          </div>
        )}

        {groups.length > 0 && activeBoost && (
          <div style={{ padding: '0 2px 8px', fontSize: 11, color: currentTheme.text.muted }}>
            {t('Der nächste Boost lässt sich einlösen, sobald der aktive aufgebraucht ist.')}
          </div>
        )}

        {groups.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {groups.map((group) => {
              const count = group.indices.length;
              return (
                <motion.button
                  key={group.key}
                  data-boost={group.key}
                  whileTap={disabled ? {} : { opacity: 0.7 }}
                  onClick={() => !disabled && onActivate(group.indices[0])}
                  aria-disabled={disabled}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '7px 8px 7px 7px',
                    borderRadius: 12,
                    border: `1px solid ${currentTheme.border.default}`,
                    background: currentTheme.background.surface,
                    cursor: disabled ? 'default' : 'pointer',
                    width: '100%',
                    textAlign: 'left',
                  }}
                >
                  <BoostTile rarity={group.rarity} multiplier={group.multiplier} size={38} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: currentTheme.text.primary,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {t('{n} Episoden', { n: group.episodeCount })}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.02em',
                        color: rarityText(group.rarity),
                        marginTop: 1,
                      }}
                    >
                      {t(RARITY_LABELS[group.rarity])}
                    </div>
                  </div>
                  {count > 1 && (
                    <span
                      style={{
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: currentTheme.background.default,
                        border: `1px solid ${currentTheme.border.default}`,
                        color: currentTheme.text.secondary,
                        fontSize: 12,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      ×{count}
                    </span>
                  )}
                  {!disabled && (
                    <PlayArrow style={{ fontSize: 18, color: currentTheme.text.muted }} />
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};
