import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import { home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { devicesKeys } from '@/features/devices/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';

import { StatsRoomsScreen } from './rooms-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));

test.each([false, true])(
  'shows calendar-month spending independently of forecast (available: %s)',
  async (available) => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
    });
    const request = jest.mocked(apiClient.request);
    request.mockRejectedValue(new Error('forecast offline'));
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, [
      { id: 'ac', name: 'AC', type: 'ac', catalogType: 'ac', room: null, periodKwh: 10 },
    ]);
    client.setQueryData(billingKeys.current, {
      amountTotal: 300_000,
      kwh: 100,
      periodStart: '2026-11-15',
      periodEnd: '2026-12-14',
    });
    if (available) {
      client.setQueryData(billingKeys.deviceForecasts, {
        status: 'available',
        data: { devices: [{ deviceId: 'ac', amount: 22_000 }], periodEnd: '2026-12-14' },
      });
    }
    await i18n.changeLanguage('en');
    try {
      await render(
        <QueryClientProvider client={client}>
          <GluestackUIProvider>
            <StatsRoomsScreen />
          </GluestackUIProvider>
        </QueryClientProvider>,
      );
      expect(await screen.findByText('This month by device')).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'By device' })).toBeOnTheScreen();
      expect(screen.getAllByText('~30k ₫').length).toBeGreaterThan(0);
      if (available) {
        expect(screen.getByText('Remaining this cycle ~22k ₫')).toBeOnTheScreen();
      }
      expect(screen.queryByText(/52k/)).toBeNull();
    } finally {
      request.mockReset();
      client.clear();
    }
  },
);

test('names the screen after rooms when devices share one', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(devicesKeys.list, [
    { id: 'ac', name: 'AC', type: 'ac', catalogType: 'ac', room: 'Bedroom', periodKwh: 10 },
    {
      id: 'tv',
      name: 'TV',
      type: 'television',
      catalogType: 'television',
      room: 'Bedroom',
      periodKwh: 5,
    },
  ]);
  client.setQueryData(billingKeys.current, {
    amountTotal: 300_000,
    kwh: 100,
    periodStart: '2026-11-15',
    periodEnd: '2026-12-14',
  });
  client.setQueryData(billingKeys.deviceForecasts, { status: 'unavailable' });
  await i18n.changeLanguage('en');
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <StatsRoomsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  expect(await screen.findByRole('header', { name: 'By room' })).toBeOnTheScreen();
  client.clear();
});
