// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SuggestSeriesPage } from './SuggestSeriesPage';

const api = vi.hoisted(() => ({
  fetchMySuggestions: vi.fn(),
  submitSuggestion: vi.fn(),
  prepareSuggestionImage: vi.fn(),
  showToast: vi.fn(),
  fetchProviderDirectory: vi.fn(),
}));

vi.mock('../../services/catalog/seriesSuggestions', () => ({
  fetchMySuggestions: api.fetchMySuggestions,
  submitSuggestion: api.submitSuggestion,
}));
vi.mock('../../services/catalog/manualSeries', () => ({
  ManualSeriesError: class ManualSeriesError extends Error {
    code?: string;
  },
}));
vi.mock('../../services/catalog/providerDirectory', () => ({
  fetchProviderDirectory: api.fetchProviderDirectory,
}));
vi.mock('../../lib/interaction/toast', () => ({ showToast: api.showToast }));
vi.mock('../../components/ui', () => ({
  PageLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  BackButton: () => null,
}));
vi.mock('../../lib/image/suggestionImage', () => ({
  SUGGESTION_IMAGE_ACCEPT: 'image/jpeg',
  prepareSuggestionImage: api.prepareSuggestionImage,
  suggestionImageProblem: () => 'type',
}));
vi.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({ currentTheme: { primary: '#fff' } }),
}));

const renderPage = (path = '/suggest-series') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SuggestSeriesPage />
    </MemoryRouter>
  );

beforeEach(() => {
  api.fetchMySuggestions.mockResolvedValue({ submissions: [], maxOpen: 3 });
  api.fetchProviderDirectory.mockResolvedValue([
    { name: 'Atres Player', id: 62, logo: 'https://logo/atres.png', regions: { ES: 16 } },
    { name: 'YouTube', id: 192, logo: 'https://logo/youtube.png', regions: { DE: 13 } },
  ]);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SuggestSeriesPage', () => {
  it('sagt deutlich, dass nur Webserien hierher gehören', () => {
    renderPage();
    expect(screen.getByText('Webserie vorschlagen')).toBeTruthy();
    expect(screen.getByRole('note').textContent).toContain('Nur Webserien');
    expect(screen.getByRole('note').textContent).toContain('Netflix');
  });

  it('übernimmt den Suchbegriff als Titel', () => {
    renderPage('/suggest-series?title=Flieg%20mich%20Baby');
    expect(screen.getByDisplayValue('Flieg mich Baby')).toBeTruthy();
  });

  it('sendet nichts ohne gültigen Link', () => {
    renderPage('/suggest-series?title=Format');
    fireEvent.click(screen.getByText('Vorschlag senden'));
    expect(api.submitSuggestion).not.toHaveBeenCalled();
    expect(api.showToast).toHaveBeenCalledWith('Bitte gib einen gültigen Link an.', 4000, 'error');
  });

  it('sendet Titel, Link und Folgen und setzt YouTube als Anbieter', async () => {
    api.submitSuggestion.mockResolvedValue({ id: 'x' });
    renderPage('/suggest-series?title=Format');
    fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/playlist?list=…'), {
      target: { value: 'youtube.com/playlist?list=PL1' },
    });
    fireEvent.change(screen.getByLabelText('Titel der Folge 1'), { target: { value: 'Pilot' } });
    fireEvent.change(screen.getByLabelText('Länge in Minuten 1'), { target: { value: '42' } });
    fireEvent.click(screen.getByText('Folge hinzufügen'));
    fireEvent.click(screen.getByText('Vorschlag senden'));
    await waitFor(() => expect(api.submitSuggestion).toHaveBeenCalledTimes(1));
    const [def, link, note, images] = api.submitSuggestion.mock.calls[0];
    expect(link).toBe('https://youtube.com/playlist?list=PL1');
    expect(note).toBe('');
    expect(images).toEqual({});
    expect(def.title).toBe('Format');
    expect(def.providers).toEqual(['YouTube']);
    expect(def.seasons[0].episodes).toEqual([
      { name: 'Pilot', airDate: '', airTime: '', runtime: 42 },
      { name: '', airDate: '', airTime: '', runtime: 0 },
    ]);
    await waitFor(() => expect(api.fetchMySuggestions).toHaveBeenCalledTimes(2));
  });

  it('lässt einen Dienst aus einem anderen Land wählen und YouTube abwählen', async () => {
    api.submitSuggestion.mockResolvedValue({ id: 'x' });
    renderPage('/suggest-series?title=Formato');
    const youtube = screen.getByRole('button', { name: 'YouTube' });
    expect(youtube.getAttribute('aria-pressed')).toBe('false');
    fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/playlist?list=…'), {
      target: { value: 'https://youtu.be/abc' },
    });
    expect(youtube.getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByLabelText('Anderen Dienst suchen'), {
      target: { value: 'atres' },
    });
    fireEvent.click(await screen.findByRole('button', { name: /Atres Player/ }));
    fireEvent.click(youtube);
    fireEvent.click(screen.getByText('Vorschlag senden'));
    await waitFor(() => expect(api.submitSuggestion).toHaveBeenCalledTimes(1));
    expect(api.submitSuggestion.mock.calls[0][0].providers).toEqual(['Atres Player']);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'YouTube' }).getAttribute('aria-pressed')).toBe(
        'false'
      )
    );
    expect(screen.queryByRole('button', { name: 'Atres Player' })).toBeNull();
  });

  it('schickt Uhrzeit nur mit Datum und übernimmt sie für die nächste Folge', async () => {
    api.submitSuggestion.mockResolvedValue({ id: 'x' });
    renderPage('/suggest-series?title=Format');
    fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/playlist?list=…'), {
      target: { value: 'https://youtu.be/abc' },
    });
    fireEvent.change(screen.getByLabelText('Erscheinungsdatum 1'), {
      target: { value: '2026-12-13' },
    });
    fireEvent.change(screen.getByLabelText('Uhrzeit 1'), { target: { value: '17:00' } });
    fireEvent.click(screen.getByText('Folge hinzufügen'));
    expect((screen.getByLabelText('Uhrzeit 2') as HTMLInputElement).value).toBe('17:00');
    fireEvent.click(screen.getByText('Vorschlag senden'));
    await waitFor(() => expect(api.submitSuggestion).toHaveBeenCalledTimes(1));
    expect(api.submitSuggestion.mock.calls[0][0].seasons[0].episodes).toEqual([
      { name: '', airDate: '2026-12-13', airTime: '17:00', runtime: 0 },
      { name: '', airDate: '', airTime: '', runtime: 0 },
    ]);
  });

  it('nimmt Poster und Hintergrundbild an und sendet sie mit', async () => {
    api.submitSuggestion.mockResolvedValue({ id: 'x' });
    api.prepareSuggestionImage.mockImplementation(
      async (_file: File, kind: string) => `data:image/jpeg;base64,${kind}`
    );
    const { container } = renderPage('/suggest-series?title=Format');
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'bild.jpg', { type: 'image/jpeg' });
    fireEvent.click(screen.getByText('Poster hinzufügen'));
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText('Poster ändern')).toBeTruthy();
    fireEvent.click(screen.getByText('Hintergrundbild hinzufügen'));
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText('Hintergrundbild entfernen')).toBeTruthy();
    fireEvent.click(screen.getByText('Poster entfernen'));
    expect(screen.getByText('Poster hinzufügen')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/playlist?list=…'), {
      target: { value: 'https://youtu.be/abc' },
    });
    fireEvent.click(screen.getByText('Vorschlag senden'));
    await waitFor(() => expect(api.submitSuggestion).toHaveBeenCalledTimes(1));
    expect(api.submitSuggestion.mock.calls[0][3]).toEqual({
      backdrop: 'data:image/jpeg;base64,backdrop',
    });
  });

  it('zeigt eigene Vorschläge mit Status, löschen können Nutzer nichts', async () => {
    api.fetchMySuggestions.mockResolvedValue({
      maxOpen: 3,
      submissions: [
        { id: 'a', status: 'pending', title: 'Offen', createdAt: 1, seriesId: null, reason: '' },
        {
          id: 'b',
          status: 'rejected',
          title: 'Nein',
          createdAt: 1,
          seriesId: null,
          reason: 'Doppelt',
        },
        {
          id: 'c',
          status: 'approved',
          title: 'Ja',
          createdAt: 1,
          seriesId: 2000000001,
          reason: '',
        },
      ],
    });
    renderPage();
    expect(await screen.findByText('Wartet auf Prüfung')).toBeTruthy();
    expect(screen.getByText(/Grund: Doppelt/)).toBeTruthy();
    expect(screen.getByText('Zur Serie')).toBeTruthy();
    expect(screen.queryByText('Zurückziehen')).toBeNull();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).not.toContain(
      'Löschen'
    );
  });

  it('sperrt das Formular bei zu vielen offenen Vorschlägen', async () => {
    api.fetchMySuggestions.mockResolvedValue({
      maxOpen: 1,
      submissions: [
        { id: 'a', status: 'pending', title: 'Offen', createdAt: 1, seriesId: null, reason: '' },
      ],
    });
    renderPage();
    expect(await screen.findByText(/Du hast schon 1 offene Vorschläge/)).toBeTruthy();
    expect(screen.queryByText('Vorschlag senden')).toBeNull();
  });
});
