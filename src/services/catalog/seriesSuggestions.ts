import type { ManualImages, ManualSeriesDef, SeriesSuggestion } from '../../types/ManualSeries';
import { manualSeriesCall } from './manualSeries';

const BASE = '/manual-series';

export interface MySuggestions {
  submissions: SeriesSuggestion[];
  maxOpen: number;
}

export async function fetchMySuggestions(): Promise<MySuggestions> {
  const data = await manualSeriesCall<Partial<MySuggestions>>(`${BASE}/submissions`);
  return { submissions: data.submissions || [], maxOpen: data.maxOpen || 3 };
}

export const submitSuggestion = (
  def: ManualSeriesDef,
  link: string,
  note: string,
  images: ManualImages = {}
): Promise<{ id: string }> =>
  manualSeriesCall<{ id: string }>(`${BASE}/submit`, { def, link, note, images });
