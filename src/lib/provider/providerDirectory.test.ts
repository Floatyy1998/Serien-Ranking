import { describe, expect, it } from 'vitest';
import {
  providerCountries,
  providerLabel,
  searchDirectory,
  type DirectoryProvider,
} from './providerDirectory';

const entry = (name: string, regions: Record<string, number>): DirectoryProvider => ({
  name,
  id: 1,
  logo: `https://image.tmdb.org/t/p/w342/${name}.png`,
  regions,
});

const DIRECTORY = [
  entry('Atres Player', { ES: 16 }),
  entry('Arte', { DE: 40, FR: 12, ES: 80 }),
  entry('ARD Mediathek', { DE: 28 }),
  entry('Disney Plus', { DE: 4, ES: 4, US: 3, FR: 4 }),
  entry('Movistar Plus+', { ES: 6 }),
  entry('Paramount Plus', { DE: 10, US: 5 }),
  entry('rtve', { ES: 23 }),
];

const names = (query: string, region: string, limit?: number) =>
  searchDirectory(DIRECTORY, query, region, limit).map((provider) => provider.name);

describe('searchDirectory', () => {
  it('liefert ohne Eingabe nichts', () => {
    expect(names('', 'DE')).toEqual([]);
    expect(names('  ', 'DE')).toEqual([]);
  });

  it('stellt Dienste aus dem eigenen Land nach vorn', () => {
    expect(names('ar', 'DE')).toEqual([
      'ARD Mediathek',
      'Arte',
      'Paramount Plus',
      'Movistar Plus+',
    ]);
    expect(names('ar', 'ES')).toEqual([
      'Arte',
      'ARD Mediathek',
      'Movistar Plus+',
      'Paramount Plus',
    ]);
  });

  it('findet Dienste trotz Leerzeichen, Großschreibung und Sonderzeichen', () => {
    expect(names('atresplayer', 'DE')).toEqual(['Atres Player']);
    expect(names('RTVE', 'DE')).toEqual(['rtve']);
    expect(names('movistar plus', 'DE')).toEqual(['Movistar Plus+']);
  });

  it('findet kuratierte Dienste auch über ihre Anzeige', () => {
    expect(names('disney+', 'DE')).toEqual(['Disney Plus']);
    expect(names('paramount+', 'DE')).toEqual(['Paramount Plus']);
  });

  it('begrenzt die Trefferzahl', () => {
    expect(names('a', 'DE', 2)).toHaveLength(2);
  });
});

describe('providerLabel', () => {
  it('nimmt die Anzeige der kuratierten Dienste, sonst den Namen', () => {
    expect(providerLabel('Disney Plus')).toBe('Disney+');
    expect(providerLabel('Atres Player')).toBe('Atres Player');
  });
});

describe('providerCountries', () => {
  it('nennt Länder nur bei Diensten, die es an wenigen Orten gibt', () => {
    expect(providerCountries(DIRECTORY[0])).toEqual(['ES']);
    expect(providerCountries(DIRECTORY[1])).toEqual(['DE', 'FR', 'ES']);
    expect(providerCountries(DIRECTORY[3])).toEqual([]);
    expect(providerCountries(entry('Ohne', {}))).toEqual([]);
  });
});
