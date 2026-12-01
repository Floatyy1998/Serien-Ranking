// @vitest-environment jsdom
import { act, render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface FakeUser {
  email: string;
  emailVerified: boolean;
  metadata?: { creationTime?: string };
  providerData: { providerId: string }[];
  reload: () => Promise<void>;
  sendEmailVerification: () => Promise<void>;
}

const authState = vi.hoisted(() => ({
  user: null as FakeUser | null,
  authStateResolved: true,
}));

const navigate = vi.hoisted(() => vi.fn<(path: string) => void>());
const signOut = vi.hoisted(() => vi.fn<() => Promise<void>>(async () => {}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: authState.user, authStateResolved: authState.authStateResolved }),
}));

vi.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    currentTheme: {
      primary: '#00d123',
      accent: '#00ff88',
      status: { error: '#ef4444' },
      background: { surface: '#111111', default: '#000000' },
      text: { primary: '#ffffff', secondary: '#cccccc', muted: '#999999' },
    },
  }),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
}));

vi.mock('firebase/compat/app', () => ({
  default: { auth: () => ({ signOut }) },
}));
vi.mock('firebase/compat/auth', () => ({}));

// Verifizierungs-Mail läuft über den Backend-Weg (mit Firebase-Fallback).
const requestVerificationMail = vi.hoisted(() =>
  vi.fn<(user: unknown) => Promise<void>>(async () => {})
);
vi.mock('../../services/account/authMails', () => ({
  requestVerificationMail,
  isMailLimitError: (error: unknown) => (error as Error | null)?.name === 'MailLimitError',
}));

import { useEmailVerification } from '../../contexts/EmailVerificationContext';
import { EmailVerificationBanner } from './EmailVerificationBanner';

function Probe() {
  const { pending, email, resendBlocked, resend } = useEmailVerification();
  if (!pending) return <div>keine Erinnerung</div>;
  return (
    <button type="button" disabled={resendBlocked} onClick={resend}>
      Erinnerung {email}
    </button>
  );
}

const renderBanner = () =>
  render(
    <EmailVerificationBanner>
      <div>protected area</div>
      <Probe />
    </EmailVerificationBanner>
  );

function makeUser(emailVerified: boolean): FakeUser {
  return {
    email: 'neu@example.org',
    emailVerified,
    providerData: [{ providerId: 'password' }],
    reload: vi.fn<() => Promise<void>>(async () => {}),
    sendEmailVerification: vi.fn<() => Promise<void>>(async () => {}),
  };
}

beforeEach(() => {
  authState.user = null;
  authState.authStateResolved = true;
  navigate.mockReset();
  signOut.mockClear();
  requestVerificationMail.mockClear();
});

afterEach(() => {
  cleanup();
});

describe('EmailVerificationBanner', () => {
  it('renders children when the user is verified', async () => {
    authState.user = makeUser(true);
    renderBanner();

    expect(await screen.findByText('protected area')).toBeInTheDocument();
    expect(screen.getByText('keine Erinnerung')).toBeInTheDocument();
  });

  it('legt in der Schonfrist nichts über die App und meldet die Erinnerung an die Startseite', () => {
    authState.user = makeUser(false);
    const { container } = renderBanner();

    expect(screen.getByText('Erinnerung neu@example.org')).toBeInTheDocument();
    expect(screen.queryByText('Email-Verifizierung erforderlich')).toBeNull();
    expect(screen.getByText('protected area')).toBeInTheDocument();
    expect(container.querySelector('[style*="position: fixed"]')).toBeNull();
  });

  it('blocks with the hard gate once the 3-day grace period expired', () => {
    const user = makeUser(false);
    user.metadata = { creationTime: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() };
    authState.user = user;
    renderBanner();

    expect(screen.getByText('Email-Verifizierung erforderlich')).toBeInTheDocument();
    expect(screen.getByText('keine Erinnerung')).toBeInTheDocument();
  });

  it('sperrt Apple-Konten mit nachgerüstetem Passwort nicht aus', () => {
    const user = makeUser(false);
    user.metadata = { creationTime: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() };
    user.providerData = [{ providerId: 'apple.com' }, { providerId: 'password' }];
    authState.user = user;
    renderBanner();

    expect(screen.queryByText('Email-Verifizierung erforderlich')).toBeNull();
    expect(screen.getByText('keine Erinnerung')).toBeInTheDocument();
    expect(screen.getByText('protected area')).toBeInTheDocument();
  });

  it('verschluckt Fehler des 5s-Polls (identitytoolkit 503)', async () => {
    vi.useFakeTimers();
    const user = makeUser(false);
    const rejected = vi.fn<() => Promise<void>>(async () => {
      throw new Error('auth/the-service-is-currently-unavailable');
    });
    user.reload = rejected;
    authState.user = user;
    renderBanner();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(rejected).toHaveBeenCalled();
    expect(screen.getByText('protected area')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('resends the verification link on click', () => {
    const user = makeUser(false);
    authState.user = user;
    renderBanner();

    fireEvent.click(screen.getByText(/^Erinnerung/));

    expect(requestVerificationMail).toHaveBeenCalledTimes(1);
    expect(requestVerificationMail).toHaveBeenCalledWith(user);
  });

  it('schickt bei mehrfachem Tippen nur einen Link und gibt den Knopf nach einer Minute wieder frei', async () => {
    vi.useFakeTimers();
    authState.user = makeUser(false);
    renderBanner();
    const button = screen.getByText(/^Erinnerung/);

    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    expect(requestVerificationMail).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(requestVerificationMail).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('sperrt den Knopf direkt nach der Registrierung, solange die erste Mail unterwegs ist', () => {
    const user = makeUser(false);
    user.metadata = { creationTime: new Date(Date.now() - 5_000).toISOString() };
    authState.user = user;
    renderBanner();

    expect(screen.getByText(/^Erinnerung/)).toBeDisabled();
    expect(requestVerificationMail).not.toHaveBeenCalled();
  });

  it('sperrt den Knopf im Sperr-Dialog nach dem Senden ebenfalls', () => {
    const user = makeUser(false);
    user.metadata = { creationTime: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() };
    authState.user = user;
    renderBanner();

    const button = screen.getByText('Link erneut senden');
    fireEvent.click(button);
    fireEvent.click(button);
    expect(requestVerificationMail).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
  });
});
