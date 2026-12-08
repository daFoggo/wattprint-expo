import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Heading } from '@/components/ui/heading';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { isGuestEmail } from '@/features/auth/guest';
import { homeQuery } from '@/features/household/queries';
import { useMe } from '@/features/profile/hooks/use-me';
import { initialsOf } from '@/lib/initials';
import { useAuthStore } from '@/stores/auth-store';

export function SettingsAvatarButton() {
  const { t } = useTranslation();
  const authUser = useAuthStore((s) => s.user);
  const me = useMe();

  const email = me.data?.email ?? authUser?.email;
  const guest = isGuestEmail(email);
  const displayName = guest
    ? t('settings.guest.name')
    : me.data?.full_name?.trim() || authUser?.full_name?.trim() || email;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('header.settings')}
      onPress={() => router.push('/settings')}
      className="min-h-12 min-w-12 items-center justify-center rounded-full"
    >
      <Avatar initials={initialsOf(displayName, 'K')} tone="me" />
    </Pressable>
  );
}

export type AppHeaderProps = {
  title?: string;
};

export function AppHeader({ title }: AppHeaderProps) {
  const { top } = useSafeAreaInsets();
  const home = useQuery(homeQuery());

  return (
    <View className="bg-background px-4 pb-2" style={{ paddingTop: top }}>
      <View className="min-h-14 flex-row items-center justify-between gap-3">
        <Text size="md" numberOfLines={1} className="text-foreground flex-1 font-semibold">
          {home.data?.name ?? ''}
        </Text>
        <SettingsAvatarButton />
      </View>
      {title ? (
        <Heading size="3xl" bold accessibilityRole="header">
          {title}
        </Heading>
      ) : null}
    </View>
  );
}
