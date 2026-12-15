import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { exportMyData, fetchMyData } from '@/features/privacy/export';

const mockFile = {
  create: jest.fn(),
  write: jest.fn(),
  delete: jest.fn(),
  exists: true,
  uri: 'file:///c/x.json',
};
jest.mock('expo-file-system', () => ({ File: jest.fn(() => mockFile), Paths: { cache: 'cache' } }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

const uuid = '11111111-1111-4111-8111-111111111111';
const home = {
  id: uuid,
  name: 'Home',
  home_type: null,
  floor_area_m2: null,
  occupants: null,
  billing_cycle_day: 1,
  province_code: null,
  role: 'owner',
  detail: 'full',
  ai_detail: null,
  ai_detail_effective: 'hourly',
};
const answers: Record<string, unknown> = {
  '/homes/current': home,
  '/users/me': { id: uuid, email: 'a@b.c', full_name: null, is_active: true, roles: [] },
  '/users/me/preferences': { notify_anomaly: true, notify_tier: true, weekly_summary: false },
  '/users/me/consents': [
    { purpose: 'wappi', granted: true, version: 'v1', at: null, current_version: 'v1' },
  ],
  '/users/me/outbound': [],
  '/homes/current/privacy': { levels: [], erased_before: null, can_erase: true },
  '/homes/current/members': [
    { user_id: uuid, name: 'A', email: null, role: 'owner', detail: 'full' },
  ],
};
let missing: string | null = null;
let failing: { path: string; error: unknown } | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  mockFile.exists = true;
  missing = null;
  failing = null;
  Object.assign(answers, { '/homes/current': home });
  jest.mocked(apiClient.request).mockImplementation(((
    path: string,
    opts: { schema: { parse: (v: unknown) => unknown }; onResponse?: (h: Headers) => void },
  ) => {
    if (failing?.path === path) return Promise.reject(failing.error);
    opts.onResponse?.(new Headers(missing ? { 'X-Missing-Services': missing } : {}));
    return Promise.resolve(opts.schema.parse(answers[path]));
  }) as never);
});

const paths = () => jest.mocked(apiClient.request).mock.calls.map(([path]) => path);

describe('fetchMyData', () => {
  it('gathers every part for an owner', async () => {
    const data = await fetchMyData();
    expect(Object.keys(data)).toEqual([
      'profile',
      'preferences',
      'consents',
      'sent_outside',
      'home',
      'kept',
      'household',
    ]);
    expect(data.household).toHaveLength(1);
  });

  it('skips the members of a viewer', async () => {
    answers['/homes/current'] = { ...home, role: 'viewer' };
    expect((await fetchMyData()).household).toBeNull();
    expect(paths()).not.toContain('/homes/current/members');
  });

  it('gives null for the home parts when the user has no home', async () => {
    failing = {
      path: '/homes/current',
      error: new ApiError(404, 'x', { detail: 'x', code: 'home_not_found' }),
    };
    const data = await fetchMyData();
    expect(data).toMatchObject({ home: null, kept: null, household: null });
  });

  it('fails the whole export when a service is missing from the outbound log', async () => {
    missing = 'copilot';
    await expect(fetchMyData()).rejects.toThrow('copilot');
  });

  it('fails the whole export when one request fails', async () => {
    failing = { path: '/users/me/preferences', error: new ApiError(500, 'x', {}) };
    await expect(fetchMyData()).rejects.toBeInstanceOf(ApiError);
  });
});

describe('exportMyData', () => {
  it('writes, shares and removes the file', async () => {
    await exportMyData();
    expect(mockFile.write).toHaveBeenCalledWith(expect.stringContaining('"sent_outside"'));
    expect(Sharing.shareAsync).toHaveBeenCalledWith(mockFile.uri, { mimeType: 'application/json' });
    expect(mockFile.delete).toHaveBeenCalledTimes(1);
  });

  it('removes the file when sharing fails', async () => {
    jest.mocked(Sharing.shareAsync).mockRejectedValueOnce(new Error('cancelled'));
    await expect(exportMyData()).rejects.toThrow('cancelled');
    expect(mockFile.delete).toHaveBeenCalledTimes(1);
  });

  it('writes nothing when a part fails', async () => {
    failing = { path: '/users/me', error: new ApiError(500, 'x', {}) };
    await expect(exportMyData()).rejects.toBeInstanceOf(ApiError);
    expect(File).not.toHaveBeenCalled();
  });
});

test('rejects export when a viewer loses the current home after the first read', async () => {
  answers['/homes/current'] = { ...home, role: 'viewer' };
  const error = new ApiError(404, 'gone', { code: 'home_not_found' });
  failing = { path: '/homes/current/privacy', error };
  await expect(exportMyData()).rejects.toBe(error);
  expect(File).not.toHaveBeenCalled();
});
