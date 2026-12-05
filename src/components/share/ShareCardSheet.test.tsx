// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ShareCardSheet } from './ShareCardSheet';
import { exportNodeAsImage, shareOrDownload } from '../../services/share/shareCard';

// jsdom lacks matchMedia; BottomSheet -> useReducedMotion needs it.
beforeAll(() => {
  if (!window.matchMedia) {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }
});

vi.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    currentTheme: {
      primary: '#00d123',
      accent: '#8b5cf6',
      text: { primary: '#fff', secondary: '#eee', muted: '#999' },
      background: { default: '#000', surface: '#111' },
    },
  }),
}));

vi.mock('../../services/share/shareCard', () => ({
  exportNodeAsImage: vi.fn<() => Promise<Blob>>(() => Promise.resolve(new Blob(['x']))),
  shareOrDownload: vi.fn<() => Promise<void>>(() => Promise.resolve()),
  canCopyImage: () => false,
  canDownloadImage: () => true,
  copyImage: vi.fn<() => Promise<boolean>>(() => Promise.resolve(false)),
  downloadImage: vi.fn<() => void>(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const renderCard = (showImages: boolean) => <div>Karte {showImages ? 'mit' : 'ohne'} Bild</div>;

describe('ShareCardSheet', () => {
  it('renders nothing visible when closed', () => {
    render(
      <ShareCardSheet
        isOpen={false}
        onClose={vi.fn()}
        sheetTitle="Stats teilen"
        filename="stats.png"
        shareText="text"
        renderCard={renderCard}
      />
    );
    expect(screen.queryByText('Stats teilen')).not.toBeInTheDocument();
  });

  it('renders the sheet title, card and share button when open', async () => {
    render(
      <ShareCardSheet
        isOpen
        onClose={vi.fn()}
        sheetTitle="Stats teilen"
        filename="stats.png"
        shareText="text"
        renderCard={renderCard}
      />
    );
    expect(screen.getByText('Stats teilen')).toBeInTheDocument();
    expect(screen.getByText('Karte mit Bild')).toBeInTheDocument();
    expect(await screen.findByText('Teilen')).toBeInTheDocument();
  });

  it('erstellt das Bild beim Öffnen und reicht es beim Tipp ohne Wartezeit weiter', async () => {
    const blob = new Blob(['bild']);
    vi.mocked(exportNodeAsImage).mockResolvedValueOnce(blob);
    render(
      <ShareCardSheet
        isOpen
        onClose={vi.fn()}
        sheetTitle="Stats teilen"
        filename="stats.png"
        shareText="text"
        renderCard={renderCard}
      />
    );
    const button = screen.getByLabelText('Karte als Bild teilen');
    expect(button).toBeDisabled();
    expect(screen.getByText('Bild wird erstellt…')).toBeInTheDocument();

    await waitFor(() => expect(button).toBeEnabled());
    expect(vi.mocked(exportNodeAsImage)).toHaveBeenCalledTimes(1);

    fireEvent.click(button);
    expect(vi.mocked(shareOrDownload)).toHaveBeenCalledWith(blob, 'stats.png', 'text');
    expect(vi.mocked(exportNodeAsImage)).toHaveBeenCalledTimes(1);
  });

  it('ein Tipp vor dem fertigen Bild löst nichts aus', () => {
    render(
      <ShareCardSheet
        isOpen
        onClose={vi.fn()}
        sheetTitle="Stats teilen"
        filename="stats.png"
        shareText="text"
        renderCard={renderCard}
      />
    );
    fireEvent.click(screen.getByLabelText('Karte als Bild teilen'));
    expect(vi.mocked(shareOrDownload)).not.toHaveBeenCalled();
  });
});
