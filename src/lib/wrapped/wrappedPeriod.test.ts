import { describe, expect, it } from 'vitest';
import {
  countsForWrapped,
  liveWrappedLastDay,
  liveWrappedYear,
  resolveWrapped,
  upcomingWrappedYear,
  wrappedCutoff,
  wrappedEnd,
} from './wrappedPeriod';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

describe('Wrapped-Zeitraum', () => {
  it('läuft genau eine Woche, vom 6.12. bis einschließlich 12.12.', () => {
    expect(liveWrappedYear(at(2026, 12, 5, 23))).toBeNull();
    expect(liveWrappedYear(at(2026, 12, 6, 0))).toBe(2026);
    expect(liveWrappedYear(at(2026, 12, 12, 23))).toBe(2026);
    expect(liveWrappedYear(at(2026, 12, 13, 0))).toBeNull();
    expect(liveWrappedYear(at(2026, 12, 31, 23))).toBeNull();
    expect(liveWrappedYear(at(2027, 1, 1, 0))).toBeNull();
    expect(liveWrappedYear(at(2026, 11, 20))).toBeNull();
    expect(wrappedEnd(2026) - wrappedCutoff(2026)).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('läuft jedes Jahr zum selben Datum', () => {
    for (const year of [2027, 2028, 2030]) {
      expect(liveWrappedYear(at(year, 12, 5, 23))).toBeNull();
      expect(liveWrappedYear(at(year, 12, 6, 0))).toBe(year);
      expect(liveWrappedYear(at(year, 12, 12, 23))).toBe(year);
      expect(liveWrappedYear(at(year, 12, 13, 0))).toBeNull();
    }
  });

  it('nennt während der Woche den letzten Tag, sonst keinen', () => {
    expect(liveWrappedLastDay(at(2026, 12, 6, 0))).toEqual(new Date(2026, 11, 12));
    expect(liveWrappedLastDay(at(2026, 12, 12, 23))).toEqual(new Date(2026, 11, 12));
    expect(liveWrappedLastDay(at(2026, 12, 13, 0))).toBeNull();
    expect(liveWrappedLastDay(at(2026, 11, 20))).toBeNull();
  });

  it('kündigt nach Ablauf der Woche schon das nächste Jahr an', () => {
    expect(upcomingWrappedYear(at(2026, 11, 20))).toBe(2026);
    expect(upcomingWrappedYear(at(2026, 12, 12, 23))).toBe(2026);
    expect(upcomingWrappedYear(at(2026, 12, 13, 0))).toBe(2027);
    expect(upcomingWrappedYear(at(2027, 1, 1))).toBe(2027);
  });

  it('zählt bis einschließlich 5.12., danach nichts mehr', () => {
    expect(countsForWrapped(at(2026, 1, 1, 0).getTime(), 2026)).toBe(true);
    expect(countsForWrapped(at(2026, 12, 5, 23).getTime(), 2026)).toBe(true);
    expect(countsForWrapped(wrappedCutoff(2026), 2026)).toBe(false);
    expect(countsForWrapped(at(2026, 12, 24).getTime(), 2026)).toBe(false);
    expect(countsForWrapped(Number.NaN, 2026)).toBe(false);
  });
});

describe('resolveWrapped', () => {
  it('schaltet sich im Zeitraum von selbst ein, auch wenn der Schalter aus ist', () => {
    expect(resolveWrapped({ enabled: false, year: 2024 }, at(2026, 12, 10))).toEqual({
      enabled: true,
      year: 2026,
    });
    expect(resolveWrapped(null, at(2026, 12, 6, 0))).toEqual({ enabled: true, year: 2026 });
  });

  it('bleibt außerhalb des Zeitraums aus', () => {
    expect(resolveWrapped({ enabled: false, year: 2026 }, at(2026, 11, 16))).toEqual({
      enabled: false,
      year: 2026,
    });
    expect(resolveWrapped(null, at(2027, 1, 1))).toEqual({ enabled: false, year: 2027 });
  });

  it('ist nach der Woche wieder aus und nennt das nächste Jahr', () => {
    expect(resolveWrapped(null, at(2026, 12, 13, 0))).toEqual({ enabled: false, year: 2027 });
    expect(resolveWrapped({ enabled: false, year: 2026 }, at(2026, 12, 20))).toEqual({
      enabled: false,
      year: 2027,
    });
  });

  it('lässt sich nach der Woche per Schalter für das laufende Jahr verlängern', () => {
    expect(resolveWrapped({ enabled: true }, at(2026, 12, 20))).toEqual({
      enabled: true,
      year: 2026,
    });
  });

  it('lässt sich per Schalter vorziehen, mit dessen Jahr', () => {
    expect(resolveWrapped({ enabled: true, year: 2025 }, at(2026, 11, 16))).toEqual({
      enabled: true,
      year: 2025,
    });
    expect(resolveWrapped({ enabled: true }, at(2026, 11, 16))).toEqual({
      enabled: true,
      year: 2026,
    });
  });

  it('zeigt im Zeitraum immer das laufende Jahr, auch bei veraltetem Schalter-Jahr', () => {
    expect(resolveWrapped({ enabled: true, year: 2025 }, at(2026, 12, 10))).toEqual({
      enabled: true,
      year: 2026,
    });
  });

  it('hält mit der Notbremse auch im Zeitraum an', () => {
    expect(resolveWrapped({ paused: true }, at(2026, 12, 10))).toEqual({
      enabled: false,
      year: 2026,
    });
  });
});
