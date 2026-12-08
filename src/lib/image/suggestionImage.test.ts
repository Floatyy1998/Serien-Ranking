import { describe, expect, it } from 'vitest';
import { dataUrlBytes, suggestionImageProblem } from './suggestionImage';

describe('suggestionImage', () => {
  it('rechnet die Bytes einer Data-URL aus', () => {
    expect(dataUrlBytes('data:image/jpeg;base64,QUJD')).toBe(3);
    expect(dataUrlBytes('data:image/jpeg;base64,QUI=')).toBe(2);
    expect(dataUrlBytes('data:image/jpeg;base64,QQ==')).toBe(1);
    expect(dataUrlBytes('data:image/jpeg;base64,')).toBe(0);
  });

  it('ordnet unbekannte Fehler dem Lesen zu', () => {
    expect(suggestionImageProblem(new Error('type'))).toBe('type');
    expect(suggestionImageProblem(new Error('size'))).toBe('size');
    expect(suggestionImageProblem(new Error('kaputt'))).toBe('read');
    expect(suggestionImageProblem(null)).toBe('read');
  });
});
