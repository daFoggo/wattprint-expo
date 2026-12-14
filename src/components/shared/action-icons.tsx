import { Path } from 'react-native-svg';

import { createIcon } from '@/components/ui/icon';

// gluestack's createIcon overrides a Path without these two: filled, with stroke "".
const RetryIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <Path
      d="M3 4v6h6M3.6 10a8.5 8.5 0 1 1 0 5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
});

const SignOutIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <Path
      d="M16 7l5 5-5 5m5-5H9m3-8H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
});

const MailIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <Path
      d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 0 9 6 9-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
});

export const actionIcons = {
  mail: MailIcon,
  refresh: RetryIcon,
  retry: RetryIcon,
  signOut: SignOutIcon,
} as const;
