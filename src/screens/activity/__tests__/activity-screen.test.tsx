import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { devices } from '@/features/devices/fixtures';
import { devicesKeys } from '@/features/devices/queries';
import { activityQuery } from '@/features/energy/queries';
import { home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { ActivityScreen } from '@/screens/activity/activity-screen';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

const mockGetMappingKey = jest.fn((key: string | number, _index: number) => key);
jest.mock('@shopify/flash-list', () => ({
  ...jest.requireActual('@shopify/flash-list'),
  useMappingHelper: () => ({ getMappingKey: mockGetMappingKey }),
}));

const HOUR = 3_600_000;
const base = Math.floor(Date.now() / HOUR) * HOUR;
const run = (i: number, at: number) => ({
  start: at - 60_000,
  end: at,
  at,
  device: devices[0].id,
  name: `Run ${i}`,
  kwh: 0.1,
});

async function mount(runs: ReturnType<typeof run>[]) {
  await i18n.changeLanguage('en');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(devicesKeys.list, devices);
  client.setQueryData(activityQuery(home.id).queryKey, runs);
  return render(
    <GluestackUIProvider mode="light">
      <QueryClientProvider client={client}>
        <ActivityScreen />
      </QueryClientProvider>
    </GluestackUIProvider>,
  );
}

test('lists every run of the last 24 hours, grouped by hour (title plus two hours)', async () => {
  await mount([run(1, base + 5 * 60_000), run(2, base + 2 * 60_000), run(3, base - HOUR + 60_000)]);
  expect(await screen.findByText('Run 1')).toBeTruthy();
  expect(screen.getByText('Run 2')).toBeTruthy();
  expect(screen.getByText('Run 3')).toBeTruthy();
  expect(screen.getAllByRole('header')).toHaveLength(3);
});

test('uses recyclable keys for runs nested within an hour', async () => {
  const at = base + 5 * 60_000;
  await mount([run(1, at)]);
  expect(await screen.findByText('Run 1')).toBeTruthy();
  expect(mockGetMappingKey).toHaveBeenCalledWith(`${devices[0].id}.${at - 60_000}`, 0);
});

test('says so when nothing ran', async () => {
  await mount([]);
  expect(await screen.findByText(i18n.t('now.noActivity'))).toBeTruthy();
});
