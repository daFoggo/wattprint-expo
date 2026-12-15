import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';
import { Text } from '@/components/ui/text';

/** The new chat: the avatar over the greeting. Both ship with the app, so they never wait. */
export function Greeting() {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center justify-center gap-2 px-4">
      <WappiAvatar state="playful" size={144} />
      <Text accessibilityRole="header" className="text-center text-3xl font-bold">
        {t('wappi.greeting')}
      </Text>
    </View>
  );
}
