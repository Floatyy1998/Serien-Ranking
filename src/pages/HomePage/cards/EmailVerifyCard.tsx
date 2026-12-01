import MarkEmailUnreadRounded from '@mui/icons-material/MarkEmailUnreadRounded';
import { motion } from 'framer-motion';
import { useEmailVerification } from '../../../contexts/EmailVerificationContext';
import { useTheme } from '../../../contexts/ThemeContext';
import { tapScaleTight } from '../../../lib/motion';
import { t } from '../../../services/i18n';
import { getOptimalTextColor } from '../../../theme/colorUtils';

export const EmailVerifyCard = () => {
  const { currentTheme } = useTheme();
  const { pending, email, resendBlocked, resend } = useEmailVerification();

  if (!pending) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="liquid-glass"
      role="status"
      style={{
        margin: '0 16px var(--home-row-gap)',
        borderRadius: 'var(--radius-xl)',
        padding: '14px 16px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        gap: 12,
      }}
    >
      <div
        aria-hidden
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--theme-primary-12)',
          border: '1px solid var(--theme-primary-25)',
          color: currentTheme.primary,
        }}
      >
        <MarkEmailUnreadRounded />
      </div>
      <div style={{ flex: '1 1 200px', minWidth: 0 }}>
        <div
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: currentTheme.text.secondary,
            marginBottom: 2,
          }}
        >
          {t('Bestätige deine E-Mail-Adresse')}
        </div>
        {email && (
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: currentTheme.primary,
              marginBottom: 2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {email}
          </div>
        )}
        <div style={{ fontSize: 12.5, lineHeight: 1.45, color: currentTheme.text.muted }}>
          {t(
            'Der Link liegt in deinem Postfach. Ohne Bestätigung wird dein Zugang nach zwei Tagen gesperrt.'
          )}
        </div>
      </div>
      <motion.button
        whileTap={resendBlocked ? undefined : tapScaleTight}
        onClick={resend}
        disabled={resendBlocked}
        style={{
          flex: '0 0 auto',
          alignSelf: 'center',
          marginLeft: 'auto',
          padding: '11px 16px',
          borderRadius: 'var(--radius-full)',
          border: resendBlocked ? '1px solid var(--glass-border-light)' : 'none',
          background: resendBlocked ? 'var(--glass-light)' : currentTheme.primary,
          color: resendBlocked
            ? currentTheme.text.muted
            : getOptimalTextColor(currentTheme.primary),
          fontSize: 13.5,
          fontWeight: 700,
          cursor: resendBlocked ? 'default' : 'pointer',
        }}
      >
        {resendBlocked ? t('Link gesendet') : t('Link erneut senden')}
      </motion.button>
    </motion.div>
  );
};
