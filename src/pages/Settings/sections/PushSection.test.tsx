// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('@mui/icons-material', () => ({
  CasinoOutlined: () => null,
  LiveTvOutlined: () => null,
  LocalFireDepartmentOutlined: () => null,
  NewReleasesOutlined: () => null,
  NotificationsActive: () => null,
  PetsOutlined: () => null,
  PhoneIphone: () => null,
  TodayOutlined: () => null,
}));
vi.mock('@mui/icons-material/ChevronRightRounded', () => ({ default: () => null }));

const { pushAvailableMock, pushEnabledMock, enablePushMock, disablePushMock } = vi.hoisted(() => ({
  pushAvailableMock: vi.fn(() => true),
  pushEnabledMock: vi.fn(() => true),
  enablePushMock: vi.fn(async () => true),
  disablePushMock: vi.fn(async () => {}),
}));

vi.mock('../../../services/notifications/pushNotifications', () => ({
  isNativePushAvailable: pushAvailableMock,
  isNativePushEnabled: pushEnabledMock,
  enableNativePush: enablePushMock,
  disableNativePush: disablePushMock,
}));

const { getKindsMock, setKindMock, authUser } = vi.hoisted(() => ({
  getKindsMock: vi.fn(async () => ({
    digest: false,
    season: true,
    provider: true,
    reward: true,
    pet: true,
    streak: true,
  })),
  setKindMock: vi.fn(async () => {}),
  authUser: { uid: 'u1' },
}));

vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ user: authUser }) }));

vi.mock('../../../lib/settings/notificationSettings', () => ({
  PUSH_KINDS: ['digest', 'season', 'provider', 'reward', 'pet', 'streak'],
  getPushKindSettings: getKindsMock,
  setPushKindEnabled: setKindMock,
}));

import { PushSection } from './PushSection';

beforeEach(() => {
  setKindMock.mockClear();
  setKindMock.mockImplementation(async () => {});
  enablePushMock.mockClear();
  disablePushMock.mockClear();
  pushAvailableMock.mockReturnValue(true);
  pushEnabledMock.mockReturnValue(true);
});
afterEach(() => cleanup());

describe('PushSection', () => {
  it('zeigt im Browser die Auswahl ohne Geräte-Schalter', async () => {
    pushAvailableMock.mockReturnValue(false);
    pushEnabledMock.mockReturnValue(false);
    render(<PushSection />);
    expect(screen.queryByLabelText('Push-Benachrichtigungen')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Neue Anbieter')).not.toBeDisabled());
    fireEvent.click(screen.getByLabelText('Neue Folgen heute'));
    await waitFor(() => expect(setKindMock).toHaveBeenCalledWith('u1', 'digest', true));
  });

  it('schaltet Push für das Gerät ein', async () => {
    pushEnabledMock.mockReturnValue(false);
    render(<PushSection />);
    fireEvent.click(screen.getByLabelText('Push-Benachrichtigungen'));
    await waitFor(() => expect(enablePushMock).toHaveBeenCalledWith('u1'));
  });

  it('zeigt die gespeicherte Auswahl je Push-Art', async () => {
    render(<PushSection />);
    await waitFor(() => expect(screen.getByLabelText('Neue Anbieter')).not.toBeDisabled());
    expect(screen.getByLabelText('Neue Folgen heute')).not.toBeChecked();
    expect(screen.getByLabelText('Neue Anbieter')).toBeChecked();
    expect(screen.getByLabelText('Glücksrad und Mystery Box')).toBeChecked();
  });

  it('speichert eine abgewählte Push-Art', async () => {
    render(<PushSection />);
    await waitFor(() => expect(screen.getByLabelText('Neue Anbieter')).not.toBeDisabled());
    fireEvent.click(screen.getByLabelText('Neue Anbieter'));
    await waitFor(() => expect(setKindMock).toHaveBeenCalledWith('u1', 'provider', false));
    expect(screen.getByLabelText('Neue Anbieter')).not.toBeChecked();
  });

  it('nimmt die Auswahl zurück, wenn das Speichern scheitert', async () => {
    setKindMock.mockImplementation(async () => {
      throw new Error('offline');
    });
    render(<PushSection />);
    await waitFor(() => expect(screen.getByLabelText('Neue Anbieter')).not.toBeDisabled());
    fireEvent.click(screen.getByLabelText('Neue Anbieter'));
    await waitFor(() => expect(setKindMock).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByLabelText('Neue Anbieter')).toBeChecked());
  });

  it('sperrt die Auswahl, solange Push auf dem Gerät aus ist', async () => {
    pushEnabledMock.mockReturnValue(false);
    render(<PushSection />);
    await waitFor(() => expect(getKindsMock).toHaveBeenCalled());
    expect(screen.getByLabelText('Neue Staffeln')).toBeDisabled();
  });
});
