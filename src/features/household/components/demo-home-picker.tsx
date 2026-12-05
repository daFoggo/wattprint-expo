import { useTranslation } from 'react-i18next';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetItem,
  ActionsheetItemText,
} from '@/components/ui/actionsheet';
import { Heading } from '@/components/ui/heading';
import { useSetActiveHome } from '@/features/household/hooks/use-set-active-home';
import { demoHomes } from '@/features/household/mock-data';

export function DemoHomePicker({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const setHome = useSetActiveHome();
  const title = t('noHome.chooseDemo');

  return (
    <Actionsheet isOpen onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent accessibilityLabel={title} className="gap-1">
        <Heading size="md" accessibilityRole="header">
          {title}
        </Heading>
        {demoHomes.map((home) => (
          <ActionsheetItem
            key={home.id}
            onPress={() => {
              setHome(home);
              onClose();
            }}
          >
            <ActionsheetItemText>{home.name}</ActionsheetItemText>
          </ActionsheetItem>
        ))}
        <ActionsheetItem onPress={onClose}>
          <ActionsheetItemText>{t('settingsHub.cancel')}</ActionsheetItemText>
        </ActionsheetItem>
      </ActionsheetContent>
    </Actionsheet>
  );
}
