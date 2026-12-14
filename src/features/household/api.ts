import { z } from 'zod';

import { ContractError, orNoHome } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';

import {
  demoHomeOptionSchema,
  homePatchSchema,
  homeReadSchema,
  provinceSchema,
  inviteSchema,
  memberReadSchema,
  toDetail,
  toHome,
  type Home,
  type Member,
} from './schemas';

// Backend HomeUpdate: fields left out are kept, null clears an optional one.
export type HomePatch = z.infer<typeof homePatchSchema>;

// 404 `home_not_found` means the user has no home yet: that is data (null), not a failure.
export const fetchCurrentHome = async (signal?: AbortSignal): Promise<Home | null> => {
  const read = await orNoHome(
    apiClient.request('/homes/current', { schema: homeReadSchema, signal }),
  );
  return read && toHome(read);
};

export const updateHome = async (patch: HomePatch): Promise<Home> => {
  // Same error type as a bad response, so the sheet's error copy handles it.
  const body = homePatchSchema.safeParse(patch);
  if (!body.success)
    throw new ContractError('Home patch does not match the schema', body.error.issues);
  return toHome(
    await apiClient.request('/homes/current', {
      method: 'PATCH',
      body: body.data,
      schema: homeReadSchema,
    }),
  );
};

export const fetchProvinces = (signal?: AbortSignal) =>
  apiClient.request('/homes/provinces', {
    schema: z.array(provinceSchema),
    signal,
    auth: false, // public
  });

export const acceptInvite = async (code: string): Promise<Home> =>
  toHome(
    await apiClient.request('/homes/invites/accept', {
      method: 'POST',
      body: { code },
      schema: homeReadSchema,
    }),
  );

export const fetchDemoHomes = (signal?: AbortSignal) =>
  apiClient.request('/demo/homes', {
    schema: z.array(demoHomeOptionSchema),
    signal,
    auth: false, // public: the sign-in screen lists it before any session exists
  });

export const viewDemoHome = async (key: string): Promise<Home> =>
  toHome(
    await apiClient.request(`/demo/homes/${encodeURIComponent(key)}/view`, {
      method: 'POST',
      schema: homeReadSchema,
    }),
  );

export async function fetchMembers(signal?: AbortSignal): Promise<Member[]> {
  const rows = await apiClient.request('/homes/current/members', {
    schema: z.array(memberReadSchema),
    signal,
  });
  return rows.map((row) => ({
    id: row.user_id,
    name: row.name ?? row.email ?? '',
    email: row.email ?? null,
    role: row.role,
    detail: toDetail(row.detail),
  }));
}

export const createInvite = () =>
  apiClient.request('/homes/current/invites', { method: 'POST', schema: inviteSchema });

export const setMemberDetail = (id: string, detail: 'hourly' | 'daily') =>
  apiClient.request(`/homes/current/members/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { detail: detail === 'hourly' ? 'full' : 'daily' },
    schema: z.unknown(),
  });

export const removeMember = (id: string) =>
  apiClient.request(`/homes/current/members/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: z.unknown(),
  });

export const leaveHome = () =>
  apiClient.request('/homes/current/membership', { method: 'DELETE', schema: z.unknown() });
