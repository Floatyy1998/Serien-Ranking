import type { ActivityEvent } from '../../types/WatchActivity';
import { normalizeProviderName } from '../provider/providerName';

// Nur 2026: Titel, die TMDB bloß unter einem Reseller-Channel führte, wurden ohne Anbieter geloggt.
export const PROVIDER_BACKFILL_YEAR = 2026;

type CatalogProviders = Record<string, { providers?: { name?: string }[] } | undefined> | null;

function hasProvider(event: ActivityEvent): boolean {
  const raw = event.providers || (event.provider ? [event.provider] : []);
  return raw.some((name) => normalizeProviderName(name) !== null);
}

export function fillMissingProviders(
  events: ActivityEvent[],
  year: number,
  series: CatalogProviders,
  movies: CatalogProviders
): ActivityEvent[] {
  if (year !== PROVIDER_BACKFILL_YEAR) return events;
  return events.map((event) => {
    if (hasProvider(event)) return event;
    const entry =
      event.type === 'episode_watch'
        ? series?.[String(event.seriesId)]
        : movies?.[String(event.movieId)];
    const names = (entry?.providers ?? [])
      .map((p) => p?.name)
      .filter((name): name is string => !!name && normalizeProviderName(name) !== null);
    if (names.length === 0) return event;
    return { ...event, provider: names[0], providers: names };
  });
}
