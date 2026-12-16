import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useMovieList } from '../../contexts/MovieListContext';
import { RECENT_START_DAYS } from '../../lib/episode/constants';
import {
  buildMovieCountdowns,
  buildRecentMovieStarts,
  daysUntilDay,
  isReleaseCandidate,
  sortReleaseCandidates,
  startOfDay,
} from '../../lib/watch/movieCountdown';
import {
  ensureMovieReleases,
  getMovieReleasesSnapshot,
  subscribeMovieReleases,
} from '../../services/api/movieReleaseDates';

const MAX_LOOKUPS = 60;

export function useMovieCountdowns() {
  const { movieList, loading: listLoading } = useMovieList();
  const releases = useSyncExternalStore(subscribeMovieReleases, getMovieReleasesSnapshot);

  const lookupIds = useMemo(() => {
    const today = startOfDay();
    return sortReleaseCandidates(movieList.filter((movie) => isReleaseCandidate(movie, today)))
      .slice(0, MAX_LOOKUPS)
      .map((movie) => movie.id);
  }, [movieList]);

  useEffect(() => {
    ensureMovieReleases(lookupIds);
  }, [lookupIds]);

  const { countdowns, recent, resolving } = useMemo(() => {
    const today = startOfDay();
    const asked = new Set(lookupIds);
    const known = (movieId: number) =>
      (daysUntilDay(releases.release(movieId)?.date, today) ?? -Infinity) >= -RECENT_START_DAYS;
    const candidates = movieList.filter((movie) => asked.has(movie.id) || known(movie.id));
    return {
      countdowns: buildMovieCountdowns(candidates, releases.release, today),
      recent: buildRecentMovieStarts(candidates, releases.release, today, RECENT_START_DAYS),
      resolving: lookupIds.some((movieId) => !releases.settled(movieId)),
    };
  }, [movieList, lookupIds, releases]);

  const loading = countdowns.length === 0 && ((listLoading && movieList.length === 0) || resolving);

  return { countdowns, recent, loading };
}
