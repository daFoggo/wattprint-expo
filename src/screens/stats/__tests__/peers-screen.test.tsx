import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { energyKeys } from '@/features/energy/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { StatsPeersScreen } from '@/screens/stats/peers-screen';
import {
  sampleCohort,
  makeClient,
  renderWithClient,
} from '@/screens/stats/components/stats-screen-fixtures';

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useRouter: jest.fn(),
}));
jest.mock('uniwind', () => {
  const actual = jest.requireActual<typeof import('uniwind')>('uniwind');
  return {
    ...actual,
    useCSSVariable: (name: string | readonly string[]) =>
      Array.isArray(name) ? name.map(() => '10 155 84') : '10 155 84',
  };
});

beforeEach(async () => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: mockBack });
  await i18n.changeLanguage('vi');
});

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('StatsPeersScreen', () => {
  test('renders PeerScale and cohort percentile breakdown', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText(/Dùng ít hơn/)).toBeTruthy();
    expect(screen.getByText('So với 35 nhà, 30 ngày qua')).toBeTruthy();
    expect(screen.getByTestId('peer-scale-marker')).toBeTruthy();
  });

  test('shows meter missing message when cohort.kwh is null', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), { ...sampleCohort, kwh: null });

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText('Công tơ thiếu số nên chưa so được')).toBeTruthy();
  });

  test('shows too-small message when cohort is null', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), null);

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText('Chưa đủ nhà tương tự để so sánh')).toBeTruthy();
  });

  test('shows sample preview when cohort is null or meter readings are missing', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), null);

    const { rerender } = await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText('Chưa đủ nhà tương tự để so sánh')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();

    await act(() => {
      client.setQueryData(energyKeys.cohort(home.id), { ...sampleCohort, kwh: null });
    });
    await rerender(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <StatsPeersScreen />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Công tơ thiếu số nên chưa so được')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });
});

describe('stats sub-screens home query gating', () => {
  test('StatsPeersScreen shows empty state when user has no home', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, null);

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText('Chưa có nhà')).toBeTruthy();
  });

  test('StatsPeersScreen shows error state when home query fails', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });

  test('StatsPeersScreen shows offline state when loading the home is paused', async () => {
    onlineManager.setOnline(false);
    await renderWithClient(<StatsPeersScreen />, makeClient());

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });
});
