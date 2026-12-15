import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppHeaderView } from '@/components/layout/app-header-view';
import { Avatar } from '@/components/shared/avatar';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { InboxIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { homeQuery } from '@/features/household/queries';
import { inboxQuery } from '@/features/notifications/queries';
import { useCurrentAccount } from '@/features/profile/hooks/use-current-account';
import { useMyPicture } from '@/features/profile/hooks/use-my-picture';
import { initialsOf } from '@/lib/initials';

export function InboxButton() {
  const { t } = useTranslation();
  const { notificationId: id } = useCurrentAccount();
  const inbox = useQuery(inboxQuery(Boolean(id)));
  const hasUnread = Boolean(inbox.data?.some((item) => item.read_at === null));

  return (
    <RoundIconButton
      variant="ghost"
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
  const { email, fullName, guest } = useCurrentAccount();
  const displayName = guest ? t('settings.guest.name') : fullName || email;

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
  const home = useQuery(homeQuery());

  return (
    <AppHeaderView
      homeName={home.data?.name ?? ''}
      title={title}
      trailing={
        <>
          <InboxButton />
          <SettingsAvatarButton />
        </>
      }
    />
  );
}
