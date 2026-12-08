import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { AppHeader } from '@/screens/app-header';

export function ComingSoonTab({
  titleKey,
}: {
  titleKey: 'tabs.money' | 'tabs.stats' | 'tabs.devices';
}) {
  const { t } = useTranslation();
  const tabBarInset = useTabBarInset();

  return (
    <View className="bg-background flex-1">
      <AppHeader title={t(titleKey)} />
      <EmptyState title={t('comingSoon.title')} />
      <View style={{ height: tabBarInset }} />
    </View>
  );
}
