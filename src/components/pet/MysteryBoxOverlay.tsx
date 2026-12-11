import { AnimatePresence, motion } from 'framer-motion';
import React, { useState } from 'react';
import Close from '@mui/icons-material/Close';
import Inventory2 from '@mui/icons-material/Inventory2';
import LockOpen from '@mui/icons-material/LockOpen';
import Bolt from '@mui/icons-material/Bolt';
import CardGiftcard from '@mui/icons-material/CardGiftcard';
import Diamond from '@mui/icons-material/Diamond';
import Wallpaper from '@mui/icons-material/Wallpaper';
import { useAuth } from '../../contexts/AuthContext';
import { openBonusBox, openMysteryBox } from '../../services/pet/mysteryBoxService';
import type { MysteryBoxReward } from '../../services/pet/mysteryBoxService';
import { RARITY_COLORS, RARITY_LABELS } from '../../types/pet.types';
import type { AccessoryRarity } from '../../types/pet.types';
import { tapScale } from '../../lib/motion';
import { t } from '../../services/i18n';
import { playRevealSound } from '../../services/settings/effectSounds';
import { PET_ITEMS } from './data/petItems';
import { PetItemIcon } from './PetItemIcon';
import { SoundToggleButton } from './SoundToggleButton';

function getRewardIcon(reward: MysteryBoxReward) {
  switch (reward.type) {
    case 'accessory':
      return reward.rarity === 'epic' || reward.rarity === 'legendary' ? (
        <Diamond style={{ fontSize: 72, color: '#E040FB' }} />
      ) : (
        <CardGiftcard style={{ fontSize: 72, color: '#2196F3' }} />
      );
    case 'xp_boost':
      return <Bolt style={{ fontSize: 72, color: '#FFD93D' }} />;
    case 'background':
      return <Wallpaper style={{ fontSize: 72, color: '#00D4FF' }} />;
    case 'item':
      return reward.itemId ? (
        <PetItemIcon
          id={reward.itemId}
          style={{ fontSize: 72, color: RARITY_COLORS[reward.rarity] }}
        />
      ) : (
        <CardGiftcard style={{ fontSize: 72, color: '#9E9E9E' }} />
      );
    default:
      return <CardGiftcard style={{ fontSize: 72, color: '#9E9E9E' }} />;
  }
}

interface MysteryBoxOverlayProps {
  totalEpisodes: number;
  onClose: () => void;
  /** Bonus-Box aus dem Vorrat statt einer erspielten Box. */
  bonus?: boolean;
}

export const MysteryBoxOverlay: React.FC<MysteryBoxOverlayProps> = ({
  totalEpisodes,
  onClose,
  bonus = false,
}) => {
  const { user } = useAuth() || {};
  const [phase, setPhase] = useState<'closed' | 'shaking' | 'opening' | 'reveal' | 'gone'>(
    'closed'
  );
  const [reward, setReward] = useState<MysteryBoxReward | null>(null);

  const handleOpen = async () => {
    if (!user?.uid) return;

    setPhase('shaking');

    setTimeout(async () => {
      setPhase('opening');

      const result = bonus
        ? await openBonusBox(user.uid)
        : await openMysteryBox(user.uid, totalEpisodes);
      if (result) {
        setReward(result);
        setTimeout(() => {
          setPhase('reveal');
          playRevealSound(0.6, 3000);
        }, 800);
      } else {
        // Transaktion verloren (Box parallel schon geöffnet) — sonst hängt das Overlay in 'opening' fest
        setPhase('gone');
      }
    }, 1500);
  };

  const rarityColor = reward ? RARITY_COLORS[reward.rarity] || '#9E9E9E' : '#FF9800';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          background: 'rgba(0,0,0,0.88)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}
      >
        <button
          onClick={onClose}
          aria-label={t('Schließen')}
          style={{
            position: 'absolute',
            top: 'calc(16px + env(safe-area-inset-top, 0px))',
            right: 16,
            background: 'none',
            border: 'none',
            color: 'white',
            fontSize: 28,
            cursor: 'pointer',
            zIndex: 10001,
            lineHeight: 1,
          }}
        >
          <Close style={{ fontSize: 28 }} />
        </button>
        <SoundToggleButton />

        <motion.h2
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          style={{
            color: 'white',
            fontSize: 22,
            fontWeight: 800,
            fontFamily: 'var(--font-display)',
            marginBottom: 32,
            textAlign: 'center',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {phase === 'reveal' ? (
            t('Belohnung!')
          ) : (
            <>
              <Inventory2 style={{ fontSize: 22, color: '#E040FB' }} />
              {bonus ? t('Bonus-Box') : t('Mystery Box')}
            </>
          )}
        </motion.h2>

        {phase !== 'reveal' && phase !== 'gone' && (
          <motion.div
            animate={
              phase === 'shaking'
                ? {
                    rotate: [0, -5, 5, -5, 5, -3, 3, -2, 2, 0],
                    scale: [1, 1.02, 1.02, 1.03, 1.03, 1.04, 1.04, 1.05, 1.05, 1.1],
                  }
                : phase === 'opening'
                  ? { scale: [1.1, 1.3, 0], rotate: [0, 10, -180], opacity: [1, 1, 0] }
                  : {}
            }
            transition={
              phase === 'shaking'
                ? { duration: 1.5, ease: 'easeInOut' }
                : phase === 'opening'
                  ? { duration: 0.8, ease: 'easeIn' }
                  : {}
            }
            style={{
              width: 160,
              height: 160,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 32,
            }}
          >
            <div
              style={{
                width: 140,
                height: 140,
                borderRadius: 24,
                background: 'linear-gradient(145deg, #2d1b69, #1a0f3c)',
                border: '3px solid #FFD93D50',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  '0 0 40px rgba(255,217,61,0.2), 0 0 80px rgba(156,39,176,0.15), inset 0 0 30px rgba(255,217,61,0.05)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <motion.div
                animate={{ x: [-200, 200] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  background:
                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)',
                }}
              />
              <Inventory2
                style={{ fontSize: 56, color: phase === 'shaking' ? '#E040FB' : '#9C27B0' }}
              />
            </div>
          </motion.div>
        )}

        {phase === 'reveal' && reward && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 12, stiffness: 150 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
              marginBottom: 32,
            }}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              style={{
                width: 250,
                height: 250,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${rarityColor}50, ${rarityColor}15, transparent)`,
                filter: 'blur(40px)',
                position: 'absolute',
              }}
            />

            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 10, delay: 0.1 }}
            >
              {getRewardIcon(reward)}
            </motion.div>

            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              style={{
                color: 'white',
                fontSize: 22,
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
                textAlign: 'center',
              }}
            >
              {reward.label}
            </motion.span>

            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.45 }}
              style={{
                background: `${rarityColor}25`,
                color: rarityColor,
                padding: '4px 14px',
                borderRadius: 20,
                fontSize: 13,
                fontWeight: 700,
                boxShadow: `0 0 20px ${rarityColor}30`,
              }}
            >
              {RARITY_LABELS[reward.rarity as AccessoryRarity]
                ? t(RARITY_LABELS[reward.rarity as AccessoryRarity])
                : t('Belohnung')}
            </motion.span>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, textAlign: 'center' }}
            >
              {reward.type === 'accessory' && t('Exklusives Accessoire freigeschaltet!')}
              {reward.type === 'background' &&
                t('Neuer Hintergrund freigeschaltet — statte dein Pet aus!')}
              {reward.type === 'xp_boost' &&
                t('{x}x XP Boost — aktiviere ihn auf der Pet-Seite!', {
                  x: reward.xpMultiplier ?? 2,
                })}
              {reward.type === 'item' &&
                reward.itemId &&
                ((reward.itemCount ?? 1) > 1
                  ? t('Alle landen in deinem Vorrat.')
                  : t(PET_ITEMS[reward.itemId].description))}
            </motion.p>
          </motion.div>
        )}

        {/* Box war schon weg (anderes Gerät hat sie geöffnet) */}
        {phase === 'gone' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
              marginBottom: 32,
              textAlign: 'center',
            }}
          >
            <Inventory2 style={{ fontSize: 56, color: 'rgba(255,255,255,0.35)' }} />
            <span
              style={{
                color: 'white',
                fontSize: 18,
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
              }}
            >
              {t('Diese Box wurde schon geöffnet')}
            </span>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, margin: 0, maxWidth: 320 }}>
              {t(
                'Wahrscheinlich auf einem anderen Gerät eingelöst. Die nächste Box wartet nach den nächsten Episoden auf dich.'
              )}
            </p>
            <motion.button
              whileTap={tapScale}
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.1)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 16,
                padding: '10px 32px',
                fontSize: 15,
                fontWeight: 600,
                cursor: 'pointer',
                marginTop: 8,
              }}
            >
              {t('Alles klar')}
            </motion.button>
          </motion.div>
        )}

        {phase === 'closed' && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={tapScale}
            onClick={handleOpen}
            style={{
              background: 'linear-gradient(135deg, #9C27B0, #E040FB)',
              color: 'white',
              border: 'none',
              borderRadius: 16,
              padding: '14px 48px',
              fontSize: 18,
              fontWeight: 800,
              fontFamily: 'var(--font-display)',
              cursor: 'pointer',
              boxShadow: '0 6px 24px rgba(156,39,176,0.4)',
            }}
          >
            <LockOpen style={{ fontSize: 20, marginRight: 4 }} /> {t('Öffnen!')}
          </motion.button>
        )}

        {phase === 'reveal' && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            whileHover={{ scale: 1.05 }}
            whileTap={tapScale}
            onClick={onClose}
            style={{
              background: `linear-gradient(135deg, ${rarityColor}, ${rarityColor}cc)`,
              color: '#fff',
              border: 'none',
              borderRadius: 16,
              padding: '14px 48px',
              fontSize: 16,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: `0 6px 24px ${rarityColor}50`,
            }}
          >
            {t('Einsammeln')}
          </motion.button>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
