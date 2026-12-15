import { useQuery } from '@tanstack/react-query';

import { meQuery } from '@/features/profile/queries';
import { isGuestEmail } from '@/features/profile/guest';
import { useAuthStore } from '@/stores/auth-store';

export function useCurrentAccount() {
  const user = useAuthStore((s) => s.user);
  const me = useQuery(meQuery());
  const email = me.data?.email ?? user?.email;
  const id = me.data?.id ?? user?.id;
  const guest = isGuestEmail(email);
  return {
    id,
    notificationId: email && !guest ? id : undefined,
    email,
    fullName: me.data?.fullName?.trim() || user?.fullName?.trim(),
    guest,
    ready: Boolean(email) || !me.isPending,
    me,
  };
}
