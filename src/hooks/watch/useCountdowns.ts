import { useMemo } from 'react';
import { movieReleaseLabel, type MovieCountdown } from '../../lib/watch/movieCountdown';
import { t } from '../../services/i18n';
import { useMovieCountdowns } from './useMovieCountdowns';
import { useSeriesCountdowns, type SeriesCountdown } from './useSeriesCountdowns';

export type CountdownItem = SeriesCountdown | MovieCountdown;

export const isMovieCountdown = (item: CountdownItem): item is MovieCountdown =>
  item.type === 'movie-release';

export const countdownKey = (item: CountdownItem): string =>
  isMovieCountdown(item) ? `movie-${item.movieId}` : `series-${item.seriesId}`;

export const countdownPath = (item: CountdownItem): string =>
  isMovieCountdown(item) ? `/movie/${item.movieId}` : `/series/${item.seriesId}`;

export const countdownMetaLabel = (item: CountdownItem): string =>
  isMovieCountdown(item)
    ? movieReleaseLabel(item.release)
    : item.type === 'mid-season-return'
      ? t('Rückkehr')
      : t('Staffel {n}', { n: item.seasonNumber });

/** Für gestartete Einträge (daysUntil < 0): „seit gestern“ / „seit 3 Tagen“. */
export const startedAgoText = (daysUntil: number): string =>
  daysUntil === -1 ? t('seit gestern') : t('seit {n} Tagen', { n: -daysUntil });

const DEV_RECENT_PREVIEW_KEY = 'devRecentPreview';

/**
 * Nur im Dev-Server: `?previewRecent=1` zeigt die nächsten Countdowns so, als wären sie gerade
 * gestartet (`?previewRecent=0` schaltet es wieder ab). Gilt für den ganzen Tab.
 */
function devRecentPreview(countdowns: CountdownItem[]): CountdownItem[] | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('previewRecent');
  if (param === '0') sessionStorage.removeItem(DEV_RECENT_PREVIEW_KEY);
  else if (param !== null) sessionStorage.setItem(DEV_RECENT_PREVIEW_KEY, '1');
  if (sessionStorage.getItem(DEV_RECENT_PREVIEW_KEY) !== '1') return null;
  return countdowns.slice(0, 5).map((item, i) => ({ ...item, daysUntil: -(i + 1) }));
}

export function useCountdowns() {
  const series = useSeriesCountdowns();
  const movies = useMovieCountdowns();

  const countdowns = useMemo<CountdownItem[]>(
    () =>
      [...series.countdowns, ...movies.countdowns].sort(
        (a, b) => a.daysUntil - b.daysUntil || a.title.localeCompare(b.title)
      ),
    [series.countdowns, movies.countdowns]
  );

  // Gerade gestartet (letzte Tage, noch nicht geschaut) — neueste zuerst.
  const recent = useMemo<CountdownItem[]>(
    () =>
      devRecentPreview(countdowns) ??
      [...series.recent, ...movies.recent].sort(
        (a, b) => b.daysUntil - a.daysUntil || a.title.localeCompare(b.title)
      ),
    [series.recent, movies.recent, countdowns]
  );

  return {
    countdowns,
    recent,
    seriesCountdowns: series.countdowns,
    movieCountdowns: movies.countdowns,
    loading: countdowns.length === 0 && (series.loading || movies.loading),
  };
}
