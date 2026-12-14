import { useMutation } from '@tanstack/react-query';

import { requestPasswordReset } from '@/features/auth/api';

export const useForgotPassword = () => useMutation({ mutationFn: requestPasswordReset });
