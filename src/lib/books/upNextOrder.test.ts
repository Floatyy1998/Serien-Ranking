import { describe, expect, it } from 'vitest';
import type { Book } from '../../types/Book';
import type { Manga } from '../../types/Manga';
import { orderUpNext, type UpNextEntry } from './upNextOrder';

const day = (n: number) => new Date(Date.UTC(2026, 11, n)).toISOString();

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: id,
  authors: [],
  status: 'planned',
  currentPage: 0,
  addedAt: day(1),
  ...over,
});

const manga = (id: number, over: Partial<Manga> = {}): Manga =>
  ({ anilistId: id, title: `M${id}`, readStatus: 'planned', addedAt: day(1), ...over }) as Manga;

const titles = (entries: UpNextEntry[]) =>
  entries.map((e) => (e.kind === 'book' ? e.book.title : e.manga.title));

describe('orderUpNext', () => {
  it('stellt die Fortsetzung der gerade gelesenen Reihe vor den übrigen Stapel', () => {
    const list = [
      book('Neu vorgemerkt', { addedAt: day(20) }),
      book('Früh vorgemerkt', { addedAt: day(2) }),
      book('Dune 1', { status: 'completed', series: { name: 'Dune', position: 1 } }),
      book('Dune 2', {
        status: 'reading',
        lastReadAt: day(19),
        series: { name: 'Dune', position: 2 },
      }),
      book('Dune 3', { addedAt: day(10), series: { name: 'Dune', position: 3 } }),
    ];
    const order = orderUpNext(list, []);
    expect(titles(order)).toEqual(['Dune 3', 'Früh vorgemerkt', 'Neu vorgemerkt']);
    expect(order[0]).toMatchObject({ continues: true, volume: 3 });
    expect(order[1]).toMatchObject({ continues: false });
  });

  it('ordnet angefangene Reihen nach dem zuletzt Gelesenen und hält die Bände in Folge', () => {
    const list = [
      book('Alt 1', {
        status: 'completed',
        completedAt: day(3),
        series: { name: 'Alt', position: 1 },
      }),
      book('Alt 2', { series: { name: 'Alt', position: 2 } }),
      book('Frisch 1', {
        status: 'completed',
        completedAt: day(15),
        series: { name: 'Frisch', position: 1 },
      }),
      book('Frisch 3', { addedAt: day(2), series: { name: 'Frisch', position: 3 } }),
      book('Frisch 2', { addedAt: day(9), series: { name: 'Frisch', position: 2 } }),
    ];
    expect(titles(orderUpNext(list, []))).toEqual(['Frisch 2', 'Frisch 3', 'Alt 2']);
  });

  it('erkennt die Reihe über den Schlüssel, den Namen oder „Titel Band N"', () => {
    const list = [
      book('Lady Eris 04', {
        status: 'reading',
        lastReadAt: day(5),
        series: { name: 'Lady Eris', wikidataId: 'dnb:134817370X:Lady Eris' },
      }),
      book('Lady Eris 05', { series: { name: 'Lady Eris', wikidataId: 'dnb:Lady Eris' } }),
      book('One Piece, Band 18', { status: 'completed', completedAt: day(4) }),
      book('One Piece, Band 19', { addedAt: day(30) }),
      book('Einzeln', { addedAt: day(1) }),
    ];
    expect(titles(orderUpNext(list, []))).toEqual([
      'Lady Eris 05',
      'One Piece, Band 19',
      'Einzeln',
    ]);
  });

  it('mischt geplante Manga nach Vormerk-Datum unter den Stapel, Wunschliste und Abgebrochenes bleiben draußen', () => {
    const list = [
      book('Wunsch', { wishedAt: day(1) }),
      book('Stapel', { addedAt: day(5) }),
      book('Weg 1', { status: 'dropped', series: { name: 'Weg', position: 1 } }),
      book('Weg 2', { addedAt: day(8), series: { name: 'Weg', position: 2 } }),
    ];
    const order = orderUpNext(list, [
      manga(1, { addedAt: day(3) }),
      manga(2, { readStatus: 'reading' }),
    ]);
    expect(titles(order)).toEqual(['M1', 'Stapel', 'Weg 2']);
  });
});
