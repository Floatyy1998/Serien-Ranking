/**
 * Auth-Mails (Passwort-Reset, Verifizierung) über die eigene Domain: das
 * Backend generiert den Firebase-Aktionslink per Admin-SDK und verschickt
 * ihn via Resend (mail@tv-rank.de, Text in der App-Sprache). Schlägt der
 * Backend-Weg fehl, fällt alles auf den Firebase-Standardversand zurück —
 * der User bekommt seine Mail in jedem Fall.
 */

import type firebase from 'firebase/compat/app';
import { backendFetch } from '../api/backendApi';
import { appLocale } from '../i18n';

export async function requestPasswordResetMail(email: string): Promise<void> {
  try {
    const res = await backendFetch('/auth/reset-mail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, lang: appLocale }),
    });
    if (res.ok) return;
    throw new Error(`reset-mail ${res.status}`);
  } catch {
    const { default: fb } = await import('firebase/compat/app');
    await fb.auth().sendPasswordResetEmail(email);
  }
}

/** Der Server hat in den letzten Minuten schon mehrere Links verschickt — dann geht auch kein Ersatzversand raus. */
export class MailLimitError extends Error {
  constructor() {
    super('mail limit');
    this.name = 'MailLimitError';
  }
}

export const isMailLimitError = (error: unknown): boolean =>
  error instanceof MailLimitError ||
  (error as { code?: string } | null)?.code === 'auth/too-many-requests';

export async function requestVerificationMail(user: firebase.User): Promise<void> {
  const res = await backendFetch(
    '/auth/verify-mail',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: appLocale }),
    },
    { quietStatuses: [429] }
  ).catch(() => null);
  if (res?.ok) return;
  if (res?.status === 429) throw new MailLimitError();
  await user.sendEmailVerification();
}
