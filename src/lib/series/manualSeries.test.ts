import { describe, expect, it } from 'vitest';
import type { CatalogSeries } from '../../types/CatalogTypes';
import type { ManualSeriesDef } from '../../types/ManualSeries';
import {
  countManualEpisodes,
  emptyManualEpisode,
  emptyManualSeries,
  findAdoptCandidates,
  isYouTubeLink,
  matchManualSeries,
  moveItem,
  normalizeSuggestionLink,
  validateManualSeries,
  validateSuggestion,
  withManualHits,
} from './manualSeries';

const entry = (overrides: Partial<CatalogSeries>): CatalogSeries =>
  ({
    title: 'Titel',
    poster: '',
    genres: [],
    providers: [],
    seasonCount: 1,
    episodeCount: 8,
    ...overrides,
  }) as CatalogSeries;

const catalog: Record<string, CatalogSeries> = {
  '344136': entry({
    title: 'Adrian vs. Falk - Flieg mich Baby',
    manual: true,
    poster: 'https://api.tv-rank.de/manual-media/344136-poster-1.jpg',
    overview: 'Zwei fliegen los.',
    firstAirDate: '2026-11-22',
  }),
  '1396': entry({ title: 'Breaking Bad', seasonCount: 5, episodeCount: 62 }),
  '60059': entry({ title: 'Better Call Saul' }),
};

const def = (overrides: Partial<ManualSeriesDef> = {}): ManualSeriesDef => ({
  ...emptyManualSeries(),
  title: 'Meine Serie',
  ...overrides,
});

describe('matchManualSeries', () => {
  it('findet nur selbst gepflegte Serien', () => {
    const hits = matchManualSeries(catalog, 'adrian vs falk');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({
      id: 344136,
      name: 'Adrian vs. Falk - Flieg mich Baby',
      first_air_date: '2026-11-22',
    });
    expect(matchManualSeries(catalog, 'breaking')).toEqual([]);
  });

  it('wartet auf drei Zeichen und verträgt einen fehlenden Katalog', () => {
    expect(matchManualSeries(catalog, 'ad')).toEqual([]);
    expect(matchManualSeries(null, 'adrian')).toEqual([]);
  });
});

describe('withManualHits', () => {
  it('stellt eigene Serien voran und entfernt doppelte Serien-IDs', () => {
    const ranked = [
      { id: 344136, type: 'series' as const },
      { id: 344136, type: 'movie' as const },
      { id: 7, type: 'series' as const },
    ];
    const merged = withManualHits(ranked, [{ id: 344136, type: 'series' as const }]);
    expect(merged.map((item) => `${item.type}-${item.id}`)).toEqual([
      'series-344136',
      'movie-344136',
      'series-7',
    ]);
    expect(withManualHits(ranked, [])).toBe(ranked);
  });
});

describe('findAdoptCandidates', () => {
  it('findet per ID und per Titel, aber keine schon übernommenen Serien', () => {
    expect(findAdoptCandidates(catalog, '1396')).toEqual([
      { id: 1396, title: 'Breaking Bad', poster: '', seasonCount: 5, episodeCount: 62 },
    ]);
    expect(findAdoptCandidates(catalog, 'better call').map((hit) => hit.id)).toEqual([60059]);
    expect(findAdoptCandidates(catalog, '344136')).toEqual([]);
    expect(findAdoptCandidates(catalog, 'adrian')).toEqual([]);
    expect(findAdoptCandidates(catalog, '  ')).toEqual([]);
  });

  it('kappt die Trefferliste', () => {
    expect(findAdoptCandidates(catalog, 'b', 1)).toEqual([]);
    expect(findAdoptCandidates(catalog, 'bad', 1)).toHaveLength(1);
  });
});

describe('validateManualSeries', () => {
  it('verlangt Titel und Folgen', () => {
    expect(validateManualSeries(def())).toBeNull();
    expect(validateManualSeries(def({ title: '  ' }))).toBe('Titel fehlt');
    expect(validateManualSeries(def({ seasons: [] }))).toBe(
      'Mindestens eine Staffel mit einer Folge'
    );
    expect(
      validateManualSeries(
        def({ seasons: [{ episodes: [emptyManualEpisode()] }, { episodes: [] }] })
      )
    ).toBe('Staffel 2 hat keine Folgen');
  });

  it('lässt nur https-Adressen und rohe TMDB-Pfade als Bild zu', () => {
    expect(validateManualSeries(def({ poster: 'http://unsicher/x.jpg' }))).toContain('Poster');
    expect(validateManualSeries(def({ backdrop: 'ftp://x' }))).toContain('Hintergrundbild');
    expect(validateManualSeries(def({ poster: 'https://x.de/a.jpg', backdrop: '/abc.jpg' }))).toBe(
      null
    );
  });
});

describe('Hilfen für den Editor', () => {
  it('zählt Folgen über alle Staffeln', () => {
    const episode = emptyManualEpisode();
    expect(
      countManualEpisodes(
        def({ seasons: [{ episodes: [episode, episode] }, { episodes: [episode] }] })
      )
    ).toBe(3);
  });

  it('übernimmt die Uhrzeit der vorigen Folge', () => {
    expect(
      emptyManualEpisode({ name: 'x', airDate: '2026-01-01', airTime: '17:00', runtime: 40 })
    ).toEqual({ name: '', airDate: '', airTime: '17:00', runtime: 0 });
  });

  it('verschiebt Einträge und lässt die Liste bei ungültigen Zielen stehen', () => {
    const list = ['a', 'b', 'c'];
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(list, 2, 1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(list, 0, -1)).toBe(list);
    expect(moveItem(list, 1, 3)).toBe(list);
    expect(list).toEqual(['a', 'b', 'c']);
  });
});

describe('Vorschläge', () => {
  it('ergänzt https und weist Unbrauchbares ab', () => {
    expect(normalizeSuggestionLink('youtube.com/playlist?list=PL1')).toBe(
      'https://youtube.com/playlist?list=PL1'
    );
    expect(normalizeSuggestionLink(' http://youtu.be/abc ')).toBe('https://youtu.be/abc');
    expect(normalizeSuggestionLink('kein link')).toBeNull();
    expect(normalizeSuggestionLink('localhost')).toBeNull();
    expect(normalizeSuggestionLink('')).toBeNull();
  });

  it('erkennt YouTube-Adressen', () => {
    expect(isYouTubeLink('https://www.youtube.com/@kanal')).toBe(true);
    expect(isYouTubeLink('https://youtu.be/abc')).toBe(true);
    expect(isYouTubeLink('https://notyoutube.com/x')).toBe(false);
    expect(isYouTubeLink('kaputt')).toBe(false);
  });

  it('nennt das erste Problem eines Vorschlags', () => {
    const link = 'https://youtu.be/abc';
    expect(validateSuggestion(def(), link)).toBeNull();
    expect(validateSuggestion(def({ title: '' }), link)).toBe('title');
    expect(validateSuggestion(def(), 'kein link')).toBe('link');
    expect(validateSuggestion(def({ seasons: [{ episodes: [] }] }), link)).toBe('episodes');
  });
});
