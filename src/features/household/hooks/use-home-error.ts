import { useTranslation } from 'react-i18next';

import { errorCode, NetworkError } from '@/lib/errors';

// `as const` keeps each value a literal, so `t()` checks the key against the i18n resources.
const KEYS = {
  invite_invalid: 'noHome.invalid',
  invite_rate_limited: 'noHome.rateLimited',
  already_has_home: 'noHome.alreadyHasHome',
  guest_cannot_join: 'noHome.guestCannotJoin',
  home_closing: 'noHome.homeClosing',
  demo_not_for_members: 'noHome.demoNotForMembers',
  demo_home_not_found: 'noHome.demoNotFound',
  home_owner_required: 'noHome.ownerOnly',
  unknown_province: 'home.edit.unknownProvince',
  home_read_only: 'noHome.readOnly',
  demo_home_read_only: 'noHome.readOnly',
} as const;

const isKnownCode = (code: string | undefined): code is keyof typeof KEYS =>
  code !== undefined && code in KEYS;

// User text for a failed household call; a network failure asks for a retry, the rest is generic.
export function useHomeErrorText() {
  const { t } = useTranslation();
  return (error: unknown, action?: 'leave'): string => {
    if (error instanceof NetworkError) return t('noHome.retry');
    const code = errorCode(error);
    if (action === 'leave' && code === 'home_read_only') return t('home.leave.failed');
    return t(isKnownCode(code) ? KEYS[code] : 'noHome.failed');
  };
}
