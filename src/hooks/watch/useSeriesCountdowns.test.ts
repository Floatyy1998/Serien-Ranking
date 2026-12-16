// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Series } from '../../types/Series';

const ctx = vi.hoisted(() => ({ seriesList: [] as Series[], loading: true }));

vi.mock('../../contexts/SeriesListContext', () => ({
  useSeriesList: () => ({ seriesList: ctx.seriesList, loading: ctx.loading }),
}));

import { useSeriesCountdowns } from './useSeriesCountdowns';

type Season = Series['seasons'][number];
type Episode = Season['episodes'][number];

const ep = (o: Partial<Episode> & { id: number }): Episode =>
  ({
    air_date: '2020-01-01',
    name: `Ep ${o.id}`,
    watched: false,
    episode_number: o.id,
    ...o,
  }) as Episode;

const makeSeries = (o: Partial<Series> = {}): Series =>
  ({
    id: 1,
    title: 'Series',
    seasons: [],
    rating: {},
    poster: { poster: '' },
    ...o,
  }) as unknown as Series;

const run = (list: Series[]) => {
  ctx.seriesList = list;
  return renderHook(() => useSeriesCountdowns()).result.current;
};

describe('useSeriesCountdowns', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    ctx.seriesList = [];
  });

  it('meldet loading und keine Countdowns bei leerer Liste', () => {
    const { countdowns, loading } = run([]);
    expect(loading).toBe(true);
    expect(countdowns).toEqual([]);
  });

  it('lädt nicht ewig, wenn die Liste fertig geladen und leer ist', () => {
    ctx.loading = false;
    expect(run([]).loading).toBe(false);
    ctx.loading = true;
  });

  it('erkennt einen Staffelstart in der Zukunft', () => {
    const list = [
      makeSeries({
        id: 5,
        title: 'Starter',
        seasons: [
          {
            seasonNumber: 1,
            episodes: [ep({ id: 1, airstamp: '2026-06-11T12:00:00Z', air_date: '2026-06-11' })],
          },
        ],
      }),
    ];
    const { countdowns, loading } = run(list);
    expect(loading).toBe(false);
    expect(countdowns).toHaveLength(1);
    expect(countdowns[0]).toMatchObject({
      seriesId: 5,
      type: 'season-start',
      seasonNumber: 2, // seasonNumber (1) + 1
      daysUntil: 10,
    });
  });

  it('ignoriert Serien deren einzige Episode in der Vergangenheit liegt', () => {
    const list = [
      makeSeries({
        id: 6,
        seasons: [
          {
            seasonNumber: 0,
            episodes: [ep({ id: 1, airstamp: '2026-05-01T12:00:00Z', air_date: '2026-05-01' })],
          },
        ],
      }),
    ];
    expect(run(list).countdowns).toEqual([]);
  });

  it('erkennt eine Mid-Season-Rückkehr nach einer Lücke > 28 Tagen', () => {
    const list = [
      makeSeries({
        id: 7,
        title: 'Returner',
        seasons: [
          {
            seasonNumber: 0,
            episodes: [
              ep({ id: 1, airstamp: '2026-05-01T12:00:00Z', air_date: '2026-05-01' }),
              ep({ id: 2, airstamp: '2026-06-21T12:00:00Z', air_date: '2026-06-21' }),
            ],
          },
        ],
      }),
    ];
    const { countdowns } = run(list);
    expect(countdowns).toHaveLength(1);
    expect(countdowns[0]).toMatchObject({ seriesId: 7, type: 'mid-season-return', daysUntil: 20 });
  });

  it('zeigt Starts der letzten 7 Tage unter recent, solange die Folge ungesehen ist', () => {
    const started = (id: number, date: string, o: Partial<Episode> = {}) =>
      makeSeries({
        id,
        title: `S${id}`,
        seasons: [
          {
            seasonNumber: 0,
            episodes: [ep({ id: 1, airstamp: `${date}T12:00:00Z`, air_date: date, ...o })],
          },
        ],
      });
    const list = [
      started(1, '2026-05-29'),
      started(2, '2026-05-31'),
      started(3, '2026-05-20'),
      started(4, '2026-05-30', { watched: true }),
      { ...started(5, '2026-05-30'), hidden: true } as Series,
    ];
    const { countdowns, recent } = run(list);
    expect(countdowns).toEqual([]);
    expect(recent.map((c) => [c.seriesId, c.daysUntil])).toEqual([
      [2, -1],
      [1, -3],
    ]);
  });

  it('nimmt eine Rückkehr nach der Pause in recent auf', () => {
    const list = [
      makeSeries({
        id: 8,
        seasons: [
          {
            seasonNumber: 1,
            episodes: [
              ep({
                id: 1,
                airstamp: '2026-03-01T12:00:00Z',
                air_date: '2026-03-01',
                watched: true,
              }),
              ep({ id: 2, airstamp: '2026-05-28T12:00:00Z', air_date: '2026-05-28' }),
            ],
          },
        ],
      }),
    ];
    expect(run(list).recent).toMatchObject([
      { seriesId: 8, type: 'mid-season-return', daysUntil: -4, seasonNumber: 2 },
    ]);
  });

  it('sortiert nach daysUntil aufsteigend', () => {
    const list = [
      makeSeries({
        id: 1,
        seasons: [
          {
            seasonNumber: 0,
            episodes: [ep({ id: 1, airstamp: '2026-06-21T12:00:00Z', air_date: '2026-06-21' })],
          },
        ],
      }),
      makeSeries({
        id: 2,
        seasons: [
          {
            seasonNumber: 0,
            episodes: [ep({ id: 1, airstamp: '2026-06-05T12:00:00Z', air_date: '2026-06-05' })],
          },
        ],
      }),
    ];
    expect(run(list).countdowns.map((c) => c.seriesId)).toEqual([2, 1]);
  });
});
