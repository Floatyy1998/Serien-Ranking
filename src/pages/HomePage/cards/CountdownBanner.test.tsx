// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CountdownBanner } from './CountdownBanner';

vi.mock('../../../contexts/ThemeContext', async () => {
  const { defaultDynamicTheme } = await import('../../../theme/dynamicTheme');
  return { useTheme: () => ({ currentTheme: defaultDynamicTheme }) };
});

vi.mock('../../../hooks/platform/useDeviceType', () => ({
  useDeviceType: () => ({ isMobile: true, isDesktop: false }),
}));

const baseCountdown = { title: 'Test Show', daysUntil: 3, seasonNumber: 2 };

afterEach(cleanup);

describe('CountdownBanner', () => {
  it('renders the countdown title, label and days remaining', () => {
    render(<CountdownBanner countdown={baseCountdown} totalCount={1} navigate={vi.fn()} />);
    expect(screen.getByText('Test Show')).toBeInTheDocument();
    expect(screen.getByText('Countdown')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText(/Staffel 2/)).toBeInTheDocument();
  });

  it('zeigt bei einem Film die Start-Art statt einer Staffel', () => {
    render(
      <CountdownBanner
        countdown={{ title: 'Dune', daysUntil: 3, release: 'cinema' }}
        totalCount={1}
        navigate={vi.fn()}
      />
    );
    expect(screen.getByText(/Kinostart/)).toBeInTheDocument();
    expect(screen.queryByText(/Staffel/)).toBeNull();
    expect(screen.getByRole('button')).toHaveAccessibleName(
      'Countdown: Dune, Kinostart in 3 Tagen'
    );
  });

  it('shows the "Heute" state when daysUntil is 0', () => {
    render(
      <CountdownBanner
        countdown={{ ...baseCountdown, daysUntil: 0 }}
        totalCount={1}
        navigate={vi.fn()}
      />
    );
    expect(screen.getByText('Heute')).toBeInTheDocument();
  });

  it('zeigt einen gestarteten Titel als „Gerade gestartet“', () => {
    render(
      <CountdownBanner
        countdown={{ ...baseCountdown, daysUntil: -3 }}
        totalCount={2}
        navigate={vi.fn()}
      />
    );
    expect(screen.getByText('Gerade gestartet')).toBeInTheDocument();
    expect(screen.queryByText('Countdown')).toBeNull();
    expect(screen.getByText(/seit 3 Tagen/)).toBeInTheDocument();
    expect(screen.getByText('Tage her')).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('zeigt „Gestern“ bei einem Start vor einem Tag und öffnet den Reiter', () => {
    const navigate = vi.fn();
    render(
      <CountdownBanner
        countdown={{ ...baseCountdown, daysUntil: -1 }}
        totalCount={1}
        navigate={navigate}
      />
    );
    expect(screen.getByText('Gestern')).toBeInTheDocument();
    expect(screen.getByText(/seit gestern/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Gerade gestartet'));
    expect(navigate).toHaveBeenCalledWith('/countdowns?tab=recent');
  });

  it('shows a +N badge when totalCount is greater than 1', () => {
    render(<CountdownBanner countdown={baseCountdown} totalCount={3} navigate={vi.fn()} />);
    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it('calls navigate with /countdowns when clicked', () => {
    const navigate = vi.fn();
    render(<CountdownBanner countdown={baseCountdown} totalCount={1} navigate={navigate} />);
    fireEvent.click(screen.getByText('Countdown'));
    expect(navigate).toHaveBeenCalledWith('/countdowns');
  });
});
