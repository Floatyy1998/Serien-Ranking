import type { CatalogSeries } from '../../types/CatalogTypes';
import type { ManualEpisode, ManualSeriesDef } from '../../types/ManualSeries';
import { normalizeTitle } from '../text/searchRelevance';

export interface ManualSearchHit {
  id: number;
  name: string;
  title: string;
  poster_path?: string;
  overview?: string;
  first_air_date?: string;
  popularity: number;
  vote_average: number;
}

const MIN_QUERY_LENGTH = 3;

export function matchManualSeries(
  catalog: Record<string, CatalogSeries> | null | undefined,
  query: string
): ManualSearchHit[] {
  const needle = normalizeTitle(query);
  if (!catalog || needle.length < MIN_QUERY_LENGTH) return [];
  const hits: ManualSearchHit[] = [];
  for (const [id, entry] of Object.entries(catalog)) {
    if (!entry?.manual || !entry.title) continue;
    if (!normalizeTitle(entry.title).includes(needle)) continue;
    hits.push({
      id: Number(id),
      name: entry.title,
      title: entry.title,
      poster_path: entry.poster || undefined,
      overview: entry.overview || undefined,
      first_air_date: entry.firstAirDate || undefined,
      popularity: 0,
      vote_average: 0,
    });
  }
  return hits.sort((a, b) => a.title.localeCompare(b.title));
}

export interface AdoptCandidate {
  id: number;
  title: string;
  poster: string;
  seasonCount: number;
  episodeCount: number;
}

export function findAdoptCandidates(
  catalog: Record<string, CatalogSeries> | null | undefined,
  query: string,
  limit = 8
): AdoptCandidate[] {
  const raw = query.trim();
  if (!catalog || !raw) return [];
  const toCandidate = (id: string, entry: CatalogSeries): AdoptCandidate => ({
    id: Number(id),
    title: entry.title,
    poster: entry.poster || '',
    seasonCount: entry.seasonCount || 0,
    episodeCount: entry.episodeCount || 0,
  });
  if (/^\d+$/.test(raw)) {
    const entry = catalog[raw];
    return entry && !entry.manual ? [toCandidate(raw, entry)] : [];
  }
  const needle = normalizeTitle(raw);
  if (needle.length < MIN_QUERY_LENGTH) return [];
  const hits: AdoptCandidate[] = [];
  for (const [id, entry] of Object.entries(catalog)) {
    if (!entry?.title || entry.manual) continue;
    if (normalizeTitle(entry.title).includes(needle)) hits.push(toCandidate(id, entry));
  }
  return hits.sort((a, b) => a.title.localeCompare(b.title)).slice(0, limit);
}

export function withManualHits<T extends { id: number; type: 'series' | 'movie' }>(
  ranked: T[],
  manual: T[]
): T[] {
  if (manual.length === 0) return ranked;
  const ids = new Set(manual.map((hit) => hit.id));
  return [...manual, ...ranked.filter((item) => item.type !== 'series' || !ids.has(item.id))];
}

export const emptyManualEpisode = (previous?: ManualEpisode): ManualEpisode => ({
  name: '',
  airDate: '',
  airTime: previous?.airTime ?? '',
  runtime: 0,
});

export const emptyManualSeries = (): ManualSeriesDef => ({
  title: '',
  overview: '',
  poster: '',
  backdrop: '',
  genres: [],
  providers: [],
  production: true,
  originalLanguage: 'de',
  originCountry: ['DE'],
  firstAirDate: '',
  seasons: [{ episodes: [emptyManualEpisode()] }],
});

export const countManualEpisodes = (def: ManualSeriesDef): number =>
  def.seasons.reduce((sum, season) => sum + season.episodes.length, 0);

export function validateManualSeries(def: ManualSeriesDef): string | null {
  if (!def.title.trim()) return 'Titel fehlt';
  if (def.seasons.length === 0) return 'Mindestens eine Staffel mit einer Folge';
  const empty = def.seasons.findIndex((season) => season.episodes.length === 0);
  if (empty >= 0) return `Staffel ${empty + 1} hat keine Folgen`;
  for (const [field, value] of [
    ['Poster', def.poster],
    ['Hintergrundbild', def.backdrop],
  ] as const) {
    if (value && !value.startsWith('https://') && !value.startsWith('/')) {
      return `${field}: Adresse muss mit https:// beginnen`;
    }
  }
  return null;
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function normalizeSuggestionLink(raw: string): string | null {
  const text = raw.trim();
  if (!text || /\s/.test(text)) return null;
  const candidate = /^https?:\/\//i.test(text)
    ? text.replace(/^http:/i, 'https:')
    : `https://${text}`;
  try {
    const url = new URL(candidate);
    return url.hostname.includes('.') && candidate.length <= 490 ? url.toString() : null;
  } catch {
    return null;
  }
}

export type SuggestionProblem = 'title' | 'link' | 'episodes';

export function validateSuggestion(def: ManualSeriesDef, link: string): SuggestionProblem | null {
  if (!def.title.trim()) return 'title';
  if (!normalizeSuggestionLink(link)) return 'link';
  if (def.seasons.length === 0 || def.seasons.some((season) => season.episodes.length === 0)) {
    return 'episodes';
  }
  return null;
}

export function isYouTubeLink(link: string): boolean {
  try {
    const host = new URL(link).hostname.toLowerCase();
    return host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com');
  } catch {
    return false;
  }
}
