// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { captureErrorMock, rejection } = vi.hoisted(() => ({
  captureErrorMock: vi.fn(),
  rejection: { code: null as string | null },
}));
vi.mock('./errorReporter', () => ({ captureError: captureErrorMock }));
vi.mock('./breadcrumbs', () => ({ getAuthTokenRejection: () => rejection.code }));

import {
  beginAuthDiagnostics,
  markManualSignOut,
  probeFirebaseIdb,
  trackAuthEvent,
} from './authDiagnostics';
import { recordRequest, resetDiagnosticLog } from './diagnosticLog';

function stubFirebaseIdb(keys: string[] | 'ohne-store' | 'fehlt') {
  vi.stubGlobal('indexedDB', {
    open: () => {
      const request: Record<string, unknown> = { transaction: { abort: vi.fn() } };
      queueMicrotask(() => {
        if (keys === 'fehlt') {
          (request.onupgradeneeded as () => void)();
          return;
        }
        request.result = {
          close: vi.fn(),
          objectStoreNames: { contains: () => keys !== 'ohne-store' },
          transaction: () => ({
            objectStore: () => ({
              getAllKeys: () => {
                const all: Record<string, unknown> = { result: keys };
                queueMicrotask(() => (all.onsuccess as () => void)());
                return all;
              },
            }),
          }),
        };
        (request.onsuccess as () => void)();
      });
      return request;
    },
  });
}

const user = (creationTime: string) =>
  ({ uid: 'u1', metadata: { creationTime } }) as unknown as Parameters<typeof trackAuthEvent>[0];

const OLD = 'Wed, 16 Sep 2026 15:54:07 GMT';

describe('authDiagnostics', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-20T17:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    captureErrorMock.mockClear();
    resetDiagnosticLog();
    rejection.code = null;
    sessionStorage.clear();
    localStorage.clear();
  });

  it('meldet keinen Neu-Login nach bewusstem Abmelden', async () => {
    beginAuthDiagnostics(true);
    trackAuthEvent(user(OLD));
    markManualSignOut();
    trackAuthEvent(null);
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.advanceTimersByTimeAsync(10);
    expect(captureErrorMock).not.toHaveBeenCalled();
    expect(localStorage.getItem('authLastExit')).toBeNull();
  });

  it('nennt den Sitzungsverlust aus einem früheren Start', async () => {
    beginAuthDiagnostics(true);
    trackAuthEvent(null);
    vi.advanceTimersByTime(3 * 3_600_000);
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.waitFor(() =>
      expect(captureErrorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthRelogin',
          message: expect.stringContaining('zuvor: beim Start vor 3 h'),
        })
      )
    );
  });

  it('merkt sich ein Abmelden mitten in der Sitzung', () => {
    beginAuthDiagnostics(true);
    trackAuthEvent(user(OLD));
    trackAuthEvent(null);
    expect(JSON.parse(localStorage.getItem('authLastExit') || '{}').how).toBe('in Sitzung');
  });

  it('meldet den Neu-Login eines Bestandskontos nach abgemeldetem Start', async () => {
    beginAuthDiagnostics(true);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.waitFor(() =>
      expect(captureErrorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthRelogin',
          message: expect.stringContaining('cachedUser: ja'),
        })
      )
    );
  });

  it('meldet den Login eines Bestandskontos auf einem neuen Gerät nicht', async () => {
    localStorage.clear();
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.advanceTimersByTimeAsync(10);
    expect(captureErrorMock).not.toHaveBeenCalled();
  });

  it('meldet den Login nach abgemeldetem Startseiten-Besuch in neuem Browser nicht', async () => {
    localStorage.setItem('bk:shelf:#', '[]');
    localStorage.setItem('bk:shelf:h2:de:fantasy:popular:::8', '[]');
    localStorage.setItem('firebase:host:serien-ranking.firebaseio.com', '"s-1"');
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.advanceTimersByTimeAsync(10);
    expect(captureErrorMock).not.toHaveBeenCalled();
  });

  it('meldet den Neu-Login, wenn App-Spuren einer früheren Nutzung da sind', async () => {
    localStorage.setItem('bk:shelf:#', '[]');
    localStorage.setItem('customTheme', '{}');
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.waitFor(() =>
      expect(captureErrorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthRelogin',
          message: expect.stringContaining(
            'Einträge beim Start: 2 (Nutzungsspuren: 1 [customTheme])'
          ),
        })
      )
    );
  });

  it('meldet den Login nicht, wenn nur Spuren abgemeldeter Besuche da sind', async () => {
    localStorage.setItem('analytics-consent', 'false');
    localStorage.setItem('startupLogDay', '2026-10-20:1');
    localStorage.setItem('pendingInviteCode', 'ABC123');
    localStorage.setItem('bk:search:e4:de:h:dune', '{}');
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.advanceTimersByTimeAsync(10);
    expect(captureErrorMock).not.toHaveBeenCalled();
  });

  it('nennt von den Nutzungsspuren nur den Namensraum', async () => {
    localStorage.setItem('appFocus:u1', 'read');
    localStorage.setItem('recap-permanent-dismiss-1399', 'true');
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user(OLD));
    await vi.waitFor(() =>
      expect(captureErrorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthRelogin',
          message: expect.stringContaining(
            'Nutzungsspuren: 2 [appFocus, recap-permanent-dismiss])'
          ),
        })
      )
    );
  });

  it('meldet den ersten Login eines neuen Kontos nicht', async () => {
    beginAuthDiagnostics(false);
    trackAuthEvent(null);
    trackAuthEvent(user('Tue, 20 Oct 2026 16:00:00 GMT'));
    await Promise.resolve();
    expect(captureErrorMock).not.toHaveBeenCalled();
  });

  it('meldet einen langsamen Start mit Sitzung', () => {
    beginAuthDiagnostics(true);
    vi.advanceTimersByTime(7000);
    trackAuthEvent(user(OLD));
    expect(captureErrorMock).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'AuthSlowStart' })
    );
  });

  it('nennt beim langsamen Start die Dauer der Google-Anfragen', () => {
    beginAuthDiagnostics(true);
    recordRequest({
      t: 100,
      method: 'POST',
      url: 'https://securetoken.googleapis.com/v1/token?key=abc',
      status: 200,
      ms: 3100,
      via: 'fetch',
    });
    recordRequest({
      t: 3300,
      method: 'POST',
      url: 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=abc',
      ms: 2900,
      failed: 'TypeError',
      via: 'fetch',
    });
    vi.advanceTimersByTime(7000);
    trackAuthEvent(user(OLD));
    expect(captureErrorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        message:
          'Anmeldung erst nach 7000 ms bereit (Google-Anfragen: Token 3100 ms, Konto 2900 ms gescheitert)',
      })
    );
  });

  it('meldet einen langsamen Start ohne Google-Anfrage als solchen', () => {
    beginAuthDiagnostics(true);
    vi.advanceTimersByTime(7000);
    trackAuthEvent(user(OLD));
    expect(captureErrorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Anmeldung erst nach 7000 ms bereit (Google-Anfragen: keine)',
      })
    );
  });

  it('meldet keinen langsamen Start, wenn die App zwischendurch im Hintergrund war', () => {
    beginAuthDiagnostics(true);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(7000);
    trackAuthEvent(user(OLD));
    expect(captureErrorMock).not.toHaveBeenCalled();
  });

  it('bleibt bei schnellem Start mit Sitzung still', () => {
    beginAuthDiagnostics(true);
    vi.advanceTimersByTime(800);
    trackAuthEvent(user(OLD));
    expect(captureErrorMock).not.toHaveBeenCalled();
  });

  it('erkennt einen noch gespeicherten Firebase-Login', async () => {
    stubFirebaseIdb(['firebase:authUser:key:[DEFAULT]']);
    await expect(probeFirebaseIdb()).resolves.toBe('user');
    stubFirebaseIdb(['__sak']);
    await expect(probeFirebaseIdb()).resolves.toBe('leer');
    stubFirebaseIdb('ohne-store');
    await expect(probeFirebaseIdb()).resolves.toBe('leer');
    stubFirebaseIdb('fehlt');
    await expect(probeFirebaseIdb()).resolves.toBe('fehlt');
  });

  it('meldet einen Fehler, wenn IndexedDB fehlt', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(probeFirebaseIdb()).resolves.toBe('fehler');
  });

  it('lädt einmal neu, wenn Firebase einen gespeicherten Login nicht lesen konnte', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    stubFirebaseIdb(['firebase:authUser:key:[DEFAULT]']);
    beginAuthDiagnostics(true);
    vi.advanceTimersByTime(1200);
    trackAuthEvent(null);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));

    beginAuthDiagnostics(true);
    trackAuthEvent(null);
    await vi.advanceTimersByTimeAsync(10);
    expect(reload).toHaveBeenCalledTimes(1);

    beginAuthDiagnostics(true);
    trackAuthEvent(user(OLD));
    expect(captureErrorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'AuthIdbRecovered',
        message: expect.stringContaining(
          '(Start davor: cachedUser: ja, Firebase-localStorage: nein, abgemeldet nach 1200 ms'
        ),
      })
    );
    expect(sessionStorage.getItem('authIdbRetry')).toBeNull();
  });

  it('lädt nicht neu, wenn der Login wirklich weg ist', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    stubFirebaseIdb([]);
    beginAuthDiagnostics(true);
    trackAuthEvent(null);
    await vi.advanceTimersByTimeAsync(10);
    expect(reload).not.toHaveBeenCalled();
  });

  it('lädt nicht neu und nennt den Grund, wenn Google das Token abgelehnt hat', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    stubFirebaseIdb(['firebase:authUser:key:[DEFAULT]']);
    rejection.code = 'TOKEN_EXPIRED';
    beginAuthDiagnostics(true);
    trackAuthEvent(null);
    await vi.advanceTimersByTimeAsync(10);
    expect(reload).not.toHaveBeenCalled();
    trackAuthEvent(user(OLD));
    await vi.waitFor(() =>
      expect(captureErrorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'AuthRelogin',
          message: expect.stringMatching(
            /Token-Erneuerung: abgelehnt \(TOKEN_EXPIRED\).*zuvor: beim Start \(TOKEN_EXPIRED\) vor 0 h/
          ),
        })
      )
    );
  });
});
