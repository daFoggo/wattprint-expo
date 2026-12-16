import { z } from 'zod';

import { orNoHome } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';

import {
  aiHomeSchema,
  exportHomeSchema,
  exportProfileSchema,
  exportPreferencesSchema,
  exportConsentsSchema,
  consentSchema,
  consentsSchema,
  membersSchema,
  outboundSchema,
  privacySchema,
  type AiDetail,
  type Consent,
} from './schemas';

export const fetchConsents = (signal?: AbortSignal) =>
  apiClient.request('/users/me/consents', { schema: consentsSchema, signal });

export const putConsent = (purpose: Consent['purpose'], granted: boolean) =>
  apiClient.request(`/users/me/consents/${purpose}`, {
    method: 'PUT',
    body: { granted },
    schema: consentSchema,
  });

// `missing` names the services that could not answer (header X-Missing-Services): the list is then incomplete.
export async function fetchOutbound(signal?: AbortSignal) {
  let missing: string | null = null;
  const rows = await apiClient.request('/users/me/outbound', {
    schema: outboundSchema,
    signal,
    onResponse: (headers) => {
      missing = headers.get('X-Missing-Services');
    },
  });
  return { rows, missing };
}

export const fetchHomePrivacy = (signal?: AbortSignal) =>
  apiClient.request('/homes/current/privacy', { schema: privacySchema, signal });

export const fetchAiHome = (signal?: AbortSignal) =>
  orNoHome(apiClient.request('/homes/current', { schema: aiHomeSchema, signal }));

export const patchAiDetail = (ai_detail: AiDetail) =>
  apiClient.request('/homes/current', {
    method: 'PATCH',
    body: { ai_detail },
    schema: aiHomeSchema,
  });

// All of it without `before` (YYYY-MM-DD).
export const deleteHistory = (before?: string) =>
  apiClient.request(
    `/homes/current/history${before ? `?before=${encodeURIComponent(before)}` : ''}`,
    { method: 'DELETE', schema: z.undefined() },
  );

export const fetchMembers = (signal?: AbortSignal) =>
  apiClient.request('/homes/current/members', { schema: membersSchema, signal });

export const fetchExportHome = () =>
  orNoHome(apiClient.request('/homes/current', { schema: exportHomeSchema }));

export const fetchExportProfile = () =>
  apiClient.request('/users/me', { schema: exportProfileSchema });

export const fetchExportPreferences = () =>
  apiClient.request('/users/me/preferences', { schema: exportPreferencesSchema });

export const fetchExportConsents = () =>
  apiClient.request('/users/me/consents', { schema: exportConsentsSchema });
