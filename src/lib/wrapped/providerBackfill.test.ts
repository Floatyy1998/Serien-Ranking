import { describe, expect, it } from 'vitest';
import type { EpisodeWatchEvent, MovieWatchEvent } from '../../types/WatchActivity';
import { fillMissingProviders, PROVIDER_BACKFILL_YEAR } from './providerBackfill';

const ep = (over: Partial<EpisodeWatchEvent> = {}): EpisodeWatchEvent => ({
  type: 'episode_watch',
  timestamp: '2026-06-15T20:30:00',
  month: 6,
  dayOfWeek: 0,
  hour: 20,
  seriesId: 87328,
  seriesTitle: 'Temptation Island',
  seasonNumber: 1,
  episodeNumber: 1,
  isRewatch: false,
  ...over,
});

const mov = (over: Partial<MovieWatchEvent> = {}): MovieWatchEvent => ({
  type: 'movie_watch',
  timestamp: '2026-06-15T21:00:00',
  month: 6,
  dayOfWeek: 0,
  hour: 21,
  movieId: 100,
  movieTitle: 'Inception',
  ...over,
});

const series = { '87328': { providers: [{ name: 'RTL+' }] }, '1': { providers: [] } };
const movies = { '100': { providers: [{ name: 'Netflix' }, { name: 'WOW' }] } };

describe('fillMissingProviders', () => {
  it('ergänzt 2026 Events ohne Anbieter aus dem Katalog (Serien und Filme)', () => {
    const [episode, movie] = fillMissingProviders(
      [ep(), mov({ type: 'movie_rating' })],
      PROVIDER_BACKFILL_YEAR,
      series,
      movies
    );
    expect(episode.providers).toEqual(['RTL+']);
    expect(episode.provider).toBe('RTL+');
    expect(movie.providers).toEqual(['Netflix', 'WOW']);
  });

  it('lässt geloggte Anbieter unangetastet', () => {
    const [episode] = fillMissingProviders(
      [ep({ providers: ['Netflix'], provider: 'Netflix' })],
      PROVIDER_BACKFILL_YEAR,
      series,
      movies
    );
    expect(episode.providers).toEqual(['Netflix']);
  });

  it('füllt auch Events, deren Anbieter beim Auswerten alle wegfallen', () => {
    const [episode] = fillMissingProviders(
      [ep({ providers: ['Wow Fiction Amazon Channel'] }), ep({ providers: [] })],
      PROVIDER_BACKFILL_YEAR,
      series,
      movies
    );
    expect(episode.providers).toEqual(['RTL+']);
  });

  it('ändert nichts ohne Katalogtreffer oder ohne Katalog', () => {
    const events = [ep({ seriesId: 1 }), ep({ seriesId: 999 })];
    expect(fillMissingProviders(events, PROVIDER_BACKFILL_YEAR, series, movies)).toEqual(events);
    expect(fillMissingProviders(events, PROVIDER_BACKFILL_YEAR, null, null)).toEqual(events);
  });

  it('greift in anderen Jahren nicht', () => {
    const events = [ep()];
    expect(fillMissingProviders(events, PROVIDER_BACKFILL_YEAR + 1, series, movies)).toBe(events);
    expect(fillMissingProviders(events, PROVIDER_BACKFILL_YEAR - 1, series, movies)).toBe(events);
  });
});
