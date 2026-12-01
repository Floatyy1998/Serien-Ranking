// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  EmailVerificationContext,
  type EmailVerificationState,
} from '../../../contexts/EmailVerificationContext';

vi.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    currentTheme: {
      primary: '#00d123',
      text: { primary: '#ffffff', secondary: '#cccccc', muted: '#999999' },
    },
  }),
}));

import { EmailVerifyCard } from './EmailVerifyCard';

const renderCard = (state: Partial<EmailVerificationState>) =>
  render(
    <EmailVerificationContext.Provider
      value={{
        pending: true,
        email: 'neu@example.org',
        resendBlocked: false,
        resend: () => {},
        ...state,
      }}
    >
      <EmailVerifyCard />
    </EmailVerificationContext.Provider>
  );

afterEach(() => {
  cleanup();
});

describe('EmailVerifyCard', () => {
  it('zeigt nichts, wenn keine Bestätigung aussteht', () => {
    const { container } = renderCard({ pending: false });
    expect(container).toBeEmptyDOMElement();
  });

  it('nennt die Adresse und schickt den Link auf Knopfdruck erneut', () => {
    const resend = vi.fn();
    renderCard({ resend });

    expect(screen.getByText('Bestätige deine E-Mail-Adresse')).toBeInTheDocument();
    expect(screen.getByText('neu@example.org')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Link erneut senden'));
    expect(resend).toHaveBeenCalledTimes(1);
  });

  it('sperrt den Knopf, solange gerade ein Link unterwegs ist', () => {
    const resend = vi.fn();
    renderCard({ resend, resendBlocked: true });

    const button = screen.getByText('Link gesendet');
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(resend).not.toHaveBeenCalled();
  });
});
