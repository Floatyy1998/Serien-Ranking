/**
 * WrappedNotAvailablePage - Seite wenn Wrapped noch nicht verfügbar ist
 */

import { motion } from 'framer-motion';
import ArrowBack from '@mui/icons-material/ArrowBack';
import AutoStories from '@mui/icons-material/AutoStories';
import MenuBook from '@mui/icons-material/MenuBook';
import PlayCircle from '@mui/icons-material/PlayCircle';
import Schedule from '@mui/icons-material/Schedule';
import Star from '@mui/icons-material/Star';
import Theaters from '@mui/icons-material/Theaters';
import TrendingUp from '@mui/icons-material/TrendingUp';
import { useTheme } from '../../contexts/ThemeContext';
import { tapScaleSmall } from '../../lib/motion';
import { dateLocale, t } from '../../services/i18n';
import { wrappedCutoff } from '../../lib/wrapped/wrappedPeriod';

interface Props {
  year: number;
  onBack: () => void;
}

// Floating Icon Animation
const FloatingIcon: React.FC<{
  icon: React.ReactNode;
  delay: number;
  x: number;
  y: number;
  size: number;
}> = ({ icon, delay, x, y, size }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0 }}
    animate={{
      opacity: [0, 0.3, 0.3, 0],
      scale: [0.5, 1, 1, 0.5],
      y: [0, -20, -20, 0],
    }}
    transition={{
      duration: 4,
      delay,
      repeat: Infinity,
      ease: 'easeInOut',
    }}
    style={{
      position: 'absolute',
      left: `${x}%`,
      top: `${y}%`,
      color: 'rgba(255, 255, 255, 0.2)',
      fontSize: size,
      pointerEvents: 'none',
    }}
  >
    {icon}
  </motion.div>
);

export const WrappedNotAvailablePage: React.FC<Props> = ({ year, onBack }) => {
  const { currentTheme } = useTheme();
  return (
    <div
      style={{
        minHeight: 'var(--vh, 100vh)',
        background: currentTheme.background.default,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Floating Background Icons */}
      <FloatingIcon icon={<PlayCircle />} delay={0} x={10} y={20} size={40} />
      <FloatingIcon icon={<Star />} delay={0.5} x={85} y={15} size={32} />
      <FloatingIcon icon={<Theaters />} delay={1} x={80} y={70} size={36} />
      <FloatingIcon icon={<TrendingUp />} delay={1.5} x={15} y={75} size={28} />
      <FloatingIcon icon={<PlayCircle />} delay={2} x={50} y={85} size={24} />
      <FloatingIcon icon={<Star />} delay={2.5} x={25} y={40} size={20} />

      {/* Main Icon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 15, stiffness: 200 }}
        style={{
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          background: `linear-gradient(135deg, ${currentTheme.primary} 0%, ${currentTheme.accent} 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '32px',
          boxShadow: 'none',
          position: 'relative',
        }}
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          style={{
            position: 'absolute',
            inset: -4,
            borderRadius: '50%',
            border: '2px dashed rgba(255, 255, 255, 0.3)',
          }}
        />
        <Schedule style={{ fontSize: 56, color: 'white' }} />
      </motion.div>

      {/* Year Badge */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{
          background: 'var(--glass-heavy)',
          backdropFilter: 'var(--blur-sm)',
          WebkitBackdropFilter: 'var(--blur-sm)',
          borderRadius: '20px',
          padding: '8px 20px',
          marginBottom: '16px',
          border: '1px solid var(--glass-border-medium)',
        }}
      >
        <span style={{ color: 'white', fontWeight: 600, fontSize: '15px' }}>Wrapped {year}</span>
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        style={{
          fontSize: '28px',
          fontWeight: 700,
          fontFamily: 'var(--font-display)',
          color: 'white',
          marginBottom: '16px',
          letterSpacing: '-0.5px',
        }}
      >
        {t('Ab {date}', {
          date: new Date(wrappedCutoff(year)).toLocaleDateString(dateLocale(), {
            day: 'numeric',
            month: 'long',
          }),
        })}
      </motion.h1>

      {/* Description */}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        style={{
          fontSize: '16px',
          color: 'rgba(255, 255, 255, 0.7)',
          maxWidth: '360px',
          lineHeight: 1.6,
          marginBottom: '40px',
        }}
      >
        {t(
          'Dein Jahresrückblick läuft eine Woche lang, vom 6. bis 12. Dezember. Gezählt wird alles vom 1. Januar bis 5. Dezember.'
        )}
      </motion.p>

      {/* Stats Preview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '12px',
          marginBottom: '40px',
        }}
      >
        {[
          { icon: <PlayCircle />, label: t('Serien') },
          { icon: <Theaters />, label: t('Filme') },
          { icon: <AutoStories />, label: t('Manga') },
          { icon: <MenuBook />, label: t('Bücher') },
        ].map((item, i) => (
          <motion.div
            key={i}
            whileHover={{ scale: 1.05 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              minWidth: '72px',
              padding: '14px 12px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            }}
          >
            <div
              style={{ color: 'var(--theme-primary, #667eea)', fontSize: '24px', display: 'flex' }}
            >
              {item.icon}
            </div>
            <span style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '13px' }}>
              {item.label}
            </span>
          </motion.div>
        ))}
      </motion.div>

      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        whileHover={{ scale: 1.02 }}
        whileTap={tapScaleSmall}
        onClick={onBack}
        style={{
          background: `linear-gradient(135deg, ${currentTheme.primary} 0%, ${currentTheme.accent} 100%)`,
          border: 'none',
          borderRadius: '12px',
          padding: '14px 32px',
          color: 'white',
          fontSize: '16px',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12), 0 8px 24px rgba(102, 126, 234, 0.2)',
        }}
      >
        <ArrowBack style={{ fontSize: 20 }} />
        {t('Zurück zur Startseite')}
      </motion.button>
    </div>
  );
};

export default WrappedNotAvailablePage;
