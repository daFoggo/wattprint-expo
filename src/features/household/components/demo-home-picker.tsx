import { useMutation, useQuery } from '@tanstack/react-query';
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
import { viewDemoHome } from '@/features/household/api';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useSetActiveHome } from '@/features/household/hooks/use-set-active-home';
import { demoHomesQuery } from '@/features/household/queries';

export function DemoHomePicker({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const setHome = useSetActiveHome();
  const errorText = useHomeErrorText();
  const list = useQuery(demoHomesQuery());
  const view = useMutation({
    mutationFn: (key: string) => viewDemoHome(key),
    onSuccess: (home) => {
      setHome(home);
      onClose();
    },
  });
  const title = t('noHome.chooseDemo');
  const error = view.error ?? list.error;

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
            {errorText(error)}
          </Text>
        )}
        {list.data?.map((demo) => (
          <ActionsheetItem
            key={demo.key}
            isDisabled={view.isPending}
            onPress={() => view.mutate(demo.key)}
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
