// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WrappedNotification } from './WrappedNotification';

const navigateMock = vi.hoisted(() => vi.fn());
const cfg = vi.hoisted(() => ({ enabled: true, year: 2025, loading: false }));

vi.mock('react-router-dom', () => ({ useNavigate: () => navigateMock }));

vi.mock('../../../contexts/ThemeContext', async () => {
  const { defaultDynamicTheme } = await import('../../../theme/dynamicTheme');
  return { useTheme: () => ({ currentTheme: defaultDynamicTheme }) };
});

vi.mock('../../../hooks/wrapped/useWrappedConfig', () => ({
  useWrappedConfig: () => ({ enabled: cfg.enabled, year: cfg.year, loading: cfg.loading }),
}));

const setToday = (iso: string) => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(iso));
};

beforeEach(() => {
  setToday('2026-11-16T12:00:00');
  navigateMock.mockReset();
  cfg.enabled = true;
  cfg.year = 2025;
  cfg.loading = false;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('WrappedNotification', () => {
  it('renders nothing while loading', () => {
    cfg.loading = true;
    render(<WrappedNotification />);
    expect(screen.queryByText('Dein Wrapped ist da')).toBeNull();
  });

  it('renders nothing when disabled', () => {
    cfg.enabled = false;
    render(<WrappedNotification />);
    expect(screen.queryByText('Dein Wrapped ist da')).toBeNull();
  });

  it('renders the banner with the configured year when enabled', () => {
    render(<WrappedNotification />);
    expect(screen.getByText('Dein Wrapped ist da')).toBeInTheDocument();
    expect(screen.getByText('2025')).toBeInTheDocument();
  });

  it('zeigt außerhalb der Wrapped-Woche keinen Endtermin', () => {
    render(<WrappedNotification />);
    expect(screen.getByText('Entdecke deinen Jahresrückblick')).toBeInTheDocument();
    expect(screen.queryByText(/Nur /)).toBeNull();
  });

  it('nennt während der Wrapped-Woche den letzten Tag', () => {
    setToday('2026-12-08T12:00:00');
    cfg.year = 2026;
    render(<WrappedNotification />);
    expect(screen.getByText('Nur bis 12. Dezember')).toBeInTheDocument();
    expect(screen.queryByText('Entdecke deinen Jahresrückblick')).toBeNull();
    expect(screen.getByRole('button').getAttribute('aria-label')).toContain('Nur bis 12. Dezember');
  });

  it('sagt am letzten Tag „Nur noch heute“', () => {
    setToday('2026-12-12T20:00:00');
    cfg.year = 2026;
    render(<WrappedNotification />);
    expect(screen.getByText('Nur noch heute')).toBeInTheDocument();
  });

  it('navigates to /wrapped when clicked', () => {
    render(<WrappedNotification />);
    fireEvent.click(screen.getByRole('button', { name: /Wrapped/ }));
    expect(navigateMock).toHaveBeenCalledWith('/wrapped');
  });
});
