import { Email } from '@mui/icons-material';
import { Button, Tooltip } from '@mui/material';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { EmailVerificationContext } from '../../contexts/EmailVerificationContext';
import { isMailLimitError, requestVerificationMail } from '../../services/account/authMails';
import { markManualSignOut } from '../../services/errorReporting/authDiagnostics';
import { useTheme } from '../../contexts/ThemeContext';
import { t } from '../../services/i18n';
import { showToast } from '../../lib/interaction/toast';

interface EmailVerificationBannerProps {
  children: React.ReactNode;
}

const RESEND_COOLDOWN_MS = 60_000;
const GRACE_MS = 2 * 24 * 60 * 60 * 1000;

/** Zwei Tage Schonfrist mit Erinnerung auf der Startseite (EmailVerifyCard), danach sperrt der Dialog — der Wechsel greift erst beim nächsten App-Start. */
export const EmailVerificationBanner = ({ children }: EmailVerificationBannerProps) => {
  const auth = useAuth();
  const { currentTheme } = useTheme();
  const user = auth?.user;
  const [isVerified, setIsVerified] = useState<boolean | null>(user?.emailVerified ?? null);
  const [mountNow] = useState(() => Date.now());
  // Direkt nach der Registrierung ist die erste Mail noch unterwegs.
  const [resendFreeAt, setResendFreeAt] = useState(() => {
    const createdAt = Date.parse(user?.metadata?.creationTime || '') || 0;
    const rest = createdAt + RESEND_COOLDOWN_MS - mountNow;
    return mountNow + Math.min(Math.max(rest, 0), RESEND_COOLDOWN_MS);
  });
  const [resendBlocked, setResendBlocked] = useState(() => resendFreeAt > mountNow);
  const navigate = useNavigate();

  useEffect(() => {
    if (!resendBlocked) return;
    const timer = setTimeout(() => setResendBlocked(false), Math.max(0, resendFreeAt - Date.now()));
    return () => clearTimeout(timer);
  }, [resendBlocked, resendFreeAt]);

  useEffect(() => {
    if (user) {
      // Aktuellen Status immer vom Server holen wenn online
      if (navigator.onLine) {
        user
          .reload()
          .then(() => {
            setIsVerified(user.emailVerified);
          })
          .catch(() => {
            // Offline/Fehler: cached Daten verwenden
            setIsVerified(user.emailVerified);
          });
      } else {
        setIsVerified(user.emailVerified);
      }
    } else if (auth?.authStateResolved) {
      // Nur navigieren wenn Auth wirklich resolved ist und kein User da ist
      navigate('/login');
    }
    // Wenn auth noch nicht resolved ist, warte einfach
  }, [user, auth?.authStateResolved, navigate]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    if (!isVerified && user) {
      intervalId = setInterval(() => {
        if (document.hidden || !navigator.onLine) return;
        // reload() kann mit 503/Netzfehler abbrechen — dann beim nächsten Takt erneut
        user
          .reload()
          .then(() => {
            if (user.emailVerified) {
              setIsVerified(true);
              clearInterval(intervalId);
            }
          })
          .catch(() => {});
      }, 5000);
    }
    return () => clearInterval(intervalId);
  }, [isVerified, user]);

  const resend = useCallback(() => {
    if (!user || resendBlocked) return;
    setResendFreeAt(Date.now() + RESEND_COOLDOWN_MS);
    setResendBlocked(true);
    requestVerificationMail(user)
      .then(() => {
        showToast(t('Verifizierungslink wurde erneut gesendet.'), 4000);
      })
      .catch((error) => {
        if (isMailLimitError(error)) {
          showToast(
            t(
              'Es sind schon mehrere Links unterwegs. Schau bitte auch im Spam-Ordner nach und versuche es in ein paar Minuten erneut.'
            ),
            6000,
            'info'
          );
          return;
        }
        showToast(error.message, 4000, 'error');
      });
  }, [user, resendBlocked]);

  const handleLogout = () => {
    markManualSignOut();
    firebase
      .auth()
      .signOut()
      .then(() => {
        navigate('/login');
      });
  };

  const createdAt = Date.parse(user?.metadata?.creationTime || '') || mountNow;
  const graceExpired = mountNow - createdAt > GRACE_MS;

  // Apple/Google haben die Adresse bestätigt; ein verknüpftes Passwort setzt emailVerified zurück.
  const providerVerified = !!user?.providerData.some(
    (p) => p?.providerId === 'apple.com' || p?.providerId === 'google.com'
  );
  const unverified = !!user && !isVerified && !providerVerified;
  const gated = unverified && graceExpired;
  const pending = unverified && !graceExpired;
  const email = user?.email ?? null;

  const state = useMemo(
    () => ({ pending, email, resendBlocked, resend }),
    [pending, email, resendBlocked, resend]
  );

  return (
    <EmailVerificationContext.Provider value={state}>
      {gated && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'var(--blur-sm)',
            WebkitBackdropFilter: 'var(--blur-sm)',
          }}
        >
          <div
            style={{
              backgroundColor: currentTheme.background.surface,
              padding: '40px',
              borderRadius: '16px',
              border: `2px solid var(--theme-primary)`,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12), 0 8px 24px rgba(0, 0, 0, 0.08)',
              textAlign: 'center',
              maxWidth: '400px',
              margin: '0 20px',
            }}
          >
            <Email style={{ fontSize: '48px', marginBottom: '20px' }} />
            <h2
              style={{
                color: 'var(--theme-primary)',
                marginBottom: '16px',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
              }}
            >
              {t('Email-Verifizierung erforderlich')}
            </h2>
            <p style={{ color: currentTheme.text.muted, marginBottom: '24px', lineHeight: '1.5' }}>
              {t(
                'Um alle Funktionen weiter nutzen zu können, musst du deine Email-Adresse verifizieren. Überprüfe dein Postfach und klicke auf den Verifizierungslink.'
              )}
            </p>
            <div
              style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}
            >
              <Tooltip title={t('Verifizierungslink erneut senden')} arrow>
                <span>
                  <Button
                    variant="contained"
                    onClick={resend}
                    disabled={resendBlocked}
                    sx={{
                      whiteSpace: 'nowrap',
                      backgroundColor: 'var(--theme-primary)',
                      color: currentTheme.background.default,
                      '&:hover': { backgroundColor: 'var(--theme-accent)' },
                    }}
                  >
                    {t('Link erneut senden')}
                  </Button>
                </span>
              </Tooltip>
              <Tooltip title={t('Vom Account abmelden')} arrow>
                <Button
                  variant="outlined"
                  onClick={handleLogout}
                  sx={{
                    borderColor: 'var(--theme-primary)',
                    color: 'var(--theme-primary)',
                    '&:hover': {
                      borderColor: 'var(--theme-accent)',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    },
                  }}
                >
                  {t('Abmelden')}
                </Button>
              </Tooltip>
            </div>
          </div>
        </div>
      )}
      {children}
    </EmailVerificationContext.Provider>
  );
};
