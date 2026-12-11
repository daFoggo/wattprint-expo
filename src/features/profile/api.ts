import { z } from 'zod';

import { apiClient, beforeAccountDeletion } from '@/lib/session';

import { meSchema } from './schemas';

// 204 done, 202 `{saga_id}` while it finishes in the background.
export const deleteMe = () =>
  beforeAccountDeletion(() =>
    apiClient.request('/users/me', {
      method: 'DELETE',
      schema: z.union([z.undefined(), z.object({ saga_id: z.string() })]),
    }),
  );

export const fetchMe = (signal?: AbortSignal) =>
  apiClient.request('/users/me', { schema: meSchema, signal });
