import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { householdKeys } from '@/features/household/queries';
import { exportMyData } from '@/features/privacy/export';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import { PrivacySettings } from './privacy';
import { PrivacyLog } from './privacy-log';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('@/features/privacy/export', () => ({ exportMyData: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const homeOf = (role: 'owner' | 'member' | 'viewer') => ({
  id: 'h1',
  name: 'Home',
  role,
  detail: 'hourly',
  isDemo: role === 'viewer',
  province: null,
  profile: { type: null, area: null, occupants: null, billingDay: 1 },
});

let canErase = true;
let outbound: unknown[] = [];
let missing: string | null = null;
let failures: Record<string, ApiError> = {};

const calls = () =>
  jest.mocked(apiClient.request).mock.calls.map(([path, opts]) => {
    const { method = 'GET' } = opts as { method?: string };
    return `${method} ${path}`;
  });

beforeEach(() => {
  jest.clearAllMocks();
  canErase = true;
  outbound = [];
  missing = null;
  failures = {};
  jest.mocked(apiClient.request).mockImplementation((async (
    path: string,
    opts: { method?: string; body?: { granted?: boolean }; onResponse?: (h: Headers) => void },
  ) => {
    const key = `${opts.method ?? 'GET'} ${path}`;
    if (failures[key]) throw failures[key];
    if (key === 'GET /users/me/consents') {
      return [
        { purpose: 'wappi', granted: false },
        { purpose: 'voice', granted: false },
        { purpose: 'email', granted: false },
      ];
    }
    if (key.startsWith('PUT /users/me/consents/')) {
      return { purpose: path.split('/').pop(), granted: opts.body?.granted };
    }
    if (key === 'GET /users/me/outbound') {
      opts.onResponse?.(new Headers(missing ? { 'X-Missing-Services': missing } : {}));
      return outbound;
    }
    if (key === 'GET /homes/current/privacy') {
      return {
        levels: [{ level: '1d', keep_days: null, oldest: '2026-03-01' }],
        erased_before: null,
        can_erase: canErase,
      };
    }
    if (key === 'GET /homes/current') return { ai_detail_effective: 'hourly' };
    if (key === 'GET /homes/current/members') {
      return [{ user_id: 'u2', name: 'Minh Anh', email: null, role: 'member', detail: 'daily' }];
    }
    return undefined;
  }) as never);
});

async function renderView(view: React.ReactNode, role: 'owner' | 'member' | 'viewer' = 'owner') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  });
  client.setQueryData(householdKeys.home, homeOf(role));
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{view}</GluestackUIProvider>
    </QueryClientProvider>,
  );
}

test('turning Wappi on saves the consent and shows it on', async () => {
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('switch', { name: 'Wappi', checked: false }));
  expect(await screen.findByRole('switch', { name: 'Wappi', checked: true })).toBeTruthy();
  expect(calls()).toContain('PUT /users/me/consents/wappi');
});

test('the owner changes what Wappi can see', async () => {
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('tab', { name: 'Daily' }));
  expect(calls()).toContain('PATCH /homes/current');
  expect(
    jest.mocked(apiClient.request).mock.calls.find(([, o]) => o.method === 'PATCH')?.[1],
  ).toMatchObject({
    body: { ai_detail: 'daily' },
  });
});

test('a viewer has no level and no erase, but can still move the consent switches', async () => {
  canErase = false;
  await renderView(<PrivacySettings />, 'viewer');
  const wappi = await screen.findByRole('switch', { name: 'Wappi' });
  expect(wappi.props.accessibilityState).not.toMatchObject({ disabled: true });
  expect(screen.queryByRole('tab', { name: 'Daily' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Erase electricity history' })).toBeNull();
});

test('a refused consent says so with selectable text', async () => {
  failures['PUT /users/me/consents/wappi'] = new ApiError(403, 'x', { detail: 'x' });
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('switch', { name: 'Wappi' }));
  expect((await screen.findByText('You can only view this home.')).props.selectable).toBe(true);
});

test('erasing all history asks first, then deletes without a date', async () => {
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Erase electricity history' }));
  await fireEvent.press(screen.getByRole('tab', { name: 'All history' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(calls()).not.toContain('DELETE /homes/current/history');
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm erasure' }));
  expect(await screen.findByText('Electricity history erased.')).toBeTruthy();
  expect(calls()).toContain('DELETE /homes/current/history');
});

test('erasing before a date sends the date', async () => {
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Erase electricity history' }));
  await fireEvent.changeText(screen.getByLabelText('Date (YYYY-MM-DD)'), '2026-01-01');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm erasure' }));
  expect(await screen.findByText('Electricity history erased.')).toBeTruthy();
  expect(calls()).toContain('DELETE /homes/current/history?before=2026-01-01');
});

test('a past date is required before erasing part of the history', async () => {
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Erase electricity history' }));
  await fireEvent.changeText(screen.getByLabelText('Date (YYYY-MM-DD)'), '2999-01-01');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(screen.getByText('Enter a past date, YYYY-MM-DD.').props.selectable).toBe(true);
  expect(screen.queryByRole('button', { name: 'Confirm erasure' })).toBeNull();
});

test('the export row runs the export and reports it', async () => {
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Export my data' }));
  expect(exportMyData).toHaveBeenCalledTimes(1);
  expect(await screen.findByText('Data exported.')).toBeTruthy();
});

test('a failed export says so', async () => {
  jest.mocked(exportMyData).mockRejectedValueOnce(new Error('x'));
  await renderView(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Export my data' }));
  expect(await screen.findByText('Could not export. Try again.')).toBeTruthy();
});

test('the empty disclosure log has an empty state', async () => {
  await renderView(<PrivacyLog />);
  expect(await screen.findByRole('header', { name: 'No disclosures yet' })).toBeTruthy();
});

test('the log groups rows by receiver and warns when a service did not answer', async () => {
  missing = 'copilot';
  outbound = [
    {
      created_at: '2026-12-05T18:20:00+07:00',
      party: 'openrouter',
      purpose: 'q',
      data: ['usage'],
      detail: 'hourly',
    },
    {
      created_at: '2026-12-05T18:25:00+07:00',
      party: 'openrouter',
      purpose: 'q',
      data: ['usage'],
      detail: 'hourly',
    },
  ];
  await renderView(<PrivacyLog />);
  expect(await screen.findByText('openrouter')).toBeTruthy();
  expect(screen.getByText('usage · Hourly · ×2')).toBeTruthy();
  expect(
    screen.getByText('Some services did not answer, so this list may be incomplete.'),
  ).toBeTruthy();
});

test('an owner or member sees who is in the home; a viewer does not', async () => {
  await renderView(<PrivacySettings />, 'member');
  expect(await screen.findByText('Minh Anh')).toBeTruthy();
});

test('a viewer never asks for the members', async () => {
  await renderView(<PrivacySettings />, 'viewer');
  await screen.findByRole('switch', { name: 'Wappi' });
  expect(screen.queryByText('Minh Anh')).toBeNull();
  expect(calls()).not.toContain('GET /homes/current/members');
});
