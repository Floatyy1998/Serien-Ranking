// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProviderPicker } from './ProviderPicker';

const api = vi.hoisted(() => ({ fetchProviderDirectory: vi.fn() }));

vi.mock('../../services/catalog/providerDirectory', () => ({
  fetchProviderDirectory: api.fetchProviderDirectory,
}));

const DIRECTORY = [
  { name: 'Atres Player', id: 62, logo: 'https://logo/atres.png', regions: { ES: 16 } },
  {
    name: 'Disney Plus',
    id: 337,
    logo: 'https://logo/disney.png',
    regions: { DE: 4, ES: 4, US: 3, FR: 4 },
  },
  { name: 'YouTube', id: 192, logo: 'https://logo/youtube.png', regions: { DE: 13 } },
];

const changes = vi.fn();

function Harness({ start = [] as string[], max }: { start?: string[]; max?: number }) {
  const [value, setValue] = useState(start);
  return (
    <ProviderPicker
      value={value}
      onChange={(next) => {
        changes(next);
        setValue(next);
      }}
      quick={['YouTube']}
      max={max}
      chipClass="chip"
      chipOnClass="chip--on"
      inputClass="input"
      searchLabel="Dienst suchen"
      emptyLabel="Kein Dienst gefunden."
    />
  );
}

beforeEach(() => {
  api.fetchProviderDirectory.mockResolvedValue(DIRECTORY);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ProviderPicker', () => {
  it('schaltet die festen Dienste an und aus', () => {
    render(<Harness />);
    const chip = screen.getByRole('button', { name: 'YouTube' });
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(chip);
    expect(changes).toHaveBeenLastCalledWith(['YouTube']);
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(chip);
    expect(changes).toHaveBeenLastCalledWith([]);
  });

  it('findet einen Dienst aus einem anderen Land, nennt das Land und übernimmt ihn', async () => {
    render(<Harness start={['YouTube']} />);
    fireEvent.change(screen.getByLabelText('Dienst suchen'), { target: { value: 'atres' } });
    const hit = await screen.findByRole('button', { name: /Atres Player/ });
    expect(hit.textContent).toContain('Spanien');
    fireEvent.click(hit);
    expect(changes).toHaveBeenLastCalledWith(['YouTube', 'Atres Player']);
    expect((screen.getByLabelText('Dienst suchen') as HTMLInputElement).value).toBe('');
    const chip = screen.getByRole('button', { name: 'Atres Player' });
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    expect(chip.querySelector('img')?.getAttribute('src')).toBe('https://logo/atres.png');
  });

  it('zeigt gewählte Dienste nicht noch einmal als Treffer und meldet leere Suchen', async () => {
    render(<Harness start={['Atres Player']} />);
    fireEvent.change(screen.getByLabelText('Dienst suchen'), { target: { value: 'atres' } });
    expect(await screen.findByText('Kein Dienst gefunden.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Dienst suchen'), { target: { value: 'disney' } });
    expect(await screen.findByRole('button', { name: 'Disney+' })).toBeTruthy();
    expect(screen.queryByText('Kein Dienst gefunden.')).toBeNull();
  });

  it('nimmt nicht mehr Dienste an als erlaubt', () => {
    render(<Harness start={['Atres Player']} max={1} />);
    expect((screen.getByRole('button', { name: 'YouTube' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect((screen.getByLabelText('Dienst suchen') as HTMLInputElement).disabled).toBe(true);
  });

  it('zeigt gewählte Dienste auch, wenn das Verzeichnis nicht lädt', async () => {
    api.fetchProviderDirectory.mockResolvedValue([]);
    render(<Harness start={['Atres Player']} />);
    expect(screen.getByRole('button', { name: 'Atres Player' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Dienst suchen'), { target: { value: 'x' } });
    expect(await screen.findByText('Kein Dienst gefunden.')).toBeTruthy();
  });
});
