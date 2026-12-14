import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { FloatingTabBar } from '@/components/layout/floating-tab-bar';

// Android (and web): JS tabs drawing the floating capsule of the v2 mock. iOS uses the system bar (`_layout.ios.tsx`).
export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <FloatingTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: t('tabs.now') }} />
      <Tabs.Screen name="stats" options={{ title: t('tabs.stats') }} />
      <Tabs.Screen name="wappi" options={{ title: t('tabs.wappi') }} />
      <Tabs.Screen name="money" options={{ title: t('tabs.money') }} />
      <Tabs.Screen name="devices" options={{ title: t('tabs.devices') }} />
    </Tabs>
  );
}
