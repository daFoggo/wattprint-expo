import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DetailHeader } from '@/components/layout/detail-header';
import { EmptyState } from '@/components/states/empty-state';
import { Button, ButtonText } from '@/components/ui/button';

export type DeviceNotFoundProps = {
  onBack: () => void;
  onBackToList: () => void;
};

export function DeviceNotFound({ onBack, onBackToList }: DeviceNotFoundProps) {
  const { t } = useTranslation();
  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader backLabel={t('devices.back')} onBack={onBack} />
      </View>
      <EmptyState
        title={t('devices.notFound.title')}
        description={t('devices.notFound.description')}
      >
        <Button onPress={onBackToList}>
          <ButtonText>{t('devices.notFound.action')}</ButtonText>
        </Button>
      </EmptyState>
    </View>
  );
}
