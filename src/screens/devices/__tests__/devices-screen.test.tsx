import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { billingKeys } from '@/features/billing/queries';
import { devicesKeys } from '@/features/devices/queries';
import { dailyHome, home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { DevicesScreen } from '@/screens/devices/devices-screen';
import {
  sampleDevices,
  makeClient,
  wrap,
} from '@/screens/devices/components/device-screen-fixtures';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  await i18n.changeLanguage('vi');
});

describe('DevicesScreen (5.10)', () => {
  test('reprices devices when the shared bill cache is updated', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });

    await wrap(<DevicesScreen />, client);
    expect(screen.getByText('300k đ')).toBeTruthy();

    await act(() => {
      client.setQueryData(billingKeys.current, { amountTotal: 1_560_000, kwh: 260 });
    });
    expect(await screen.findByText('600k đ')).toBeTruthy();
  });

  test('lists devices sorted by cost, supports search and navigation', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });

    await wrap(<DevicesScreen />, client);

    const rows = screen.getAllByTestId(/^device-row-/);
    expect(rows.map((node) => node.props.testID)).toEqual([
      'device-row-ac-id',
      'device-row-fridge-id',
      'device-row-other-id',
    ]);
    expect(screen.getByText('820 W · đang bật')).toBeTruthy();
    expect(screen.getByText('820 W · đang bật').props.className.split(/\s+/)).toContain(
      'text-primary-strong',
    );
    expect(screen.getAllByTestId('list-row-chevron')).toHaveLength(3);
    expect(screen.getByText('Bếp')).toBeTruthy();
    expect(screen.getByText('Wappi đang học')).toBeTruthy();
    expect(screen.getByText('300k đ')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('device-row-ac-id'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/devices/[id]',
      params: { id: 'ac-id' },
    });

    const input = screen.getByLabelText('Tìm thiết bị');
    await fireEvent.changeText(input, 'tủ lạnh');
    expect(screen.getAllByTestId(/^device-row-/)).toHaveLength(1);
    expect(screen.getByTestId('device-row-fridge-id')).toBeTruthy();

    await fireEvent.changeText(input, 'không tồn tại');
    expect(screen.getByText('Không có thiết bị tên này')).toBeTruthy();
  });

  test('hides live watts and running state for a daily member', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(
      devicesKeys.list,
      sampleDevices.map((device) => ({ ...device, on: null, watts: null })),
    );
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });

    await wrap(<DevicesScreen />, client);

    expect(screen.getByText('Nhà này chỉ chia sẻ số theo ngày.')).toBeTruthy();
    expect(screen.queryByText(/820 W/)).toBeNull();
    expect(screen.getByText('Phòng ngủ')).toBeTruthy();
  });

  test('renders empty state for a new home with no detected devices', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, []);
    client.setQueryData(billingKeys.current, null);

    await wrap(<DevicesScreen />, client);

    expect(screen.getByText('Wappi đang học thiết bị nhà bạn')).toBeTruthy();
  });

  test('shows a sample preview with the empty title when no devices are detected', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, []);
    client.setQueryData(billingKeys.current, null);

    await wrap(<DevicesScreen />, client);

    expect(screen.getByRole('header', { name: i18n.t('devices.empty.title') })).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });

  test('renders error state when initial fetch fails', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await wrap(<DevicesScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });

  test('renders error state with retry when home query fails with no cache', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'home boom', null));

    await wrap(<DevicesScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(screen.getByText('home boom')).toBeTruthy();
  });

  test('renders offline state when home query is paused with no cache', async () => {
    onlineManager.setOnline(false);
    const client = makeClient();

    await wrap(<DevicesScreen />, client);

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });
});
