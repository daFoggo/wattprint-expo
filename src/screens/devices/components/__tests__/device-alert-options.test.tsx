import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { createWatch, setDeviceEvent } from '@/features/alerts/api';
import type { DeviceDetail } from '@/features/devices/schemas';
import type { Home } from '@/features/household/schemas';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { DeviceAlertOptions } from '@/screens/devices/components/device-alert-options';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { useSnackbarStore } from '@/stores/snackbar-store';
import { sampleDetail } from '@/test/fixtures/device-screen';
import { dailyHome, home } from '@/test/fixtures/household';
import { renderWithProviders } from '@/test/render';

jest.mock('@/features/alerts/api', () => ({
  createWatch: jest.fn(),
  setDeviceEvent: jest.fn(),
}));

const createWatchMock = jest.mocked(createWatch);
const saveMock = jest.mocked(setDeviceEvent);

const liveDevice: DeviceDetail = { ...sampleDetail, id: 'ac', name: 'AC' };
const watchResponse = {
  id: 'w1',
  metric: 'device_run_min' as const,
  deviceId: 'ac',
  op: 'gt' as const,
  label: 'AC runs too long',
  threshold: 92,
  unit: 'min' as const,
  repeat: true,
  status: 'active' as const,
  lastValue: null,
  lastCheckedAt: null,
  firedAt: null,
  endsAt: Date.parse('2026-12-17T00:00:00Z'),
  createdAt: undefined,
};

beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  createWatchMock.mockReset();
  saveMock.mockReset();
  usePushPromptStore.getState().reset();
  useSnackbarStore.getState().hide();
});

afterEach(() => {
  jest.restoreAllMocks();
  useSnackbarStore.getState().hide();
});

test('a tap shows at once and the other switch stays usable while it saves', async () => {
  let finish!: () => void;
  saveMock.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)));
  saveMock.mockImplementation(() => new Promise(() => {}));
  await renderWithProviders(
    <DeviceAlertOptions
      home={{ id: 'home', detail: 'hourly' } as Home}
      device={{ ...liveDevice, days: [] }}
      watches={[]}
      price={null}
      onClose={jest.fn()}
    />,
  );
  const on = () => screen.getByRole('switch', { name: i18n.t('alerts.device.on') });
  const off = () => screen.getByRole('switch', { name: i18n.t('alerts.device.off') });

  await fireEvent.press(on());
  await waitFor(() => expect(on().props.accessibilityState.checked).toBe(true));
  expect(off().props.accessibilityState.disabled).toBe(false);
  await fireEvent.press(off());
  await fireEvent.press(on());
  await waitFor(() => expect(on().props.accessibilityState.checked).toBe(false));
  await act(async () => finish());
  await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(2));
  expect(off().props.accessibilityState.checked).toBe(true);
});

test('configures and saves a live device threshold alert entirely inside the sheet', async () => {
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-10T01:00:00Z'));
  createWatchMock.mockResolvedValueOnce(watchResponse);
  const onClose = jest.fn();

  await renderWithProviders(
    <DeviceAlertOptions
      home={home}
      device={liveDevice}
      watches={[]}
      price={3000}
      onClose={onClose}
    />,
  );

  expect(screen.getByRole('switch', { name: 'Alert when it turns on' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'A device runs too long' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'A device draws too much power' })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'A device’s daily usage goes over' }),
  ).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'A device runs too long' }));

  expect(screen.getByRole('header', { name: 'A device runs too long' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Go back' })).toBeOnTheScreen();
  expect(screen.getByText('90 minutes')).toBeOnTheScreen();
  expect(screen.getByText('This month, this would have alerted 1 times.')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Increase threshold' }));
  expect(screen.getByText('92 minutes')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: /Until/i }));
  expect(screen.getByRole('header', { name: 'Until' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: '7 days' }));

  expect(screen.getByRole('button', { name: 'Until, 7 days' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));

  await waitFor(() => expect(createWatchMock).toHaveBeenCalledTimes(1));
  expect(createWatchMock.mock.calls[0]?.[0]).toEqual({
    metric: 'device_run_min',
    op: 'gt',
    threshold: 92,
    label: 'AC runs too long',
    device_id: 'ac',
    repeat: true,
    ends_on: '2026-12-17',
  });
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(useSnackbarStore.getState().message).toBe('Alert saved');
  expect(usePushPromptStore.getState().pending).toBe(true);
});

test('guards back and dismiss while saving, shows save errors, and steps back when idle', async () => {
  let rejectSave!: (error: Error) => void;
  createWatchMock.mockImplementationOnce(
    () =>
      new Promise((_resolve, reject) => {
        rejectSave = reject;
      }),
  );
  const onClose = jest.fn();

  await renderWithProviders(
    <DeviceAlertOptions
      home={home}
      device={liveDevice}
      watches={[]}
      price={3000}
      onClose={onClose}
    />,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'A device runs too long' }));
  await fireEvent.press(screen.getByRole('button', { name: /Until/i }));
  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  expect(screen.getByRole('header', { name: 'A device runs too long' })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Save alert' }).props.accessibilityState,
    ).toMatchObject({ busy: true }),
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  expect(screen.getByRole('header', { name: 'A device runs too long' })).toBeOnTheScreen();
  expect(onClose).not.toHaveBeenCalled();

  await act(async () => {
    rejectSave(new ApiError(403, 'Read only', { code: 'home_read_only' }));
  });
  expect(
    await screen.findByText('Demo homes are read-only: alerts cannot be saved.'),
  ).toBeOnTheScreen();
  expect(onClose).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  expect(screen.getByRole('header', { name: 'Alerts for this device' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('opens daily devices straight on daily usage setup and converts VND to kWh on save', async () => {
  createWatchMock.mockResolvedValueOnce({
    ...watchResponse,
    metric: 'device_kwh_today',
    unit: 'kwh',
  });
  const onClose = jest.fn();
  const dailyDevice: DeviceDetail = {
    ...liveDevice,
    on: null,
    watts: null,
    days: [
      { date: '2026-12-08', kwh: 2, peakW: 500, longestMin: 15 },
      { date: '2026-12-09', kwh: 4, peakW: 800, longestMin: 20 },
      { date: '2026-12-10', kwh: 0.5, peakW: 500, longestMin: 10 },
    ],
  };

  await renderWithProviders(
    <DeviceAlertOptions
      home={dailyHome}
      device={dailyDevice}
      watches={[]}
      price={3000}
      onClose={onClose}
    />,
  );

  expect(
    screen.getByRole('header', { name: 'A device’s daily usage goes over' }),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('switch')).toBeNull();
  expect(screen.getByRole('button', { name: 'Close' })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));

  await waitFor(() => expect(createWatchMock).toHaveBeenCalledTimes(1));
  expect(createWatchMock.mock.calls[0]?.[0]).toEqual({
    metric: 'device_kwh_today',
    op: 'gt',
    threshold: 2,
    label: 'AC daily usage',
    device_id: 'ac',
    repeat: true,
  });
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});

test('hides save when history is short or bill is pending, and resets value when bill loads', async () => {
  const shortHistoryDevice: DeviceDetail = {
    ...liveDevice,
    on: null,
    days: [
      { date: '2026-12-09', kwh: 2, peakW: 500, longestMin: 15 },
      { date: '2026-12-10', kwh: 4, peakW: 800, longestMin: 20 },
    ],
  };
  await renderWithProviders(
    <DeviceAlertOptions
      home={dailyHome}
      device={shortHistoryDevice}
      watches={[]}
      price={3000}
      onClose={jest.fn()}
    />,
  );
  expect(screen.queryByRole('button', { name: 'Save alert' })).toBeNull();
  expect(
    screen.getByText('Not enough history yet to tell how often it would alert.'),
  ).toBeOnTheScreen();

  const enoughDays: DeviceDetail = {
    ...liveDevice,
    on: null,
    days: [
      { date: '2026-12-08', kwh: 2, peakW: 500, longestMin: 15 },
      { date: '2026-12-09', kwh: 4, peakW: 800, longestMin: 20 },
      { date: '2026-12-10', kwh: 0.5, peakW: 500, longestMin: 10 },
    ],
  };
  const { rerender } = await renderWithProviders(
    <DeviceAlertOptions
      home={dailyHome}
      device={enoughDays}
      watches={[]}
      price={null}
      billPending
      onClose={jest.fn()}
    />,
  );

  expect(screen.queryByRole('button', { name: 'Save alert' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Increase threshold' }));
  expect(screen.getByText('2.1 kWh')).toBeOnTheScreen();

  await rerender(
    <DeviceAlertOptions
      home={dailyHome}
      device={enoughDays}
      watches={[]}
      price={3000}
      billPending={false}
      onClose={jest.fn()}
    />,
  );

  expect(screen.getByRole('button', { name: 'Save alert' })).toBeOnTheScreen();
  expect(screen.queryByText(/2\.1/)).toBeNull();
  expect(screen.getByText(/6,000/)).toBeOnTheScreen();
});
