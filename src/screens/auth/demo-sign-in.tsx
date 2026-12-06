import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetItem,
  ActionsheetItemText,
} from '@/components/ui/actionsheet';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { authErrorKey } from '@/features/auth/auth-error';
import { useSignInGuest } from '@/features/auth/hooks/use-sign-in-guest';
import { demoHomesQuery } from '@/features/household/queries';
import { errorMessage } from '@/lib/errors';

// Lists the demo homes without an account and opens a read-only guest session for the chosen one;
// the session store flips on success and the route guard moves the user.
export function DemoSignIn({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const list = useQuery(demoHomesQuery());
  const guest = useSignInGuest();
  const title = t('noHome.chooseDemo');
  const error = guest.error ?? list.error;
  const errorKey = error ? authErrorKey(error) : null;

  return (
    <Actionsheet isOpen onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent accessibilityLabel={title} className="gap-1">
        <Heading size="md" accessibilityRole="header">
          {title}
        </Heading>
        {list.isPending && <Text className="text-muted-foreground">{t('noHome.loadingDemo')}</Text>}
        {error && (
          <Text selectable size="sm" className="text-destructive" accessibilityLiveRegion="polite">
            {errorKey ? t(errorKey) : errorMessage(error, t)}
          </Text>
        )}
        {list.data?.map((demo) => (
          <ActionsheetItem
            key={demo.key}
            isDisabled={guest.isPending}
            onPress={() => guest.mutate(demo.key)}
          >
            <ActionsheetItemText>{demo.name}</ActionsheetItemText>
          </ActionsheetItem>
        ))}
        <ActionsheetItem onPress={onClose}>
          <ActionsheetItemText>{t('settingsHub.cancel')}</ActionsheetItemText>
        </ActionsheetItem>
      </ActionsheetContent>
    </Actionsheet>
  );
}
