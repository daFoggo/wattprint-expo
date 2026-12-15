import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DetailHeader } from '@/components/layout/detail-header';

import { AlertsTabs, type Tab } from './alerts-pending';

/** The title row and the tabs, the same while the home loads and after. */
export function AlertsHeader({
  tab,
  onTabChange,
  trailing,
}: {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  trailing?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-2 px-4 pb-2">
      <DetailHeader
        title={t('alerts.title')}
        backLabel={t('alerts.back')}
        onBack={() => router.back()}
        trailing={trailing}
      />
      <AlertsTabs value={tab} onChange={onTabChange} />
    </View>
  );
}
