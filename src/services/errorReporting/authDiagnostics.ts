import type firebase from 'firebase/compat/app';
import { PAGE_REPLACING_EVENT } from '../../lib/errorReport/pageReplacing';
import { getAuthTokenRejection } from './breadcrumbs';
import { getNetworkLog } from './diagnosticLog';
import { captureError } from './errorReporter';

const SLOW_AUTH_MS = 5000;
const DAY_MS = 24 * 60 * 60 * 1000;

const FIREBASE_IDB = 'firebaseLocalStorageDb';
const FIREBASE_STORE = 'firebaseLocalStorage';
const RETRY_FLAG = 'authIdbRetry';
const LAST_EXIT_KEY = 'authLastExit';
const PROBE_TIMEOUT_MS = 3000;

type IdbProbe = 'user' | 'leer' | 'fehlt' | 'fehler';
type ExitKind = 'manuell' | 'beim Start' | 'in Sitzung';

interface LastExit {
  at: number;
  how: ExitKind;
  why?: string;
}

interface StartSnapshot {
  hadSession: boolean;
  storageKeys: number;
  usageKeys: number;
  usageNames: string[];
  firebaseLocal: boolean;
  lastExit: LastExit | null;
  startedAt: number;
  idb?: IdbProbe;
}

let snapshot: StartSnapshot | null = null;
let firstEventSeen = false;
let startedLoggedOut = false;
let hiddenDuringStart = false;
let signedIn = false;

function readLastExit(): LastExit | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(LAST_EXIT_KEY) || 'null') as LastExit | null;
    return typeof parsed?.at === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

function writeLastExit(how: ExitKind | null, why?: string): void {
  try {
    if (how) localStorage.setItem(LAST_EXIT_KEY, JSON.stringify({ at: Date.now(), how, why }));
    else localStorage.removeItem(LAST_EXIT_KEY);
  } catch {
    // localStorage gesperrt
  }
}

/** Vor einem bewussten Abmelden aufrufen — sonst sieht der nächste Neu-Login wie ein Sitzungsverlust aus. */
export function markManualSignOut(): void {
  writeLastExit('manuell');
}

function hasFirebaseLocalUser(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      if (localStorage.key(i)?.startsWith('firebase:authUser:')) return true;
    }
  } catch {
    // localStorage gesperrt
  }
  return false;
}

// Entstehen schon ohne Anmeldung (Startseite, Cookie-Banner, Gast-Seiten, Einladungslink) — beweisen also keine frühere Anmeldung.
const ANONYMOUS_KEY_PREFIXES = [
  'bk:',
  'firebase:host:',
  'firebase:previous_websocket',
  'analytics-consent',
  'startupLogDay',
  'pendingInviteCode',
  'guestOnboardingV2',
  'appInstallBannerDismissedAt',
  'errorReportThrottle',
  'errorReportQueue',
];
const MAX_USAGE_NAMES = 6;

/** Nur der Namensraum eines Schlüssels: was nach dem ersten Doppelpunkt folgt, kann Kennungen oder Suchtext enthalten. */
const keyNamespace = (key: string): string =>
  key
    .split(':')[0]
    .replace(/[-_]?\d+$/, '')
    .slice(0, 40);

function readUsageKeys(): { count: number; names: string[] } {
  let count = 0;
  const names = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? '';
      if (ANONYMOUS_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;
      count++;
      names.add(keyNamespace(key));
    }
  } catch {
    // localStorage gesperrt
  }
  return { count, names: [...names].sort().slice(0, MAX_USAGE_NAMES) };
}

function describeLastExit(exit: LastExit | null): string {
  if (!exit) return 'unbekannt';
  const hours = Math.round((Date.now() - exit.at) / 3_600_000);
  const why = exit.why ? ` (${exit.why})` : '';
  return `${exit.how}${why} vor ${hours < 48 ? `${hours} h` : `${Math.round(hours / 24)} d`}`;
}

/** Liegt Firebases Login noch in IndexedDB, obwohl Firebase „abgemeldet“ meldet? */
export function probeFirebaseIdb(): Promise<IdbProbe> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('fehler'), PROBE_TIMEOUT_MS);
    const done = (result: IdbProbe) => {
      clearTimeout(timer);
      resolve(result);
    };
    try {
      const request = indexedDB.open(FIREBASE_IDB);
      request.onupgradeneeded = () => {
        request.transaction?.abort();
        done('fehlt');
      };
      request.onerror = () => done('fehler');
      request.onsuccess = () => {
        const db = request.result;
        try {
          if (!db.objectStoreNames.contains(FIREBASE_STORE)) {
            db.close();
            done('leer');
            return;
          }
          const keys = db.transaction(FIREBASE_STORE, 'readonly').objectStore(FIREBASE_STORE);
          const all = keys.getAllKeys();
          all.onsuccess = () => {
            db.close();
            done(
              all.result.some((k) => String(k).startsWith('firebase:authUser:')) ? 'user' : 'leer'
            );
          };
          all.onerror = () => {
            db.close();
            done('fehler');
          };
        } catch {
          db.close();
          done('fehler');
        }
      };
    } catch {
      done('fehler');
    }
  });
}

function readRetryDetail(): string | null {
  try {
    return sessionStorage.getItem(RETRY_FLAG);
  } catch {
    return '';
  }
}

const readRetryFlag = (): boolean => readRetryDetail() !== null;

function writeRetryFlag(detail: string | null): void {
  try {
    if (detail !== null) sessionStorage.setItem(RETRY_FLAG, detail);
    else sessionStorage.removeItem(RETRY_FLAG);
  } catch {
    // sessionStorage gesperrt
  }
}

/** Der abgemeldete Start vor dem Neuladen, damit der Bericht danach noch weiß, wie es dazu kam. */
function describeUnreadStart(nullAfterMs: number): string {
  if (!snapshot) return '';
  return `cachedUser: ${snapshot.hadSession ? 'ja' : 'nein'}, Firebase-localStorage: ${snapshot.firebaseLocal ? 'ja' : 'nein'}, abgemeldet nach ${nullAfterMs} ms, im Hintergrund: ${hiddenDuringStart ? 'ja' : 'nein'}, Google-Anfragen: ${describeAuthRequests()}`;
}

/** Firebase hat den Login nicht lesen können, er liegt aber noch da: einmal neu laden. */
async function recoverUnreadSession(nullAfterMs: number): Promise<void> {
  const idb = await probeFirebaseIdb();
  if (snapshot) snapshot.idb = idb;
  // Abgelehntes Token: Firebase räumt den Login gerade selbst weg, Neuladen rettet nichts.
  if (idb !== 'user' || readRetryFlag() || getAuthTokenRejection()) return;
  writeRetryFlag(describeUnreadStart(nullAfterMs));
  window.dispatchEvent(new Event(PAGE_REPLACING_EVENT));
  window.location.reload();
}

/** Zustand beim App-Start festhalten, bevor Firebase die Sitzung prüft. */
export function beginAuthDiagnostics(hadSession: boolean): void {
  let storageKeys = 0;
  try {
    storageKeys = localStorage.length;
  } catch {
    // localStorage gesperrt
  }
  const usage = readUsageKeys();
  snapshot = {
    hadSession,
    storageKeys,
    usageKeys: usage.count,
    usageNames: usage.names,
    firebaseLocal: hasFirebaseLocalUser(),
    lastExit: readLastExit(),
    startedAt: Date.now(),
  };
  firstEventSeen = false;
  startedLoggedOut = false;
  signedIn = false;
  hiddenDuringStart = document.visibilityState === 'hidden';
  document.addEventListener('visibilitychange', markHidden);
}

function markHidden(): void {
  if (document.visibilityState === 'hidden') hiddenDuringStart = true;
}

async function describeStorage(): Promise<string> {
  try {
    const persisted = await navigator.storage?.persisted?.();
    const estimate = await navigator.storage?.estimate?.();
    const usedMb = estimate?.usage ? Math.round(estimate.usage / 1e6) : 0;
    const quotaMb = estimate?.quota ? Math.round(estimate.quota / 1e6) : 0;
    return `persistent: ${persisted ?? 'unbekannt'}, belegt: ${usedMb} von ${quotaMb} MB`;
  } catch {
    return 'persistent: unbekannt';
  }
}

const AUTH_REQUESTS: [host: string, label: string][] = [
  ['securetoken.googleapis.com', 'Token'],
  ['identitytoolkit.googleapis.com', 'Konto'],
];

/** Firebase meldet die gespeicherte Sitzung erst, wenn Google Token und Konto bestätigt hat. */
function describeAuthRequests(): string {
  const log = getNetworkLog();
  const parts = AUTH_REQUESTS.flatMap(([host, label]) => {
    const entries = log.filter((entry) => entry.url.includes(host));
    if (!entries.length) return [];
    const ms = entries.reduce((sum, entry) => sum + entry.ms, 0);
    return [`${label} ${ms} ms${entries.some((entry) => entry.failed) ? ' gescheitert' : ''}`];
  });
  return parts.length ? parts.join(', ') : 'keine';
}

/** Langsamer Start und Neu-Login eines Bestandskontos nach abgemeldetem Start. */
export function trackAuthEvent(user: firebase.User | null): void {
  if (!snapshot) return;
  const wasSignedIn = signedIn;
  signedIn = !!user;
  if (!firstEventSeen) {
    firstEventSeen = true;
    document.removeEventListener('visibilitychange', markHidden);
    const waitedMs = Date.now() - snapshot.startedAt;
    if (!user) {
      startedLoggedOut = true;
      if (snapshot.hadSession) writeLastExit('beim Start', getAuthTokenRejection() ?? undefined);
      // Auch ohne cachedUser prüfen: der kann schon in einer früheren Sitzung verschwunden sein.
      void recoverUnreadSession(waitedMs);
      return;
    }
    writeLastExit(null);
    const unreadStart = readRetryDetail();
    if (unreadStart !== null) {
      writeRetryFlag(null);
      captureError({
        kind: 'error',
        name: 'AuthIdbRecovered',
        message: `Login war unlesbar, nach Neuladen wiederhergestellt${unreadStart ? ` (Start davor: ${unreadStart})` : ''}`,
      });
    }
    // Im Hintergrund friert die WebView ein — die Wartezeit sagt dann nichts über Firebase.
    if (waitedMs > SLOW_AUTH_MS && !hiddenDuringStart) {
      captureError({
        kind: 'error',
        name: 'AuthSlowStart',
        message: `Anmeldung erst nach ${waitedMs} ms bereit (Google-Anfragen: ${describeAuthRequests()})`,
      });
    }
    return;
  }
  if (!user) {
    const exit = readLastExit();
    const justSignedOut = exit?.how === 'manuell' && Date.now() - exit.at < 60_000;
    if (wasSignedIn && !justSignedOut) {
      writeLastExit('in Sitzung', getAuthTokenRejection() ?? undefined);
    }
    return;
  }
  if (!startedLoggedOut) return;
  startedLoggedOut = false;
  const { hadSession, storageKeys, usageKeys, usageNames, firebaseLocal, idb } = snapshot;
  const lastExit = snapshot.lastExit ?? readLastExit();
  writeLastExit(null);
  const createdAt = Date.parse(user.metadata?.creationTime || '') || Date.now();
  if (Date.now() - createdAt < DAY_MS) return;
  const reloaded = readRetryFlag();
  writeRetryFlag(null);
  // Nach einem bewussten Abmelden ist der Neu-Login kein Befund.
  if (lastExit?.how === 'manuell') return;
  // Keine Spur einer früheren Anmeldung = neues Gerät, neuer Browser oder Neuinstallation.
  if (!hadSession && usageKeys === 0 && !lastExit) return;
  const rejection = getAuthTokenRejection();
  const token = rejection ? `abgelehnt (${rejection})` : 'keine Ablehnung';
  const traces = usageNames.length ? ` [${usageNames.join(', ')}]` : '';
  void describeStorage().then((storage) =>
    captureError({
      kind: 'error',
      name: 'AuthRelogin',
      message: `Bestandskonto musste sich neu anmelden (cachedUser: ${hadSession ? 'ja' : 'nein'}, Token-Erneuerung: ${token}, Firebase-IDB: ${idb ?? 'ungeprüft'}${reloaded ? ' nach Neuladen' : ''}, Firebase-localStorage: ${firebaseLocal ? 'ja' : 'nein'}, zuvor: ${describeLastExit(lastExit)}, localStorage-Einträge beim Start: ${storageKeys} (Nutzungsspuren: ${usageKeys}${traces}), ${storage})`,
    })
  );
}

/** Bittet den Browser, den Speicher der App nicht unter Platzdruck zu räumen (dort liegt die Sitzung). */
export function requestPersistentStorage(): void {
  try {
    if (/firefox/i.test(navigator.userAgent)) return;
    void navigator.storage?.persist?.().catch(() => {});
  } catch {
    // nicht unterstützt
  }
}
