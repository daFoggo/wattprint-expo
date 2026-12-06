import { useTranslation } from 'react-i18next';

import { errorCode, NetworkError } from '@/lib/errors';

const KEYS: Record<string, string> = {
  invite_invalid: 'noHome.invalid',
  invite_rate_limited: 'noHome.rateLimited',
  already_has_home: 'noHome.alreadyHasHome',
  guest_cannot_join: 'noHome.guestCannotJoin',
  home_closing: 'noHome.homeClosing',
  demo_not_for_members: 'noHome.demoNotForMembers',
  demo_home_not_found: 'noHome.demoNotFound',
  home_owner_required: 'noHome.ownerOnly',
  home_read_only: 'noHome.readOnly',
  demo_home_read_only: 'noHome.readOnly',
};

// User text for a failed household call; a network failure asks for a retry, the rest is generic.
export function useHomeErrorText() {
  const { t } = useTranslation();
  return (error: unknown): string => {
    if (error instanceof NetworkError) return t('noHome.retry');
    const key = KEYS[errorCode(error) ?? ''];
    return t((key ?? 'noHome.failed') as 'noHome.failed');
  };
}
