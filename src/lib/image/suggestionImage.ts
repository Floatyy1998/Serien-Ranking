import type { ManualImageKind } from '../../types/ManualSeries';
import { drawToCanvas, loadDimensions } from './imageCompress';

export const SUGGESTION_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const SUGGESTION_IMAGE_ACCEPT = SUGGESTION_IMAGE_TYPES.join(',');

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const MAX_RESULT_BYTES = 1.9 * 1024 * 1024;
const MAX_EDGE: Record<ManualImageKind, number> = { poster: 1500, backdrop: 1920 };
const QUALITY_STEPS = [0.88, 0.8, 0.7];

export type SuggestionImageProblem = 'type' | 'size' | 'read';

export const dataUrlBytes = (dataUrl: string): number => {
  const body = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
};

const fail = (problem: SuggestionImageProblem): Error => new Error(problem);

export const suggestionImageProblem = (error: unknown): SuggestionImageProblem => {
  const message = error instanceof Error ? error.message : '';
  return message === 'type' || message === 'size' ? message : 'read';
};

export async function prepareSuggestionImage(file: File, kind: ManualImageKind): Promise<string> {
  if (!SUGGESTION_IMAGE_TYPES.includes(file.type)) throw fail('type');
  if (file.size > MAX_SOURCE_BYTES) throw fail('size');
  let canvas: HTMLCanvasElement;
  try {
    const { width, height } = await loadDimensions(file);
    const scale = Math.min(1, MAX_EDGE[kind] / Math.max(width, height));
    canvas = await drawToCanvas(
      file,
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale))
    );
  } catch {
    throw fail('read');
  }
  for (const quality of QUALITY_STEPS) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.startsWith('data:image/jpeg') && dataUrlBytes(dataUrl) <= MAX_RESULT_BYTES) {
      return dataUrl;
    }
  }
  throw fail('size');
}
