import type { Book } from '../../types/Book';
import type { Manga } from '../../types/Manga';
import { parseDnbSeriesKey, isDnbSeriesKey } from './bookSearchMapping';
import { seriesNameKey } from './bookSeries';
import { splitVolume } from './mangaVolume';

export type UpNextEntry =
  | { kind: 'book'; book: Book; volume?: number; continues: boolean }
  | { kind: 'manga'; manga: Manga; continues: false };

const time = (iso: string | undefined): number => {
  const value = iso ? new Date(iso).getTime() : 0;
  return Number.isFinite(value) ? value : 0;
};

const STARTED: ReadonlySet<Book['status']> = new Set(['reading', 'completed', 'paused']);

const idKey = (id: string): string =>
  isDnbSeriesKey(id) ? `dnb:${seriesNameKey(parseDnbSeriesKey(id).name)}` : `id:${id}`;

const nameOf = (book: Book): string | undefined => {
  if (book.series?.name) return seriesNameKey(book.series.name) || undefined;
  const { series, volume } = splitVolume(book.title);
  return volume ? seriesNameKey(series) || undefined : undefined;
};

const volumeOf = (book: Book): number | undefined =>
  book.series?.position ?? splitVolume(book.title).volume;

/** Reihen-Gruppe je Buch: gespeicherter Schlüssel, sonst Reihenname, sonst „Titel Band N". */
function seriesGroups(books: Book[]): Map<string, string> {
  const byName = new Map<string, string>();
  for (const book of books) {
    const name = nameOf(book);
    if (book.series?.wikidataId && name && !byName.has(name)) {
      byName.set(name, idKey(book.series.wikidataId));
    }
  }
  const groups = new Map<string, string>();
  for (const book of books) {
    const name = nameOf(book);
    const group = book.series?.wikidataId
      ? idKey(book.series.wikidataId)
      : name
        ? (byName.get(name) ?? `name:${name}`)
        : undefined;
    if (group) groups.set(book.id, group);
  }
  return groups;
}

interface Chain {
  entries: UpNextEntry[];
  /** Zuletzt in der Reihe gelesen — 0, wenn noch nichts davon angefangen ist. */
  activity: number;
  added: number;
}

/**
 * Als Nächstes: zuerst die Fortsetzung dessen, was du liest oder gelesen hast (zuletzt gelesene Reihe vorn),
 * danach der übrige Stapel in der Reihenfolge, in der du ihn angelegt hast. Bände einer Reihe bleiben
 * beieinander und stehen in Bandfolge.
 */
export function orderUpNext(books: Book[], manga: Manga[]): UpNextEntry[] {
  const groups = seriesGroups(books);
  const activity = new Map<string, number>();
  for (const book of books) {
    const group = groups.get(book.id);
    if (!group || !STARTED.has(book.status)) continue;
    const at = time(book.lastReadAt || book.completedAt || book.startedAt || book.addedAt);
    activity.set(group, Math.max(activity.get(group) ?? 0, at, 1));
  }

  const chains = new Map<string, Chain>();
  for (const book of books) {
    if (book.status !== 'planned' || book.wishedAt) continue;
    const group = groups.get(book.id) ?? `book:${book.id}`;
    const chain = chains.get(group) ?? {
      entries: [],
      activity: activity.get(group) ?? 0,
      added: Infinity,
    };
    chain.entries.push({
      kind: 'book',
      book,
      volume: volumeOf(book),
      continues: chain.activity > 0,
    });
    chain.added = Math.min(chain.added, time(book.addedAt));
    chains.set(group, chain);
  }
  for (const item of manga) {
    if (item.readStatus !== 'planned') continue;
    chains.set(`manga:${item.anilistId}`, {
      entries: [{ kind: 'manga', manga: item, continues: false }],
      activity: 0,
      added: time(item.addedAt),
    });
  }

  const byVolume = (a: UpNextEntry, b: UpNextEntry): number => {
    const va = a.kind === 'book' ? (a.volume ?? Infinity) : Infinity;
    const vb = b.kind === 'book' ? (b.volume ?? Infinity) : Infinity;
    if (va !== vb) return va - vb;
    const ta = a.kind === 'book' ? time(a.book.addedAt) : 0;
    const tb = b.kind === 'book' ? time(b.book.addedAt) : 0;
    return ta - tb;
  };

  return [...chains.values()]
    .sort((a, b) => b.activity - a.activity || a.added - b.added)
    .flatMap((chain) => chain.entries.sort(byVolume));
}
