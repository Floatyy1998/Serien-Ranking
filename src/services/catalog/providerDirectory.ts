import type { DirectoryProvider } from '../../lib/provider/providerDirectory';
import { CATALOG_BACKEND } from './catalogClient';

let pending: Promise<DirectoryProvider[]> | null = null;

const dayStamp = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');

async function load(): Promise<DirectoryProvider[]> {
  const res = await fetch(`${CATALOG_BACKEND}/catalog/provider-directory.json?v=${dayStamp()}`, {
    credentials: 'omit',
  });
  if (!res.ok) throw new Error(`provider directory ${res.status}`);
  const data = (await res.json()) as { providers?: Partial<DirectoryProvider>[] };
  return (data.providers || [])
    .filter((entry) => typeof entry?.name === 'string' && typeof entry.logo === 'string')
    .map((entry) => ({
      name: entry.name as string,
      id: Number(entry.id) || 0,
      logo: entry.logo as string,
      regions: entry.regions && typeof entry.regions === 'object' ? entry.regions : {},
    }));
}

export function fetchProviderDirectory(): Promise<DirectoryProvider[]> {
  if (!pending) {
    const request = load().catch(() => {
      if (pending === request) pending = null;
      return [] as DirectoryProvider[];
    });
    pending = request;
  }
  return pending;
}

export function clearProviderDirectoryCache(): void {
  pending = null;
}
