import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { apiClient } from '@/lib/auth/session';

const emptySchema = z.undefined();

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) =>
      apiClient.request('/users/password-reset', {
        method: 'POST',
        auth: false,
        body: { email },
        schema: emptySchema,
      }),
  });
}
