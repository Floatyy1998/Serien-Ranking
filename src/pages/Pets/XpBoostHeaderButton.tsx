import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Bolt from '@mui/icons-material/Bolt';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Check from '@mui/icons-material/Check';
import type firebase from 'firebase/compat/app';
import 'firebase/compat/database';
import { dbRef, userPath } from '../../services/db/ref';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { getXpBoostInventory, activateXpBoost } from '../../services/pet/dailySpinService';
import type { XpBoostItem } from '../../services/pet/dailySpinService';
import { tapScaleTight } from '../../lib/motion';
import { t } from '../../services/i18n';
import { onValue } from '../../services/db/subscribeValue';
import { MysteryBoxOverlay } from '../../components/pet/MysteryBoxOverlay';
import { usePetItems } from '../../hooks/pet/usePetItems';
import { PetItemsPanel, type DirectItemId } from './PetItemsPanel';
import { RARITY_COLORS, RARITY_LABELS } from '../../types/pet.types';
import { RARITY_INK, groupXpBoosts, xpBoostRarity } from '../../lib/pet/xpBoostRarity';

function getBoostColor(multiplier: number, episodes: number): string {
  return RARITY_COLORS[xpBoostRarity(multiplier, episodes)];
}

function getBoostInk(multiplier: number, episodes: number): string {
  return RARITY_INK[xpBoostRarity(multiplier, episodes)];
}

interface XpBoostHeaderButtonProps {
  /** Leckerli, Spielzeug oder Festmahl aus dem Vorrat einlösen. */
  onUseItem?: (id: DirectItemId) => Promise<boolean>;
}

export const XpBoostHeaderButton: React.FC<XpBoostHeaderButtonProps> = ({ onUseItem }) => {
  const { currentTheme } = useTheme();
  const { user } = useAuth() || {};
  const petItems = usePetItems();
  const itemTotal = Object.values(petItems).reduce((sum, n) => sum + n, 0);
  const [showBonusBox, setShowBonusBox] = useState(false);
  const [inventory, setInventory] = useState<XpBoostItem[]>([]);
  const [activeBoost, setActiveBoost] = useState<{
    multiplier: number;
    remainingEpisodes: number;
    originalEpisodes: number;
  } | null>(null);
  const [open, setOpen] = useState(false);
  const [activating, setActivating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load inventory
  useEffect(() => {
    if (!user?.uid) return;
    getXpBoostInventory(user.uid).then(setInventory);
  }, [user?.uid]);

  // Real-time active boost listener
  useEffect(() => {
    if (!user?.uid) return;
    const ref = dbRef(userPath(user.uid, 'activeXpBoost'));
    const handler = (snap: firebase.database.DataSnapshot) => {
      const data = snap.val();
      if (data && data.remainingEpisodes > 0) {
        setActiveBoost({
          multiplier: data.multiplier,
          remainingEpisodes: data.remainingEpisodes,
          originalEpisodes: data.originalEpisodes || data.remainingEpisodes,
        });
      } else {
        setActiveBoost(null);
      }
    };
    onValue(ref, handler);
    return () => ref.off('value', handler);
  }, [user?.uid]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleActivate = async (index: number) => {
    if (!user?.uid || activating) return;
    setActivating(true);
    const success = await activateXpBoost(user.uid, index);
    if (success) {
      const updated = await getXpBoostInventory(user.uid);
      setInventory(updated);
    }
    setActivating(false);
  };

  const boostGroups = groupXpBoosts(inventory);
  const hasBoosts = inventory.length > 0;
  const isEmpty = !hasBoosts && !activeBoost && itemTotal === 0;

  // Determine icon color + glow
  let iconColor = currentTheme.text.muted;
  let glowColor = 'transparent';
  let showPulse = false;

  if (activeBoost) {
    iconColor = getBoostColor(activeBoost.multiplier, activeBoost.originalEpisodes);
    glowColor = iconColor;
  } else if (hasBoosts) {
    // White pulse = "you have boosts, activate one!"
    iconColor = '#ffffff';
    glowColor = '#ffffff';
    showPulse = true;
  } else if (itemTotal > 0) {
    iconColor = '#ffffff';
  }

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      {/* Shield Icon Button */}
      <motion.button
        whileTap={tapScaleTight}
        onClick={() => setOpen((v) => !v)}
        aria-label={t('XP-Boosts & Vorräte')}
        aria-expanded={open}
        style={{
          position: 'relative',
          width: 36,
          height: 44,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
        }}
      >
        {/* Pulse ring for available boosts */}
        {showPulse && (
          <motion.div
            animate={{ scale: [1, 1.4], opacity: [0.5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              inset: -4,
              borderRadius: 8,
              border: `2px solid ${iconColor}`,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Glow behind shield when active */}
        {activeBoost && (
          <div
            style={{
              position: 'absolute',
              inset: -6,
              background: `radial-gradient(circle, ${glowColor}30, transparent 70%)`,
              pointerEvents: 'none',
              filter: 'blur(4px)',
            }}
          />
        )}

        {/* Shield SVG */}
        <svg
          viewBox="0 0 36 44"
          width={36}
          height={44}
          style={{
            position: 'relative',
            filter: activeBoost ? `drop-shadow(0 2px 8px ${glowColor}50)` : 'none',
            transition: 'filter 0.3s',
          }}
        >
          {/* Shield shape */}
          <path
            d="M18 2 L33 8 L33 20 Q33 35 18 42 Q3 35 3 20 L3 8 Z"
            fill={isEmpty ? currentTheme.background.surface : `${iconColor}20`}
            stroke={isEmpty ? currentTheme.border.default : iconColor}
            strokeWidth={1.5}
            style={{ transition: 'fill 0.3s, stroke 0.3s' }}
          />
          {/* XP text */}
          <text
            x="18"
            y="23"
            textAnchor="middle"
            dominantBaseline="central"
            fill={iconColor}
            fontWeight="900"
            fontSize="13"
            fontFamily="var(--font-display)"
            style={{ transition: 'fill 0.3s' }}
          >
            XP
          </text>
        </svg>

        {/* Active boost indicator dot */}
        {activeBoost && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{
              position: 'absolute',
              top: -2,
              right: -4,
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: iconColor,
              border: `2px solid ${currentTheme.background.default}`,
              boxShadow: `0 0 6px ${iconColor}60`,
            }}
          />
        )}

        {/* Inventory count badge */}
        {!activeBoost && inventory.length + itemTotal > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{
              position: 'absolute',
              top: -3,
              right: -5,
              minWidth: 16,
              height: 16,
              borderRadius: 8,
              background: iconColor,
              border: `2px solid ${currentTheme.background.default}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 9,
              fontWeight: 800,
              color: '#1a1a2e',
              padding: '0 3px',
            }}
          >
            {inventory.length + itemTotal}
          </motion.div>
        )}
      </motion.button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'absolute',
              top: 50,
              right: 0,
              width: 260,
              borderRadius: 16,
              background: currentTheme.background.card,
              border: `1px solid ${currentTheme.border.default}`,
              boxShadow: `0 12px 40px rgba(0,0,0,0.4), 0 0 0 1px ${currentTheme.border.default}`,
              zIndex: 100,
              maxHeight: 'min(70vh, 520px)',
              overflowY: 'auto',
              backdropFilter: 'var(--blur-lg)',
              WebkitBackdropFilter: 'var(--blur-lg)',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '14px 16px 10px',
                borderBottom: `1px solid ${currentTheme.border.default}`,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Bolt style={{ fontSize: 16, color: '#FFD93D' }} />
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                  color: currentTheme.text.primary,
                }}
              >
                XP Boosts
              </span>
            </div>

            {/* Active Boost */}
            {activeBoost && (
              <div
                style={{
                  margin: '10px 10px 0',
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: `color-mix(in srgb, ${getBoostColor(activeBoost.multiplier, activeBoost.originalEpisodes)} 16%, ${currentTheme.background.surface})`,
                  border: `1px solid ${getBoostColor(activeBoost.multiplier, activeBoost.originalEpisodes)}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: getBoostColor(activeBoost.multiplier, activeBoost.originalEpisodes),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Bolt
                    style={{
                      fontSize: 18,
                      color: getBoostInk(activeBoost.multiplier, activeBoost.originalEpisodes),
                    }}
                  />
                </motion.div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: getBoostColor(activeBoost.multiplier, activeBoost.originalEpisodes),
                    }}
                  >
                    {t('{x}x XP aktiv', { x: activeBoost.multiplier })}
                  </div>
                  <div style={{ fontSize: 11, color: currentTheme.text.muted }}>
                    {activeBoost.remainingEpisodes === 1
                      ? t('Noch 1 Episode')
                      : t('Noch {n} Episoden', { n: activeBoost.remainingEpisodes })}
                  </div>
                </div>
                <Check
                  style={{
                    fontSize: 18,
                    color: getBoostColor(activeBoost.multiplier, activeBoost.originalEpisodes),
                  }}
                />
              </div>
            )}

            {/* Inventory */}
            <div style={{ padding: 10, maxHeight: 220, overflowY: 'auto' }}>
              {inventory.length === 0 && !activeBoost && (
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

              {inventory.length > 0 && activeBoost && (
                <div
                  style={{
                    padding: '0 2px 8px',
                    fontSize: 11,
                    color: currentTheme.text.muted,
                  }}
                >
                  {t('Der nächste Boost lässt sich einlösen, sobald der aktive aufgebraucht ist.')}
                </div>
              )}

              {boostGroups.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {boostGroups.map((group) => {
                    const color = RARITY_COLORS[group.rarity];
                    const ink = RARITY_INK[group.rarity];
                    const disabled = !!activeBoost || activating;
                    const count = group.indices.length;

                    return (
                      <motion.button
                        key={group.key}
                        whileTap={disabled ? {} : { opacity: 0.7 }}
                        onClick={() => !disabled && handleActivate(group.indices[0])}
                        aria-disabled={disabled}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 10px 8px 8px',
                          borderRadius: 10,
                          border: `1px solid color-mix(in srgb, ${color} 55%, ${currentTheme.background.surface})`,
                          borderLeft: `4px solid ${color}`,
                          background: `color-mix(in srgb, ${color} 14%, ${currentTheme.background.surface})`,
                          cursor: disabled ? 'default' : 'pointer',
                          width: '100%',
                          textAlign: 'left',
                        }}
                      >
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            background: color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Bolt style={{ fontSize: 17, color: ink }} />
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: currentTheme.text.primary,
                            }}
                          >
                            {t('{x}x XP — {n} Episoden', {
                              x: group.multiplier,
                              n: group.episodeCount,
                            })}
                          </div>
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: 3,
                              padding: '1px 6px',
                              borderRadius: 4,
                              background: color,
                              color: ink,
                              fontSize: 10,
                              fontWeight: 800,
                              letterSpacing: '0.04em',
                              textTransform: 'uppercase',
                            }}
                          >
                            {t(RARITY_LABELS[group.rarity])}
                          </span>
                        </div>

                        {count > 1 && (
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 800,
                              color: currentTheme.text.primary,
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            ×{count}
                          </span>
                        )}
                        {!disabled && <PlayArrow style={{ fontSize: 18, color }} />}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Vorräte */}
            <div
              style={{
                padding: '12px 16px 10px',
                borderTop: `1px solid ${currentTheme.border.default}`,
                borderBottom: `1px solid ${currentTheme.border.default}`,
                fontSize: 14,
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
                color: currentTheme.text.primary,
              }}
            >
              {t('Vorräte')}
            </div>
            <PetItemsPanel
              items={petItems}
              onUseItem={onUseItem}
              onOpenBonusBox={() => {
                setOpen(false);
                setShowBonusBox(true);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Per Portal an document.body: in der Kopfzeile wäre position:fixed eingesperrt */}
      {showBonusBox &&
        createPortal(
          <MysteryBoxOverlay totalEpisodes={0} bonus onClose={() => setShowBonusBox(false)} />,
          document.body
        )}
    </div>
  );
};
