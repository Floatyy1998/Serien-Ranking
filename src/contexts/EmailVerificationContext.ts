import { createContext, useContext } from 'react';

export interface EmailVerificationState {
  /** Adresse noch unbestätigt und die Schonfrist läuft — die Startseite erinnert daran. */
  pending: boolean;
  email: string | null;
  resendBlocked: boolean;
  resend: () => void;
}

const idle: EmailVerificationState = {
  pending: false,
  email: null,
  resendBlocked: false,
  resend: () => {},
};

export const EmailVerificationContext = createContext<EmailVerificationState>(idle);

export const useEmailVerification = (): EmailVerificationState =>
  useContext(EmailVerificationContext);
