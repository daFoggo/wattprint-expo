import { z } from 'zod';

import { apiClient, beforeAccountDeletion } from '@/lib/auth/session';

import {
  accountSchema,
  deleteResultSchema,
  emailChangeResultSchema,
  meSchema,
  passwordChangeResultSchema,
  sessionsSchema,
  stepUpTokenSchema,
  userReadSchema,
  type StepUpPurpose,
} from './schemas';

const emptySchema = z.undefined();
const stepUpOption = (stepUp?: string) =>
  stepUp ? { headers: { 'X-Step-Up': stepUp } } : undefined;

export const fetchMe = (signal?: AbortSignal) =>
  apiClient.request('/users/me', { schema: meSchema, signal });

export const fetchAccount = (signal?: AbortSignal) =>
  apiClient.request('/users/me/account', { schema: accountSchema, signal });

export const renameMe = (fullName: string) =>
  apiClient.request('/users/me', {
    method: 'PATCH',
    body: { full_name: fullName },
    schema: userReadSchema,
  });

export const fetchSessions = (signal?: AbortSignal) =>
  apiClient.request('/users/me/sessions', { schema: sessionsSchema, signal });

export const endSession = (id: string) =>
  apiClient.request(`/users/me/sessions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: emptySchema,
  });

export const endOtherSessions = () =>
  apiClient.request('/users/me/sessions/sign-out-others', {
    method: 'POST',
    schema: emptySchema,
  });

export const sendStepUp = (purpose: StepUpPurpose) =>
  apiClient.request('/users/me/step-up', {
    method: 'POST',
    body: { purpose },
    schema: emptySchema,
  });

export const verifyStepUp = (purpose: StepUpPurpose, code: string) =>
  apiClient.request('/users/me/step-up/verify', {
    method: 'POST',
    body: { purpose, code },
    schema: stepUpTokenSchema,
  });

export const changePassword = (password: string, stepUp?: string) =>
  apiClient.request('/users/me/password', {
    method: 'PUT',
    body: { new_password: password },
    ...stepUpOption(stepUp),
    schema: passwordChangeResultSchema,
  });

export const requestEmailChange = (email: string, stepUp?: string) =>
  apiClient.request('/users/me/email', {
    method: 'POST',
    body: { new_email: email },
    ...stepUpOption(stepUp),
    schema: emptySchema,
  });

export const confirmEmailChange = (code: string) =>
  apiClient.request('/users/me/email/confirm', {
    method: 'POST',
    body: { code },
    schema: emailChangeResultSchema,
  });

export const unlinkGoogle = (stepUp?: string) =>
  apiClient.request('/users/me/identities/google', {
    method: 'DELETE',
    ...stepUpOption(stepUp),
    schema: emptySchema,
  });

export const disableTotp = (stepUp?: string) =>
  apiClient.request('/users/me/totp', {
    method: 'DELETE',
    ...stepUpOption(stepUp),
    schema: emptySchema,
  });

// 204 done, 202 `{saga_id}` while it finishes in the background.
export const deleteMe = (stepUp?: string) =>
  beforeAccountDeletion(() =>
    apiClient.request('/users/me', {
      method: 'DELETE',
      ...stepUpOption(stepUp),
      schema: deleteResultSchema,
    }),
  );
