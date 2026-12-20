// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { XpBoostItem } from '../../services/pet/dailySpinService';
import { XpBoostHeaderButton } from './XpBoostHeaderButton';

vi.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    currentTheme: {
      primary: '#00d123',
      accent: '#8b5cf6',
      text: { primary: '#fff', secondary: '#eee', muted: '#999' },
      background: { default: '#000', surface: '#111', card: '#222' },
      border: { default: '#333' },
    },
  }),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { uid: 'u1' } }),
}));

vi.mock('firebase/compat/app', () => ({
  default: {
    database: () => ({
      ref: () => ({
        on: (_event: string, cb: (snap: { val: () => unknown }) => void) => {
          cb({ val: () => null });
          return cb;
        },
        off: () => {},
      }),
    }),
  },
}));
vi.mock('firebase/compat/database', () => ({}));

const inventory = vi.hoisted(() => ({ value: [] as XpBoostItem[] }));
vi.mock('../../services/pet/dailySpinService', () => ({
  getXpBoostInventory: vi.fn<() => Promise<XpBoostItem[]>>(() => Promise.resolve(inventory.value)),
  activateXpBoost: vi.fn<() => Promise<boolean>>(() => Promise.resolve(true)),
}));

const petItems = vi.hoisted(() => ({ bonusBox: 0 }));
vi.mock('../../hooks/pet/usePetItems', () => ({
  usePetItems: () => ({
    treat: 0,
    toy: 0,
    feast: 0,
    extraSpin: 0,
    streakPass: 0,
    elixir: 0,
    bonusBox: petItems.bonusBox,
  }),
}));
vi.mock('../../components/pet/MysteryBoxOverlay', () => ({
  MysteryBoxOverlay: ({ bonus }: { bonus?: boolean }) => (
    <div data-testid="box-overlay" data-bonus={String(!!bonus)} />
  ),
}));

afterEach(() => {
  cleanup();
  petItems.bonusBox = 0;
});

describe('XpBoostHeaderButton', () => {
  it('rendert den XP-Shield-Button', () => {
    render(<XpBoostHeaderButton />);
    expect(screen.getByText('XP')).toBeInTheDocument();
  });

  it('öffnet das Dropdown und zeigt den Empty-State', async () => {
    render(<XpBoostHeaderButton />);
    const button = screen.getByText('XP').closest('button');
    expect(button).not.toBeNull();
    fireEvent.click(button as HTMLButtonElement);
    await waitFor(() => expect(screen.getByText('XP Boosts')).toBeInTheDocument());
    expect(screen.getByText('Keine Boosts vorhanden.')).toBeInTheDocument();
  });

  it('sortiert Boosts nach Seltenheit und fasst gleiche zusammen', async () => {
    const boost = (multiplier: number, episodeCount: number): XpBoostItem => ({
      multiplier,
      episodeCount,
      source: 'daily_spin',
      wonAt: 0,
    });
    inventory.value = [boost(2, 5), boost(3, 10), boost(2, 2), boost(2, 5)];
    render(<XpBoostHeaderButton />);
    fireEvent.click(screen.getByText('XP').closest('button') as HTMLButtonElement);
    const titles = await screen.findAllByText(/x XP — \d+ Episoden/);
    expect(titles.map((el) => el.textContent)).toEqual([
      '3x XP — 10 Episoden',
      '2x XP — 5 Episoden',
      '2x XP — 2 Episoden',
    ]);
    expect(screen.getByText('Episch')).toBeInTheDocument();
    expect(screen.getByText('Ungewöhnlich')).toBeInTheDocument();
    expect(screen.getByText('Gewöhnlich')).toBeInTheDocument();
    expect(screen.getByText('×2')).toBeInTheDocument();
    inventory.value = [];
  });

  it('öffnet die Bonus-Box als Vollbild an document.body, nicht in der Kopfzeile', async () => {
    petItems.bonusBox = 1;
    const { container } = render(<XpBoostHeaderButton />);
    fireEvent.click(screen.getByText('XP').closest('button') as HTMLButtonElement);
    fireEvent.click(await screen.findByText('Bonus-Box'));

    const overlay = await screen.findByTestId('box-overlay');
    expect(overlay.dataset.bonus).toBe('true');
    expect(overlay.parentElement).toBe(document.body);
    expect(container.contains(overlay)).toBe(false);
  });
});
