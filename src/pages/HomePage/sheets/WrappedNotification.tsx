/**
 * WrappedNotification - Banner für Wrapped Jahresrückblick
 * Config wird aus Firebase gelesen (config/wrapped)
 */

import { memo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowForwardRounded } from '@mui/icons-material';
import { useWrappedConfig } from '../../../hooks/wrapped/useWrappedConfig';
import { hapticTap } from '../../../lib/interaction/haptics';
import { liveWrappedLastDay } from '../../../lib/wrapped/wrappedPeriod';
import { dateLocale, t } from '../../../services/i18n';
import './WrappedNotification.css';

/** Wie lange Wrapped noch läuft, oder null, wenn es außerhalb der Woche freigeschaltet ist. */
const deadlineText = (now: Date): string | null => {
  const lastDay = liveWrappedLastDay(now);
  if (!lastDay) return null;
  if (lastDay.getDate() === now.getDate()) return t('Nur noch heute');
  return t('Nur bis {date}', {
    date: lastDay.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' }),
  });
};

// Memo: parent re-renders constantly on unrelated state, but the banner
// only depends on useWrappedConfig via context — skip when it returned the
// same identity.
const WrappedNotificationImpl: React.FC = () => {
  const { enabled, year, loading } = useWrappedConfig();

  if (loading || !enabled) return null;

  return <WrappedBanner year={year} />;
};

/**
 * Der Banner selbst, ohne die Frage, ob Wrapped schon läuft. Dunkler Grund wie
 * die Wrapped-Folien: die Designfarben sind nur Leuchten und Rand, damit die
 * Schrift bei jedem Farbschema lesbar bleibt.
 */
export const WrappedBanner: React.FC<{ year: number }> = ({ year }) => {
  const navigate = useNavigate();
  const [now] = useState(() => new Date());
  const deadline = deadlineText(now);
  const label = t('Dein {year} Wrapped ist da – Entdecke deinen Jahresrückblick', { year });

  return (
    <button
      type="button"
      className="wrapped-banner"
      onClick={() => {
        hapticTap();
        navigate('/wrapped');
      }}
      aria-label={deadline ? `${label}. ${deadline}` : label}
    >
      <span className="wrapped-banner__glow wrapped-banner__glow--a" aria-hidden />
      <span className="wrapped-banner__glow wrapped-banner__glow--b" aria-hidden />
      <span className="wrapped-banner__shine" aria-hidden />

      <span className="wrapped-banner__year">{year}</span>
      <span className="wrapped-banner__text">
        <span className="wrapped-banner__title">{t('Dein Wrapped ist da')}</span>
        <span className="wrapped-banner__sub">
          {deadline ?? t('Entdecke deinen Jahresrückblick')}
        </span>
      </span>
      <span className="wrapped-banner__go" aria-hidden>
        <ArrowForwardRounded />
      </span>
    </button>
  );
};

export const WrappedNotification = memo(WrappedNotificationImpl);
WrappedNotification.displayName = 'WrappedNotification';

export default WrappedNotification;
