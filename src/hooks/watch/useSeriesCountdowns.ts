import { useMemo } from 'react';
import { useSeriesList } from '../../contexts/SeriesListContext';
import { RECENT_START_DAYS, SEASON_BREAK_GAP_DAYS } from '../../lib/episode/constants';
import { isEpisodeWatched } from '../../lib/episode/seriesMetrics';
import type { Series } from '../../types/Series';
import { getEpisodeAirDate, getEpisodeAirDateStr } from '../../utils/episodeDate';

export type CountdownType = 'season-start' | 'mid-season-return';

export interface SeriesCountdown {
  seriesId: number;
  title: string;
  posterUrl: string;
  nextDate: string;
  /** Negativ bei „Gerade gestartet“: so viele Tage liegt der Start zurück. */
  daysUntil: number;
  seasonNumber: number;
  type: CountdownType;
}

type Episode = Series['seasons'][number]['episodes'][number];

export function useSeriesCountdowns() {
  const { seriesList, loading: listLoading } = useSeriesList();

  const { countdowns, recent } = useMemo(() => {
    if (seriesList.length === 0) return { countdowns: [], recent: [] };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const upcomingResults: SeriesCountdown[] = [];
    const recentResults: SeriesCountdown[] = [];

    for (const series of seriesList) {
      if (!series.id || !series.seasons) continue;

      const pick: { best: SeriesCountdown | null; latestStart: SeriesCountdown | null } = {
        best: null,
        latestStart: null,
      };
      const seriesTitle = series.title || series.name || series.original_name || '';
      const posterUrl = series.poster?.poster || '';

      const consider = (ep: Episode, seasonNum: number, type: CountdownType) => {
        const airDate = getEpisodeAirDate(ep);
        const dateStr = getEpisodeAirDateStr(ep);
        if (!airDate || !dateStr) return;
        airDate.setHours(0, 0, 0, 0);
        const daysUntil = Math.round((airDate.getTime() - today.getTime()) / 86_400_000);
        const entry: SeriesCountdown = {
          seriesId: series.id,
          title: seriesTitle,
          posterUrl,
          nextDate: dateStr,
          daysUntil,
          seasonNumber: seasonNum + 1,
          type,
        };
        if (daysUntil >= 0) {
          if (!pick.best || daysUntil < pick.best.daysUntil) pick.best = entry;
        } else if (
          daysUntil >= -RECENT_START_DAYS &&
          !series.hidden &&
          !isEpisodeWatched(ep) &&
          (!pick.latestStart || daysUntil > pick.latestStart.daysUntil)
        ) {
          pick.latestStart = entry;
        }
      };

      for (const season of series.seasons) {
        if (!season) continue;
        const seasonNum = season.seasonNumber ?? season.season_number ?? 0;
        if (seasonNum < 0 || !season.episodes?.length) continue;

        const episodes = season.episodes;
        consider(episodes[0], seasonNum, 'season-start');

        // Rückkehr nach der Staffelpause: Folge nach einer Lücke > SEASON_BREAK_GAP_DAYS
        for (let i = 1; i < episodes.length; i++) {
          const epDate = getEpisodeAirDate(episodes[i]);
          const prevDate = getEpisodeAirDate(episodes[i - 1]);
          if (!epDate || !prevDate) continue;
          epDate.setHours(0, 0, 0, 0);
          prevDate.setHours(0, 0, 0, 0);
          const gapDays = (epDate.getTime() - prevDate.getTime()) / 86_400_000;
          if (gapDays <= SEASON_BREAK_GAP_DAYS) continue;
          consider(episodes[i], seasonNum, 'mid-season-return');
        }
      }

      if (pick.best) upcomingResults.push(pick.best);
      if (pick.latestStart) recentResults.push(pick.latestStart);
    }

    return {
      countdowns: upcomingResults.sort((a, b) => a.daysUntil - b.daysUntil),
      recent: recentResults.sort((a, b) => b.daysUntil - a.daysUntil),
    };
  }, [seriesList]);

  const loading = listLoading && seriesList.length === 0;

  return { countdowns, recent, loading };
}
