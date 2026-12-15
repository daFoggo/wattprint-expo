import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';

export function NotFoundScreen() {
  const { t } = useTranslation();
  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 px-6">
      <Heading size="2xl" bold accessibilityRole="header">
        {t('notFound.title')}
      </Heading>
      <Text size="sm" className="text-muted-foreground text-center">
        {t('notFound.message')}
      </Text>
      <Button onPress={() => router.replace('/')}>
        <ButtonText>{t('notFound.goHome')}</ButtonText>
      </Button>
    </View>
  );
}
