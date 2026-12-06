import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { home } from '@/features/household/mock-data';
import { householdKeys } from '@/features/household/queries';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import { HomeSettings } from './home';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { canGoBack: () => true, back: jest.fn() } }));
jest.mock('@/features/profile/hooks/use-me', () => ({
  useMe: () => ({ data: { email: 'owner@example.com' } }),
}));
const request = apiClient.request as jest.Mock;

const members = [
  { user_id: 'u1', name: 'Thảo Nguyễn', email: null, role: 'owner', detail: 'full' },
  { user_id: 'u2', name: 'Minh Anh', email: null, role: 'member', detail: 'daily' },
];

const homeRead = {
  id: 'thao-dien',
  name: 'Nhà mới',
  role: 'owner',
  detail: 'full',
  province_code: '79',
  home_type: 'apartment',
  floor_area_m2: '85.00',
  occupants: 3,
  billing_cycle_day: 15,
};

const provinces = [
  { code: '01', name: 'Hà Nội' },
  { code: '79', name: 'TP. Hồ Chí Minh' },
];

async function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(householdKeys.home, home);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <HomeSettings />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  request.mockReset();
  request.mockImplementation((path: string, opts: { method?: string }) => {
    if (path === '/homes/current/members' && !opts.method) return Promise.resolve(members);
    if (path === '/homes/current/invites') {
      return Promise.resolve({ code: 'K7Q2XD', expires_at: '2026-12-13T00:00:00Z' });
    }
    if (path === '/homes/provinces') return Promise.resolve(provinces);
    return Promise.resolve(undefined);
  });
});

test('lists the real members and removes one only after confirmation', async () => {
  await renderHome();
  await fireEvent.press(await screen.findByRole('button', { name: 'Remove Minh Anh' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(request).not.toHaveBeenCalledWith('/homes/current/members/u2', expect.anything());
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Minh Anh' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm removal' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      '/homes/current/members/u2',
      expect.objectContaining({ method: 'DELETE' }),
    ),
  );
});

test('changing a member detail patches the backend value', async () => {
  await renderHome();
  await screen.findByText('Minh Anh');
  await fireEvent.press(screen.getByRole('tab', { name: 'Hourly' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      '/homes/current/members/u2',
      expect.objectContaining({ method: 'PATCH', body: { detail: 'full' } }),
    ),
  );
});

test('the invite sheet shows the code the backend created', async () => {
  await renderHome();
  await fireEvent.press(await screen.findByRole('button', { name: 'Create invite code' }));
  expect(await screen.findByText('K7Q2XD')).toBeTruthy();
});

test('a refused write shows selectable text', async () => {
  request.mockImplementation((path: string, opts: { method?: string }) =>
    opts.method === 'DELETE'
      ? Promise.reject(new ApiError(403, 'x', { detail: 'x', code: 'home_read_only' }))
      : Promise.resolve(
          path === '/homes/current/members'
            ? members
            : path === '/homes/provinces'
              ? provinces
              : undefined,
        ),
  );
  await renderHome();
  await fireEvent.press(await screen.findByRole('button', { name: 'Remove Minh Anh' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm removal' }));
  expect((await screen.findByText('This home is read-only.')).props.selectable).toBe(true);
});

test('saving the home sends the new name and a refused save is not reported as saved', async () => {
  await renderHome();
  const field = await screen.findByLabelText('Home name');
  await fireEvent.changeText(field, 'Nhà mới');
  request.mockImplementation((path: string, opts: { method?: string }) =>
    path === '/homes/current' && opts.method === 'PATCH'
      ? Promise.reject(new ApiError(403, 'x', { detail: 'x', code: 'home_read_only' }))
      : Promise.resolve(path === '/homes/current/members' ? members : undefined),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      '/homes/current',
      expect.objectContaining({
        method: 'PATCH',
        body: expect.objectContaining({ name: 'Nhà mới' }),
      }),
    ),
  );
  expect(screen.queryByText('Saved')).toBeNull();
});

test('saving sends every profile field in the backend shape', async () => {
  await renderHome();
  await fireEvent.changeText(await screen.findByLabelText('Area (m²)'), '85,5');
  await fireEvent.changeText(screen.getByLabelText('Occupants'), '3');
  await fireEvent.changeText(screen.getByLabelText('Billing day'), '15');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      '/homes/current',
      expect.objectContaining({
        method: 'PATCH',
        body: {
          name: home.name,
          home_type: 'apartment',
          floor_area_m2: '85.5',
          occupants: 3,
          billing_cycle_day: 15,
        },
      }),
    ),
  );
});

test('the province list comes from the backend and a pick saves its code', async () => {
  await renderHome();
  await fireEvent.press(await screen.findByRole('button', { name: /Province/ }));
  await fireEvent.press(await screen.findByText('Hà Nội'));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      '/homes/current',
      expect.objectContaining({ method: 'PATCH', body: { province_code: '01' } }),
    ),
  );
});

test('an area with two decimals saves, and a home loaded with one can still be renamed', async () => {
  request.mockImplementation((path: string, opts: { method?: string }) => {
    if (path === '/homes/current/members') return Promise.resolve(members);
    if (path === '/homes/provinces') return Promise.resolve(provinces);
    return Promise.resolve(
      opts.method === 'PATCH' ? { ...homeRead, floor_area_m2: '72.57' } : undefined,
    );
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(householdKeys.home, {
    ...home,
    profile: { ...home.profile, area: 72.57 },
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <HomeSettings />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  await fireEvent.changeText(await screen.findByLabelText('Home name'), 'Nhà mới');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      '/homes/current',
      expect.objectContaining({
        body: expect.objectContaining({ name: 'Nhà mới', floor_area_m2: '72.57' }),
      }),
    ),
  );
});

test('a refused removal is shown inside its sheet, and an unnamed member gets a label', async () => {
  request.mockImplementation((path: string, opts: { method?: string }) =>
    opts.method === 'DELETE'
      ? Promise.reject(new ApiError(403, 'x', { detail: 'x', code: 'home_read_only' }))
      : Promise.resolve(
          path === '/homes/current/members'
            ? [
                ...members,
                { user_id: 'u3', name: null, email: null, role: 'member', detail: 'daily' },
              ]
            : undefined,
        ),
  );
  await renderHome();
  await fireEvent.press(await screen.findByRole('button', { name: 'Remove Minh Anh' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm removal' }));
  expect(screen.getByRole('button', { name: 'Remove Member' })).toBeTruthy();
  const sheet = await screen.findByTestId('settings-sheet');
  expect(await within(sheet).findByText('This home is read-only.')).toBeTruthy();
});
