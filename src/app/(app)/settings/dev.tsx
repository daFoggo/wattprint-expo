import { Redirect } from 'expo-router';

import { SettingsDev } from '@/screens/settings-dev';

export default function SettingsDevRoute() {
  return __DEV__ ? <SettingsDev /> : <Redirect href="/settings" />;
}
