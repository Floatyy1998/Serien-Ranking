import { beforeEach, describe, expect, it, vi } from 'vitest';

const backendFetch = vi.hoisted(() => vi.fn());

vi.mock('../api/backendApi', () => ({ backendFetch }));
vi.mock('../i18n', () => ({ appLocale: 'de' }));

import { isMailLimitError, requestVerificationMail } from './authMails';

const makeUser = () => ({ sendEmailVerification: vi.fn(async () => {}) });
type User = Parameters<typeof requestVerificationMail>[0];

describe('requestVerificationMail', () => {
  beforeEach(() => {
    backendFetch.mockReset();
  });

  it('verschickt über das Backend und meldet ein 429 nicht als Fehler', async () => {
    backendFetch.mockResolvedValue(new Response('{}', { status: 200 }));
    const user = makeUser();

    await requestVerificationMail(user as unknown as User);

    expect(backendFetch.mock.calls[0][0]).toBe('/auth/verify-mail');
    expect(backendFetch.mock.calls[0][2]).toEqual({ quietStatuses: [429] });
    expect(user.sendEmailVerification).not.toHaveBeenCalled();
  });

  it('schickt nach dem Limit des Servers keinen Ersatz über Firebase', async () => {
    backendFetch.mockResolvedValue(new Response('{}', { status: 429 }));
    const user = makeUser();

    const error = await requestVerificationMail(user as unknown as User).catch((e) => e);

    expect(isMailLimitError(error)).toBe(true);
    expect(user.sendEmailVerification).not.toHaveBeenCalled();
  });

  it('fällt bei Versandfehler oder Verbindungsabbruch auf Firebase zurück', async () => {
    const user = makeUser();
    backendFetch.mockResolvedValueOnce(new Response('{}', { status: 503 }));
    await requestVerificationMail(user as unknown as User);
    backendFetch.mockRejectedValueOnce(new Error('Load failed'));
    await requestVerificationMail(user as unknown as User);

    expect(user.sendEmailVerification).toHaveBeenCalledTimes(2);
  });

  it('erkennt auch die Firebase-Bremse als Limit', () => {
    expect(isMailLimitError({ code: 'auth/too-many-requests' })).toBe(true);
    expect(isMailLimitError(new Error('anderes'))).toBe(false);
  });
});
