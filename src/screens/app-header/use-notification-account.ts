import { isGuestEmail } from '@/features/auth/guest';
import { useMe } from '@/features/profile/hooks/use-me';
import { useAuthStore } from '@/stores/auth-store';

export function useNotificationAccount() {
  const user = useAuthStore((s) => s.user);
  const me = useMe();
  const email = me.data?.email ?? user?.email;
  const guest = isGuestEmail(email);
  const ready = Boolean(email) || !me.isPending;
  return {
    id: email && !guest ? (me.data?.id ?? user?.id) : undefined,
    guest,
    ready,
    me,
  };
}
