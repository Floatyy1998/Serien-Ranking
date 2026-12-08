import { providerMenuItems } from '../../config/menuItems';

export interface DirectoryProvider {
  name: string;
  id: number;
  logo: string;
  regions: Record<string, number>;
}

const LABELS = new Map(providerMenuItems.map((item) => [item.value, item.label]));

export const providerLabel = (name: string): string => LABELS.get(name) ?? name;

const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

const bestRank = (provider: DirectoryProvider): number => {
  const ranks = Object.values(provider.regions);
  return ranks.length ? Math.min(...ranks) : Number.MAX_SAFE_INTEGER;
};

export function searchDirectory(
  directory: DirectoryProvider[],
  query: string,
  region: string,
  limit = 8
): DirectoryProvider[] {
  const needle = fold(query);
  if (!needle) return [];
  const hits: { provider: DirectoryProvider; key: [number, number, number] }[] = [];
  for (const provider of directory) {
    const names = [fold(provider.name), fold(providerLabel(provider.name))];
    if (!names.some((name) => name.includes(needle))) continue;
    const local = region in provider.regions;
    hits.push({
      provider,
      key: [
        names.some((name) => name.startsWith(needle)) ? 0 : 1,
        local ? 0 : 1,
        local ? provider.regions[region] : bestRank(provider),
      ],
    });
  }
  return hits
    .sort(
      (a, b) =>
        a.key[0] - b.key[0] ||
        a.key[1] - b.key[1] ||
        a.key[2] - b.key[2] ||
        a.provider.name.localeCompare(b.provider.name)
    )
    .slice(0, limit)
    .map((hit) => hit.provider);
}

export function providerCountries(provider: DirectoryProvider, max = 3): string[] {
  const codes = Object.keys(provider.regions);
  return codes.length > 0 && codes.length <= max ? codes : [];
}
