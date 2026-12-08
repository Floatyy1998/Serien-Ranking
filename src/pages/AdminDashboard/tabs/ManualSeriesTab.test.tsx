// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ManualSeriesDef, ManualSubmission } from '../../../types/ManualSeries';
import { ManualSeriesTab } from './ManualSeriesTab';

const api = vi.hoisted(() => ({
  fetchManualSeries: vi.fn(),
  adoptManualSeries: vi.fn(),
  saveManualSeries: vi.fn(),
  rejectManualSubmission: vi.fn(),
  releaseManualSeries: vi.fn(),
  deleteManualSeries: vi.fn(),
  uploadManualSeriesImage: vi.fn(),
  fetchStaticCatalogSeries: vi.fn(),
  showToast: vi.fn(),
  fetchProviderDirectory: vi.fn(),
}));

vi.mock('../../../services/catalog/manualSeries', () => ({
  fetchManualSeries: api.fetchManualSeries,
  adoptManualSeries: api.adoptManualSeries,
  saveManualSeries: api.saveManualSeries,
  rejectManualSubmission: api.rejectManualSubmission,
  releaseManualSeries: api.releaseManualSeries,
  deleteManualSeries: api.deleteManualSeries,
  uploadManualSeriesImage: api.uploadManualSeriesImage,
}));
vi.mock('../../../services/catalog/staticCatalog', () => ({
  fetchStaticCatalogSeries: api.fetchStaticCatalogSeries,
}));
vi.mock('../../../services/catalog/providerDirectory', () => ({
  fetchProviderDirectory: api.fetchProviderDirectory,
}));
vi.mock('../../../lib/interaction/toast', () => ({ showToast: api.showToast }));

const def = (over: Partial<ManualSeriesDef> = {}): ManualSeriesDef => ({
  title: 'Adrian vs. Falk',
  overview: '',
  poster: '',
  backdrop: '',
  genres: ['Reality'],
  providers: ['YouTube'],
  production: true,
  originalLanguage: 'de',
  originCountry: ['DE'],
  firstAirDate: '2026-11-22',
  origin: 'tmdb',
  updatedAt: 1_796_000_000_000,
  seasons: [
    { episodes: [{ id: 1, name: 'Eins', airDate: '2026-11-22', airTime: '', runtime: 50 }] },
  ],
  ...over,
});

const submission: ManualSubmission = {
  uid: 'nutzerAAAAAAAAAA1',
  id: '-Nvorschlag1',
  name: 'Lena',
  createdAt: 1_796_000_000_000,
  link: 'https://youtu.be/abc',
  note: 'Bitte aufnehmen',
  def: def({ title: 'Neues Format', origin: 'eigen' }),
};

beforeEach(() => {
  api.fetchManualSeries.mockResolvedValue({
    series: { '344136': def() },
    submissions: [submission],
  });
  api.fetchProviderDirectory.mockResolvedValue([
    { name: 'Atres Player', id: 62, logo: 'https://logo/atres.png', regions: { ES: 16 } },
  ]);
  api.fetchStaticCatalogSeries.mockResolvedValue({
    '1396': { title: 'Breaking Bad', poster: '', seasonCount: 5, episodeCount: 62 },
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ManualSeriesTab', () => {
  it('zeigt eigene Serien und offene Vorschläge', async () => {
    render(<ManualSeriesTab />);
    expect(await screen.findByText('Adrian vs. Falk')).toBeTruthy();
    expect(screen.getByText('Von TMDB übernommen')).toBeTruthy();
    expect(screen.getByText('Neues Format')).toBeTruthy();
    expect(screen.getByText('Zurück an TMDB')).toBeTruthy();
  });

  it('übernimmt eine Katalogserie erst nach der Rückfrage', async () => {
    api.adoptManualSeries.mockResolvedValue({ id: 1396, def: def({ title: 'Breaking Bad' }) });
    render(<ManualSeriesTab />);
    await screen.findByText('Adrian vs. Falk');
    fireEvent.change(screen.getByLabelText('Katalog-ID oder Titel'), {
      target: { value: '1396' },
    });
    fireEvent.click(await screen.findByText('Übernehmen'));
    expect(api.adoptManualSeries).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Wirklich übernehmen?'));
    await waitFor(() => expect(api.adoptManualSeries).toHaveBeenCalledWith(1396));
    expect(await screen.findByDisplayValue('Breaking Bad')).toBeTruthy();
  });

  it('lehnt einen Vorschlag mit Begründung ab', async () => {
    api.rejectManualSubmission.mockResolvedValue({ id: submission.id });
    render(<ManualSeriesTab />);
    await screen.findByText('Neues Format');
    fireEvent.click(screen.getByText('Ablehnen'));
    fireEvent.change(screen.getByLabelText('Begründung'), { target: { value: 'Gibt es schon' } });
    fireEvent.click(screen.getByText('Ablehnung senden'));
    await waitFor(() =>
      expect(api.rejectManualSubmission).toHaveBeenCalledWith(submission, 'Gibt es schon')
    );
    await waitFor(() => expect(screen.queryByText('Neues Format')).toBeNull());
  });

  it('gibt einen geprüften Vorschlag über den Editor frei', async () => {
    api.saveManualSeries.mockResolvedValue({
      id: 2_000_000_001,
      def: def({ title: 'Neues Format', origin: 'eigen' }),
    });
    render(<ManualSeriesTab />);
    await screen.findByText('Neues Format');
    fireEvent.click(screen.getByText('Prüfen'));
    expect(screen.getByText('Vorschlag von Lena')).toBeTruthy();
    fireEvent.click(screen.getByText('Freigeben'));
    await waitFor(() => expect(api.saveManualSeries).toHaveBeenCalledTimes(1));
    const [id, saved, ref] = api.saveManualSeries.mock.calls[0];
    expect(id).toBeNull();
    expect(saved.title).toBe('Neues Format');
    expect(ref).toEqual({ uid: submission.uid, id: submission.id, useImages: [] });
    expect(await screen.findByText('ID 2000000001')).toBeTruthy();
  });

  it('übernimmt eingereichte Bilder bei der Freigabe, abgewählte nicht', async () => {
    api.fetchManualSeries.mockResolvedValue({
      series: {},
      submissions: [
        {
          ...submission,
          images: {
            poster: 'data:image/jpeg;base64,AAAA',
            backdrop: 'data:image/jpeg;base64,BBBB',
          },
        },
      ],
    });
    api.saveManualSeries.mockResolvedValue({
      id: 2_000_000_001,
      def: def({ title: 'Neues Format', origin: 'eigen' }),
    });
    render(<ManualSeriesTab />);
    await screen.findByText('Neues Format');
    fireEvent.click(screen.getByText('Prüfen'));
    expect(screen.getAllByText(/Vom Einreicher hochgeladen/)).toHaveLength(2);
    fireEvent.click(screen.getAllByText('Nicht übernehmen')[1]);
    expect(screen.getAllByText(/Vom Einreicher hochgeladen/)).toHaveLength(1);
    fireEvent.click(screen.getByText('Freigeben'));
    await waitFor(() => expect(api.saveManualSeries).toHaveBeenCalledTimes(1));
    expect(api.saveManualSeries.mock.calls[0][2]).toEqual({
      uid: submission.uid,
      id: submission.id,
      useImages: ['poster'],
    });
  });

  it('speichert im Editor einen Dienst aus einem anderen Land', async () => {
    api.saveManualSeries.mockResolvedValue({ id: 344136, def: def() });
    render(<ManualSeriesTab />);
    await screen.findByText('Adrian vs. Falk');
    fireEvent.click(screen.getByText('Bearbeiten'));
    expect(screen.getByRole('button', { name: 'YouTube' }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    expect(screen.getByRole('button', { name: 'RTL+' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.change(screen.getByLabelText('Dienst aus einem anderen Land suchen'), {
      target: { value: 'atres' },
    });
    fireEvent.click(await screen.findByRole('button', { name: /Atres Player/ }));
    fireEvent.click(screen.getByText('Speichern'));
    await waitFor(() => expect(api.saveManualSeries).toHaveBeenCalledTimes(1));
    expect(api.saveManualSeries.mock.calls[0][1].providers).toEqual(['YouTube', 'Atres Player']);
  });

  it('speichert im Editor getauschte Folgen mit ihren IDs', async () => {
    const two = def({
      seasons: [
        {
          episodes: [
            { id: 1, name: 'Eins', airDate: '', airTime: '', runtime: 0 },
            { id: 2, name: 'Zwei', airDate: '', airTime: '', runtime: 0 },
          ],
        },
      ],
    });
    api.fetchManualSeries.mockResolvedValue({ series: { '344136': two }, submissions: [] });
    api.saveManualSeries.mockResolvedValue({ id: 344136, def: two });
    render(<ManualSeriesTab />);
    fireEvent.click(await screen.findByText('Bearbeiten'));
    expect((screen.getByText('Speichern') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getAllByTitle('Nach unten')[0]);
    fireEvent.click(screen.getByText('Speichern'));
    await waitFor(() => expect(api.saveManualSeries).toHaveBeenCalledTimes(1));
    const saved = api.saveManualSeries.mock.calls[0][1] as ManualSeriesDef;
    expect(saved.seasons[0].episodes.map((episode) => episode.id)).toEqual([2, 1]);
  });

  it('entfernt eine Folge mit einem Klick, holt sie zurück und löscht erst beim Speichern', async () => {
    const two = def({
      seasons: [
        {
          episodes: [
            { id: 1, name: 'Eins', airDate: '', airTime: '', runtime: 0 },
            { id: 2, name: 'Zwei', airDate: '', airTime: '', runtime: 0 },
            { id: 3, name: 'Drei', airDate: '', airTime: '', runtime: 0 },
          ],
        },
      ],
    });
    api.fetchManualSeries.mockResolvedValue({ series: { '344136': two }, submissions: [] });
    api.saveManualSeries.mockResolvedValue({ id: 344136, def: two });
    render(<ManualSeriesTab />);
    fireEvent.click(await screen.findByText('Bearbeiten'));

    fireEvent.click(screen.getByLabelText('Folge 2 entfernen'));
    expect(screen.queryByDisplayValue('Zwei')).toBeNull();
    expect(screen.getByText('1 Folge wird beim Speichern gelöscht')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Entfernen rückgängig/ }));
    expect(screen.getByDisplayValue('Zwei')).toBeTruthy();
    expect(
      screen
        .getAllByRole('textbox', { name: /Titel Folge/ })
        .map((input) => (input as HTMLInputElement).value)
    ).toEqual(['Eins', 'Zwei', 'Drei']);

    fireEvent.click(screen.getByLabelText('Folge 1 entfernen'));
    fireEvent.click(screen.getByLabelText('Folge 2 entfernen'));
    expect(api.saveManualSeries).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Speichern und 2 Folgen löschen'));
    expect(screen.getByText('2 Folgen endgültig löschen?')).toBeTruthy();
    expect(api.saveManualSeries).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Abbrechen'));
    expect(screen.queryByText('2 Folgen endgültig löschen?')).toBeNull();
    fireEvent.click(screen.getByText('Speichern und 2 Folgen löschen'));
    fireEvent.click(screen.getByText('Ja, endgültig löschen'));
    await waitFor(() => expect(api.saveManualSeries).toHaveBeenCalledTimes(1));
    const saved = api.saveManualSeries.mock.calls[0][1] as ManualSeriesDef;
    expect(saved.seasons[0].episodes.map((episode) => episode.id)).toEqual([2]);
  });

  it('verwirft ungespeicherte Änderungen erst nach der Rückfrage', async () => {
    const two = def({
      seasons: [
        {
          episodes: [
            { id: 1, name: 'Eins', airDate: '', airTime: '', runtime: 0 },
            { id: 2, name: 'Zwei', airDate: '', airTime: '', runtime: 0 },
          ],
        },
      ],
    });
    api.fetchManualSeries.mockResolvedValue({ series: { '344136': two }, submissions: [] });
    render(<ManualSeriesTab />);
    fireEvent.click(await screen.findByText('Bearbeiten'));
    expect(screen.getByText('Alles gespeichert')).toBeTruthy();
    expect(screen.queryByText('Verwerfen')).toBeNull();

    fireEvent.click(screen.getByLabelText('Folge 1 entfernen'));
    expect(screen.getByText('Ungespeicherte Änderungen')).toBeTruthy();
    fireEvent.click(screen.getByText('Verwerfen'));
    expect(screen.queryByDisplayValue('Eins')).toBeNull();
    fireEvent.click(screen.getByText('Wirklich verwerfen?'));
    expect(screen.getByDisplayValue('Eins')).toBeTruthy();
    expect(screen.getByText('Alles gespeichert')).toBeTruthy();
    expect(api.saveManualSeries).not.toHaveBeenCalled();
  });

  it('warnt beim Neuladen nur mit ungespeicherten Änderungen', async () => {
    render(<ManualSeriesTab />);
    fireEvent.click(await screen.findByText('Bearbeiten'));
    const leave = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(leave()).toBe(false);
    fireEvent.change(screen.getByDisplayValue('Eins'), { target: { value: 'Auftakt' } });
    expect(leave()).toBe(true);
  });

  it('löscht auch eine übernommene Serie, aber erst nach der Rückfrage', async () => {
    api.deleteManualSeries.mockResolvedValue({ id: 344136 });
    render(<ManualSeriesTab />);
    await screen.findByText('Adrian vs. Falk');
    fireEvent.click(screen.getByText('Löschen'));
    expect(api.deleteManualSeries).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Wirklich löschen?'));
    await waitFor(() => expect(api.deleteManualSeries).toHaveBeenCalledWith(344136));
    await waitFor(() => expect(screen.queryByText('Adrian vs. Falk')).toBeNull());
  });

  it('meldet einen Ladefehler mit Wiederholen', async () => {
    api.fetchManualSeries.mockRejectedValueOnce(new Error('HTTP 502'));
    render(<ManualSeriesTab />);
    expect(await screen.findByText('Liste nicht geladen')).toBeTruthy();
    fireEvent.click(screen.getByText('Erneut versuchen'));
    expect(await screen.findByText('Adrian vs. Falk')).toBeTruthy();
  });
});
