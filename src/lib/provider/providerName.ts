import { SUPPORTED_PROVIDERS } from '../../config/menuItems';

/**
 * Normalize provider names so ad-supported tiers map to the standard name.
 *
 * Pure Helfer (kein I/O) — lebte historisch in providerChangeDetection und
 * wurde beim S9-Move der Detection-Module nach services/detection hierher
 * extrahiert, damit reine lib/-Module (providerColors, providerMerge) nicht
 * aus services/ importieren müssen.
 */
const RESELLER_CHANNEL = /\s+(?:amazon|apple tv)\s+channel\s*$/i;
const CHANNEL_BRANDS: [RegExp, string][] = [
  [/^rtl ?(?:\+|plus)(?: max| premium)?$/i, 'RTL+'],
  [/^crunchyroll$/i, 'Crunchyroll'],
  [/^paramount ?(?:\+|plus)$/i, 'Paramount Plus'],
  [/^(?:hbo )?max$/i, 'HBO Max'],
];

// TMDB führt manche Titel nur unter dem Channel des Dienstes; Teilpakete wie "Wow Fiction" bleiben draußen.
export const resellerChannelBrand = (name: string): string | null => {
  if (!RESELLER_CHANNEL.test(name)) return null;
  const rest = name.replace(RESELLER_CHANNEL, '').trim();
  return CHANNEL_BRANDS.find(([pattern]) => pattern.test(rest))?.[1] ?? null;
};

export const normalizeProviderName = (name: string): string | null => {
  const lower = name.toLowerCase();
  const channelBrand = resellerChannelBrand(name);
  if (channelBrand) return channelBrand;
  // "X Channel"-Einträge auf TMDB sind kostenpflichtige Add-Ons innerhalb anderer
  // Plattformen (z.B. "Wow Fiction Amazon Channel" — ein WOW-Channel über Prime).
  // Diese gehören NICHT zum Standard-Abo des Wirts und werden ignoriert, sonst
  // gibt es falsche Provider-Treffer ("Amazon Prime Video" obwohl nur ein Channel).
  if (lower.includes(' channel')) return null;
  if (lower.includes('netflix')) return 'Netflix';
  // Freevee wurde 2024 von Amazon eingestellt und in Prime Video integriert.
  // Historische Freevee-Watches remappen wir auf Amazon Prime Video, statt sie
  // zu verlieren — damit Stats/WatchJourney/Wrapped korrekt bleiben.
  if (lower.includes('freevee')) return 'Amazon Prime Video';
  if (lower.includes('amazon') || lower.includes('prime video')) return 'Amazon Prime Video';
  if (lower.includes('disney')) return 'Disney Plus';
  if (lower.includes('paramount')) return 'Paramount Plus';
  if (lower.includes('apple tv')) return 'Apple TV Plus';
  if (lower.includes('joyn')) return 'Joyn Plus';
  if (lower.includes('hbo') || lower === 'max') return 'HBO Max';
  if (lower.includes('youtube')) return lower.includes('premium') ? 'YouTube Premium' : 'YouTube';
  // Internationale Marken: TMDB fuehrt Tarif-Varianten als eigene Provider
  // ("Peacock Premium Plus", "Netflix Standard with Ads") — auf die Marke kollabieren.
  if (lower.includes('peacock')) return 'Peacock';
  if (lower.includes('hulu')) return 'Hulu';
  if (lower.includes('crave')) return 'Crave';
  if (SUPPORTED_PROVIDERS.has(name)) return name;
  // Unbekannte Dienste durchreichen statt verwerfen — internationale Provider
  // sind nicht Teil der DE-Palette, aber fuer Nicht-DE-Watch-Regionen
  // vollwertige Anbieter. Ad-Tier-Suffixe fallen dabei weg; DE-Oberflaechen
  // filtern weiterhin separat ueber SUPPORTED_PROVIDERS/isSupportedProvider.
  const stripped = name.replace(/\s+(?:standard\s+|basic\s+)?with\s+ads$/i, '').trim();
  return stripped || null;
};
