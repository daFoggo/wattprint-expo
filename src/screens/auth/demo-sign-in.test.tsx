import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import en from '@/i18n/locales/en.json';
import { ApiError } from '@/lib/errors';

import { DemoSignIn } from './demo-sign-in';

const mockMutate = jest.fn();
let mockGuest: { isPending: boolean; error: Error | null } = { isPending: false, error: null };
jest.mock('@/features/auth/hooks/use-sign-in-guest', () => ({
  useSignInGuest: () => ({ mutate: mockMutate, ...mockGuest }),
}));
jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));

async function renderPicker() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(householdKeys.demoHomes, [
    { key: '2', name: 'REFIT House 2' },
    { key: '5', name: 'REFIT House 5' },
  ]);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <DemoSignIn onClose={jest.fn()} />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  mockGuest = { isPending: false, error: null };
});

describe('DemoSignIn', () => {
  it('opens a guest session for the chosen demo home', async () => {
    await renderPicker();
    await fireEvent.press(await screen.findByText('REFIT House 5'));
    expect(mockMutate).toHaveBeenCalledWith('5');
  });

  it.each([
    ['demo_full', en.auth.errors.demoFull],
    ['demo_rate_limited', en.auth.errors.demoBusy],
    ['demo_unavailable', en.auth.errors.demoDown],
  ])('says why the demo cannot open (%s)', async (code, message) => {
    mockGuest = { isPending: false, error: new ApiError(503, 'x', { code }) };
    await renderPicker();
    expect((await screen.findByText(message)).props.selectable).toBe(true);
  });
});
