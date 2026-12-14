import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/shared/avatar';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { Heading } from '@/components/ui/heading';
import { InboxIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { isGuestEmail } from '@/features/auth/guest';
import { homeQuery } from '@/features/household/queries';
import { inboxQuery } from '@/features/notifications/queries';
import { useMyPicture } from '@/features/profile/hooks/use-my-picture';
import { useMe } from '@/features/profile/hooks/use-me';
import { initialsOf } from '@/lib/initials';
import { useAuthStore } from '@/stores/auth-store';

import { useNotificationAccount } from './use-notification-account';

export function InboxButton() {
  const { t } = useTranslation();
  const { id } = useNotificationAccount();
  const inbox = useQuery(inboxQuery(Boolean(id)));
  const hasUnread = Boolean(inbox.data?.some((item) => item.read_at === null));

  return (
    <RoundIconButton
      bare
      accessibilityLabel={t(hasUnread ? 'header.notificationsUnread' : 'header.notifications')}
      onPress={() => router.push('/notifications')}
    >
      <View className="relative items-center justify-center">
        <Icon as={InboxIcon} size="lg" />
        {hasUnread ? (
          <View
            testID="inbox-unread-dot"
            className="bg-primary absolute -top-0.5 -right-0.5 size-2 rounded-full"
          />
        ) : null}
      </View>
    </RoundIconButton>
  );
}

export function SettingsAvatarButton() {
  const picture = useMyPicture();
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
      <Avatar initials={initialsOf(displayName, 'K')} uri={picture} tone="me" />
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
        <View className="flex-row items-center gap-2">
          <InboxButton />
          <SettingsAvatarButton />
        </View>
      </View>
      {title ? (
        <Heading size="3xl" bold accessibilityRole="header">
          {title}
        </Heading>
      ) : null}
    </View>
  );
}
