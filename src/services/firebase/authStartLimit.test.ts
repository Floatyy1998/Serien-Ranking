// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_START_LIMIT_MS, authStartWasCutShort, limitAuthStart } from './authStartLimit';

const TOKEN = 'https://securetoken.googleapis.com/v1/token?key=k';
const LOOKUP = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=k';

const ok = (): Response => ({ ok: true, clone: () => ok() }) as Response;
const after = (ms: number, response = ok()) =>
  new Promise<Response>((resolve) => setTimeout(() => resolve(response), ms));

describe('limitAuthStart', () => {
  const network = vi.fn<typeof fetch>();
  const originalFetch = window.fetch;

  beforeEach(() => {
    vi.useFakeTimers();
    network.mockReset();
    window.fetch = network;
    localStorage.setItem('cachedUser', '{"uid":"u1"}');
  });
  afterEach(() => {
    vi.useRealTimers();
    window.fetch = originalFetch;
    localStorage.clear();
    sessionStorage.clear();
  });

  it('meldet Firebase nach der Frist einen Netzfehler und lässt spätere Anfragen in Ruhe', async () => {
    network.mockImplementation(() => after(6000));
    limitAuthStart();
    const lookup = expect(window.fetch(LOOKUP)).rejects.toBeInstanceOf(TypeError);
    await vi.advanceTimersByTimeAsync(AUTH_START_LIMIT_MS);
    await lookup;
    expect(authStartWasCutShort()).toBe(true);

    await vi.advanceTimersByTimeAsync(6000);
    expect(window.fetch).toBe(network);
    const later = window.fetch(LOOKUP);
    await vi.advanceTimersByTimeAsync(6000);
    await expect(later).resolves.toMatchObject({ ok: true });
  });

  it('gibt Wiederholungen die Antwort der noch laufenden Anfrage, statt neu zu fragen', async () => {
    network.mockImplementation(() => after(6000));
    limitAuthStart();
    const init = { method: 'POST', body: 'refresh_token=a' };
    const first = expect(window.fetch(TOKEN, init)).rejects.toBeInstanceOf(TypeError);
    await vi.advanceTimersByTimeAsync(AUTH_START_LIMIT_MS);
    await first;
    const retries = Promise.all([window.fetch(TOKEN, init), window.fetch(TOKEN, init)]);
    await vi.advanceTimersByTimeAsync(6000 - AUTH_START_LIMIT_MS);
    await expect(retries).resolves.toHaveLength(2);
    expect(network).toHaveBeenCalledTimes(1);

    void window.fetch(TOKEN, { ...init, body: 'refresh_token=b' });
    expect(network).toHaveBeenCalledTimes(2);
  });

  it('teilt die Frist zwischen Token und Konto', async () => {
    network.mockImplementation(() => after(1000));
    limitAuthStart();
    const token = window.fetch(TOKEN);
    await vi.advanceTimersByTimeAsync(1000);
    await token;
    const lookup = expect(window.fetch(LOOKUP)).rejects.toBeInstanceOf(TypeError);
    await vi.advanceTimersByTimeAsync(AUTH_START_LIMIT_MS - 1000);
    await lookup;
  });

  it('greift bei schneller Antwort nicht ein und baut sich ab', async () => {
    network.mockImplementation(() => after(200));
    limitAuthStart();
    const lookup = window.fetch(LOOKUP);
    await vi.advanceTimersByTimeAsync(200);
    await expect(lookup).resolves.toMatchObject({ ok: true });
    expect(authStartWasCutShort()).toBe(false);
    expect(window.fetch).toBe(network);
  });

  it('reicht eine Ablehnung durch, damit Firebase abmeldet', async () => {
    network.mockResolvedValue({ ok: false, status: 400 } as Response);
    limitAuthStart();
    await expect(window.fetch(TOKEN)).resolves.toMatchObject({ status: 400 });
    expect(window.fetch).toBe(network);
  });

  it('lässt fremde Anfragen unbegrenzt laufen', async () => {
    network.mockImplementation(() => after(9000));
    limitAuthStart();
    const other = window.fetch('https://api.tv-rank.de/catalog/version.json');
    await vi.advanceTimersByTimeAsync(9000);
    await expect(other).resolves.toMatchObject({ ok: true });
  });

  it('bleibt ohne gespeicherte Sitzung und nach einer Weiterleitungs-Anmeldung aus', () => {
    sessionStorage.setItem('firebase:pendingRedirect:k:[DEFAULT]', '"true"');
    limitAuthStart();
    expect(window.fetch).toBe(network);
    sessionStorage.clear();
    localStorage.clear();
    limitAuthStart();
    expect(window.fetch).toBe(network);
  });
});
