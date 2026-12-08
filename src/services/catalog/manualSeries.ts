import { matchManualSeries, type ManualSearchHit } from '../../lib/series/manualSeries';
import type {
  ManualImageKind,
  ManualSeriesDef,
  ManualSubmission,
  ManualSubmissionRef,
} from '../../types/ManualSeries';
import { backendFetch } from '../api/backendApi';
import { fetchStaticCatalogSeries, refreshCatalogNow } from './staticCatalog';

const ADMIN_BASE = '/admin/manual-series';

interface SavedSeries {
  id: number;
  def: ManualSeriesDef;
}

export class ManualSeriesError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export async function manualSeriesCall<T>(path: string, body?: unknown): Promise<T> {
  const res = await backendFetch(
    path,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
    { quietStatuses: [400, 404, 409, 413, 429, 502] }
  );
  const data = (await res.json().catch(() => null)) as
    (T & { error?: string; code?: string }) | null;
  if (!res.ok || !data) {
    throw new ManualSeriesError(data?.error || `HTTP ${res.status}`, data?.code);
  }
  return data;
}

async function changed<T>(request: Promise<T>): Promise<T> {
  const result = await request;
  void refreshCatalogNow();
  return result;
}

export async function searchManualSeries(query: string): Promise<ManualSearchHit[]> {
  try {
    return matchManualSeries(await fetchStaticCatalogSeries(), query);
  } catch {
    return [];
  }
}

export interface ManualSeriesOverview {
  series: Record<string, ManualSeriesDef>;
  submissions: ManualSubmission[];
}

export async function fetchManualSeries(): Promise<ManualSeriesOverview> {
  const data = await manualSeriesCall<Partial<ManualSeriesOverview>>(ADMIN_BASE);
  return { series: data.series || {}, submissions: data.submissions || [] };
}

export const adoptManualSeries = (id: number): Promise<SavedSeries> =>
  changed(manualSeriesCall<SavedSeries>(`${ADMIN_BASE}/adopt`, { id }));

export const saveManualSeries = (
  id: number | null,
  def: ManualSeriesDef,
  submission?: ManualSubmissionRef
): Promise<SavedSeries> =>
  changed(
    manualSeriesCall<SavedSeries>(
      `${ADMIN_BASE}/save`,
      id ? { id, def } : submission ? { def, submission } : { def }
    )
  );

export const rejectManualSubmission = (
  submission: ManualSubmissionRef,
  reason: string
): Promise<{ id: string }> =>
  manualSeriesCall<{ id: string }>(`${ADMIN_BASE}/reject`, {
    uid: submission.uid,
    id: submission.id,
    reason,
  });

export const releaseManualSeries = (id: number): Promise<{ id: number }> =>
  changed(manualSeriesCall<{ id: number }>(`${ADMIN_BASE}/release`, { id }));

export const deleteManualSeries = (id: number): Promise<{ id: number }> =>
  changed(manualSeriesCall<{ id: number }>(`${ADMIN_BASE}/delete`, { id }));

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Datei nicht lesbar'));
    reader.readAsDataURL(file);
  });

export async function uploadManualSeriesImage(
  id: number | null,
  kind: ManualImageKind,
  source: File | string
): Promise<string> {
  const payload =
    typeof source === 'string' ? { url: source } : { data: await readAsDataUrl(source) };
  const result = await manualSeriesCall<{ url: string }>(`${ADMIN_BASE}/image`, {
    id: id ?? 0,
    kind,
    ...payload,
  });
  return result.url;
}
