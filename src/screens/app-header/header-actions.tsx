import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/round-icon-button';
import { BellIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { alertsQuery } from '@/features/alerts/queries';
import { useMe } from '@/features/profile/hooks/use-me';

export function HeaderActions() {
  const { t } = useTranslation();
  const { data: inbox } = useQuery(alertsQuery());
  const { data: me } = useMe();
  const names = me?.full_name?.trim().split(/\s+/).filter(Boolean) ?? [];
  const initials = names.length
    ? [names[0][0], names.length > 1 ? names.at(-1)?.[0] : ''].join('').toUpperCase()
    : me?.email[0]?.toUpperCase();

  return (
    <View className="flex-row items-center gap-1">
      <RoundIconButton accessibilityLabel={t('mock.alerts')} onPress={() => router.push('/alerts')}>
        <Icon as={BellIcon} size="lg" className="text-foreground" />
        {inbox?.alerts.some((alert) => !alert.seen) ? (
          <View
            testID="unread-alert-indicator"
            accessible={false}
            className="bg-destructive absolute top-2 right-2 h-2 w-2 rounded-full"
          />
        ) : null}
      </RoundIconButton>
      <RoundIconButton
        accessibilityLabel={t('mock.profile')}
        onPress={() => router.push('/settings')}
      >
        <View className="bg-primary-strong h-10 w-10 items-center justify-center rounded-full">
          {/* A fixed 40 dp circle: scaled initials would be cut. The button label carries the name. */}
          <Text maxFontSizeMultiplier={1} className="text-primary-foreground font-bold">
            {initials}
          </Text>
        </View>
      </RoundIconButton>
    </View>
  );
}
