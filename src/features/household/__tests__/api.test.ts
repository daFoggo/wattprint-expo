import { ApiError, ContractError, NetworkError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import {
  acceptInvite,
  fetchCurrentHome,
  fetchDemoHomes,
  fetchMembers,
  updateHome,
  viewDemoHome,
} from '@/features/household/api';
import { memberReadSchema } from '@/features/household/schemas';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

const read = {
  id: 'h1',
  name: 'Nhà',
  role: 'owner',
  detail: 'full',
  province_code: '79',
  home_type: 'house',
  floor_area_m2: '85.50',
  occupants: 3,
  billing_cycle_day: 15,
};

beforeEach(() => request.mockReset());

test('maps HomeRead to the app home', async () => {
  request.mockResolvedValue(read);
  await expect(fetchCurrentHome()).resolves.toEqual({
    id: 'h1',
    name: 'Nhà',
    role: 'owner',
    detail: 'hourly',
    isDemo: false,
    province: '79',
    profile: { type: 'house', area: 85.5, occupants: 3, billingDay: 15 },
  });
});

test('a viewer home is a demo home and daily detail maps to daily', async () => {
  request.mockResolvedValue({ ...read, role: 'viewer', detail: 'daily', province_code: null });
  await expect(fetchCurrentHome()).resolves.toMatchObject({
    isDemo: true,
    detail: 'daily',
    province: null,
  });
});

test('home_not_found is null, any other error is thrown', async () => {
  request.mockRejectedValueOnce(new ApiError(404, 'no', { detail: 'no', code: 'home_not_found' }));
  await expect(fetchCurrentHome()).resolves.toBeNull();
  request.mockRejectedValueOnce(new ApiError(404, 'x', { detail: 'x' }));
  await expect(fetchCurrentHome()).rejects.toBeInstanceOf(ApiError);
  request.mockRejectedValueOnce(new NetworkError('down'));
  await expect(fetchCurrentHome()).rejects.toBeInstanceOf(NetworkError);
});

test('a member without a name parses and falls back to the email', async () => {
  const row = { user_id: 'u1', name: null, email: 'a@b.c', role: 'member', detail: 'daily' };
  expect(memberReadSchema.safeParse(row).success).toBe(true);
  request.mockResolvedValue([row, { ...row, user_id: 'u2', email: null }]);
  const members = await fetchMembers();
  expect(members.map((m) => m.name)).toEqual(['a@b.c', '']);
  expect(members.map((m) => m.email)).toEqual(['a@b.c', null]);
});

test('renaming the home patches the name and returns the home', async () => {
  request.mockResolvedValue({ ...read, name: 'Mới' });
  await expect(updateHome({ name: 'Mới' })).resolves.toMatchObject({ name: 'Mới' });
  expect(request).toHaveBeenLastCalledWith(
    '/homes/current',
    expect.objectContaining({ method: 'PATCH', body: { name: 'Mới' } }),
  );
});

test('a patch the API would reject throws a ContractError before any request', async () => {
  request.mockClear();
  await expect(updateHome({ name: '   ' })).rejects.toBeInstanceOf(ContractError);
  expect(request).not.toHaveBeenCalled();
});

test('posts the invite code and the demo view', async () => {
  request.mockResolvedValue(read);
  await acceptInvite('ABC123');
  expect(request).toHaveBeenLastCalledWith(
    '/homes/invites/accept',
    expect.objectContaining({ method: 'POST', body: { code: 'ABC123' } }),
  );
  await viewDemoHome('house 2');
  expect(request).toHaveBeenLastCalledWith(
    '/demo/homes/house%202/view',
    expect.objectContaining({ method: 'POST' }),
  );
});

test('the demo home list is fetched without a session', async () => {
  request.mockResolvedValue([]);
  await fetchDemoHomes();
  expect(request).toHaveBeenLastCalledWith('/demo/homes', expect.objectContaining({ auth: false }));
});
