import { z } from 'zod';

import { apiClient } from '@/lib/auth/session';

export const requestPasswordReset = (email: string) =>
  apiClient.request('/users/password-reset', {
    method: 'POST',
    auth: false,
    body: { email },
    schema: z.undefined(),
  });
