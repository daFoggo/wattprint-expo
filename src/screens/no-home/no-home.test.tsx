import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { ApiError, NetworkError } from '@/lib/errors';

import { NoHome } from '.';
import { acceptInvite, fetchDemoHomes, viewDemoHome } from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';

jest.mock('@/features/household/api', () => ({
  acceptInvite: jest.fn(),
  fetchDemoHomes: jest.fn(),
  viewDemoHome: jest.fn(),
}));
const mockAccept = jest.mocked(acceptInvite);
const mockDemos = jest.mocked(fetchDemoHomes);
const mockView = jest.mocked(viewDemoHome);

const joined = {
  id: 'h1',
  name: 'Nhà',
  role: 'member',
  detail: 'hourly',
  isDemo: false,
  province: null,
  profile: { type: null, area: null, occupants: null, billingDay: 1 },
} as const;

async function renderNoHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NoHome />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

async function join(code: string) {
  await fireEvent.changeText(screen.getByLabelText('Invite code'), code);
  await fireEvent.press(screen.getByRole('button', { name: 'Join home' }));
}

beforeEach(() => jest.resetAllMocks());

test('a valid code sets the home', async () => {
  mockAccept.mockResolvedValue(joined);
  const client = await renderNoHome();
  await join('ABC123');
  await screen.findByLabelText('Invite code');
  expect(mockAccept).toHaveBeenCalledWith('ABC123');
  await waitFor(() => {
    expect(client.getQueryData(householdKeys.home)).toMatchObject({ id: 'h1', role: 'member' });
  });
});

test.each([
  ['invite_invalid', 'Invalid invite code.'],
  ['invite_rate_limited', 'Too many attempts. Try again later.'],
  ['already_has_home', 'You already belong to a home.'],
  ['guest_cannot_join', 'Demo guests cannot join a home. Sign in with your own account.'],
  ['home_closing', 'This home is being deleted.'],
])('invite error %s shows its own selectable text', async (code, message) => {
  mockAccept.mockRejectedValue(new ApiError(400, 'x', { detail: 'x', code }));
  await renderNoHome();
  await join('ABC123');
  expect((await screen.findByText(message)).props.selectable).toBe(true);
});

test('a network failure asks to try again', async () => {
  mockAccept.mockRejectedValue(new NetworkError('down'));
  await renderNoHome();
  await join('ABC123');
  expect(await screen.findByText('No connection. Try again.')).toBeTruthy();
});

test('the demo picker lists the real demo homes and views the chosen one', async () => {
  mockDemos.mockResolvedValue([
    { key: 'house-2', name: 'REFIT House 2' },
    { key: 'house-5', name: 'REFIT House 5' },
  ]);
  mockView.mockResolvedValue({ ...joined, role: 'viewer', isDemo: true });
  const client = await renderNoHome();
  await fireEvent.press(screen.getByRole('button', { name: 'View a demo home' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'REFIT House 5' }));
  await waitFor(() => {
    expect(client.getQueryData(householdKeys.home)).toMatchObject({ role: 'viewer' });
  });
  expect(mockView).toHaveBeenCalledWith('house-5');
});

test('a refused demo view shows its message', async () => {
  mockDemos.mockResolvedValue([{ key: 'house-2', name: 'REFIT House 2' }]);
  mockView.mockRejectedValue(new ApiError(409, 'x', { detail: 'x', code: 'demo_not_for_members' }));
  await renderNoHome();
  await fireEvent.press(screen.getByRole('button', { name: 'View a demo home' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'REFIT House 2' }));
  expect(
    await screen.findByText('You belong to a home, so you cannot view a demo home.'),
  ).toBeTruthy();
});
