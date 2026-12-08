import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';

import { useTabBarTheme } from '@/hooks/use-tab-bar-theme';

// iOS keeps the system tab bar: icons only (the hidden label still names the tab for VoiceOver), and on iOS 26 it
// minimises while the content scrolls down. Android uses the floating bar in `_layout.tsx`.
export default function TabsLayout() {
  const { t } = useTranslation();
  const tabBarTheme = useTabBarTheme();

  return (
    <NativeTabs {...tabBarTheme} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label hidden>{t('tabs.now')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="bolt" sf="bolt.fill" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="money">
        <NativeTabs.Trigger.Label hidden>{t('tabs.money')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="receipt_long" sf="receipt" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="wappi">
        <NativeTabs.Trigger.Label hidden>{t('tabs.wappi')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('../../../../assets/images/wappi-idle.png')}
          renderingMode="original"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="stats">
        <NativeTabs.Trigger.Label hidden>{t('tabs.stats')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="bar_chart" sf="chart.bar.fill" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="devices">
        <NativeTabs.Trigger.Label hidden>{t('tabs.devices')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="power" sf="powerplug.fill" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
