/**
 * Firebase bestätigt eine gespeicherte Sitzung beim Start erst bei Google und meldet den Login so lange nicht.
 * Dauert das zu lange, bekommt Firebase hier einen Netzfehler: es behält dann den gespeicherten Nutzer, und die
 * Prüfung holt `user.reload()` (EmailVerificationBanner) im Hintergrund nach. Jeder andere Fehler meldet ab.
 */
export const AUTH_START_LIMIT_MS = 1500;

const TOKEN_URL = 'securetoken.googleapis.com/v1/token';
const LOOKUP_URL = 'identitytoolkit.googleapis.com/v1/accounts:lookup';

let cutShort = false;

/** Läuft die Sitzung auf dem gespeicherten Stand, weil Google beim Start zu langsam war? */
export const authStartWasCutShort = (): boolean => cutShort;

function shouldLimit(): boolean {
  try {
    if (!localStorage.getItem('cachedUser')) return false;
    // Rückkehr von einer Weiterleitungs-Anmeldung: dieselbe Abfrage baut dort den neuen Login erst auf.
    return !Object.keys(sessionStorage).some((key) => key.startsWith('firebase:pendingRedirect:'));
  } catch {
    return false;
  }
}

const urlOf = (input: RequestInfo | URL): string =>
  typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

/** Vor der Auth-Initialisierung aufrufen. Gilt nur für die Startprüfung und baut sich danach selbst ab. */
export function limitAuthStart(): void {
  cutShort = false;
  if (typeof window.fetch !== 'function' || !shouldLimit()) return;
  const previousFetch = window.fetch;
  let active = true;
  let deadline: number | null = null;

  /** Die abgeschnittene Anfrage läuft weiter; wer dasselbe noch einmal fragt, bekommt ihre Antwort. */
  let pending: { key: string; request: Promise<Response> } | null = null;

  const uninstall = () => {
    if (window.fetch === limitedFetch) window.fetch = previousFetch;
  };
  const finish = () => {
    active = false;
    if (!pending) uninstall();
  };

  const limitedFetch: typeof window.fetch = async (input, init) => {
    const url = urlOf(input);
    const isLookup = url.includes(LOOKUP_URL);
    const key = `${url} ${String(init?.body ?? '')}`;
    if (pending?.key === key) return (await pending.request).clone();
    const request = previousFetch.call(window, input, init);
    if (!active || (!isLookup && !url.includes(TOKEN_URL))) return request;

    // Token und Konto teilen sich die Frist.
    const cutoff = (deadline ??= Date.now() + AUTH_START_LIMIT_MS);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => {
          cutShort = true;
          pending = { key, request };
          const settle = () => {
            pending = null;
            uninstall();
          };
          request.then(settle, settle);
          finish();
          reject(new TypeError('Startprüfung der Anmeldung dauert zu lange'));
        },
        Math.max(0, cutoff - Date.now())
      );
    });
    try {
      const response = await Promise.race([request, timeout]);
      if (isLookup || !response.ok) finish();
      return response;
    } catch (error) {
      finish();
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
  window.fetch = limitedFetch;
}
