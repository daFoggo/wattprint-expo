import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/detail-header';

export function BillPage({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  return (
    <View className="bg-background flex-1 px-4" style={{ paddingBottom: bottom }}>
      <DetailHeader
        title={title}
        backLabel={t('mock.back')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/money'))}
      />
      <ScrollView contentContainerClassName="grow gap-4 py-4">{children}</ScrollView>
    </View>
  );
}
