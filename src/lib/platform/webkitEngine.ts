/** Safari und jeder iOS-Browser (dort steckt hinter Chrome und Firefox ebenfalls WebKit). */
export function isWebKitEngine(userAgent: string): boolean {
  return /AppleWebKit/i.test(userAgent) && !/Chrome\/|Chromium\/|Android/i.test(userAgent);
}

export function isWebKitEngineHere(): boolean {
  return typeof navigator !== 'undefined' && isWebKitEngine(navigator.userAgent || '');
}
