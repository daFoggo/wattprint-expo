import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { SectionLabel } from '@/components/shared/section-label';
import { Avatar } from '@/components/shared/avatar';
import { DetailHeader } from '@/components/layout/detail-header';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { ChevronRightIcon, Icon, InboxIcon, InfoIcon, MoonIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { isGuestEmail } from '@/features/auth/guest';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { homeQuery, membersQuery } from '@/features/household/queries';
import { useMyPicture } from '@/features/profile/hooks/use-my-picture';
import { useMe } from '@/features/profile/hooks/use-me';
import { initialsOf } from '@/lib/initials';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';

import { AboutSheet } from '@/screens/settings/components/about';
import { AppearanceSheet } from '@/screens/settings/components/appearance';
import { BoltIcon, HomeIcon, ShieldIcon } from '@/screens/settings/components/settings-icons';

const noop = () => undefined;

function AccountRowSkeleton() {
  const { t } = useTranslation();
  return (
    <ListGroup>
      <View className="min-h-16 flex-row items-center gap-3 px-4 py-2">
        <Skeleton>
          <Bone className="size-10" />
        </Skeleton>
        <View className="flex-1 gap-1">
          <Skeleton>
            <Bone className="h-6 w-36" />
          </Skeleton>
          <Text size="sm" className="text-muted-foreground">
            {t('settings.accountSubtitle')}
          </Text>
        </View>
        <Icon as={ChevronRightIcon} size="md" className="text-muted-foreground" />
      </View>
    </ListGroup>
  );
}

/** The home and billing day rows. */
function HomeRowsSkeleton() {
  const { t } = useTranslation();
  return (
    <ListGroup>
      <View className="min-h-14 flex-row items-center gap-3 px-4 py-2">
        <Icon as={HomeIcon} size="xl" className="text-primary-strong" />
        <Skeleton className="flex-1 flex-row items-center justify-between">
          <Bone className="h-6 w-32" />
          <Bone className="h-5 w-20" />
        </Skeleton>
        <Icon as={ChevronRightIcon} size="md" className="text-muted-foreground" />
      </View>
      <ListRow
        icon={BoltIcon}
        title={t('settings.electricityInfo')}
        trailing="chevron"
        value={
          <Skeleton>
            <Bone className="h-5 w-24" />
          </Skeleton>
        }
      />
    </ListGroup>
  );
}

export default function SettingsScreen() {
  const picture = useMyPicture();
  const { t } = useTranslation();
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  const authUser = useAuthStore((s) => s.user);
  const theme = usePreferencesStore((s) => s.theme);
  const me = useMe();
  const signOut = useSignOut();
  const home = useQuery(homeQuery());
  const homeId = home.data?.id ?? '';
  const members = useQuery({
    ...membersQuery(homeId),
    enabled: homeId.length > 0,
  });

  const retry = () => {
    if (me.isError) void me.refetch();
    if (home.isError) void home.refetch();
    if (members.isError && homeId.length > 0) void members.refetch();
  };

  const renderBody = () => {
    if (!me.data) {
      if (me.isError) return <ErrorState error={me.error} onRetry={retry} />;
      if (me.fetchStatus === 'paused') return <OfflineState />;
    }

    const guest = isGuestEmail(me.data?.email ?? authUser?.email);
    const displayName = guest
      ? t('settings.guest.name')
      : me.data?.full_name?.trim() || me.data?.email || '';
    const homePending = home.data === undefined && !home.isError && home.fetchStatus !== 'paused';
    const memberCount = members.data ? members.data.length : null;
    const version = Constants.expoConfig?.version ?? '0.0.0';
    const refreshError = me.isError ? me.error : home.isError ? home.error : null;

    return (
      <ScrollView className="flex-1" contentContainerClassName={SCREEN}>
        {refreshError ? (
          <ErrorState className="flex-none" error={refreshError} onRetry={retry} />
        ) : null}

        {me.data ? (
          <ListGroup>
            <ListRow
              testID="settings-account-row"
              size="tall"
              leading={<Avatar initials={initialsOf(displayName, 'K')} uri={picture} tone="me" />}
              title={displayName}
              subtitle={guest ? t('settings.guest.accountHint') : t('settings.accountSubtitle')}
              onPress={() => router.push('/settings/account')}
            />
          </ListGroup>
        ) : (
          <AccountRowSkeleton />
        )}

        <View className="gap-2">
          <SectionLabel>{t('settings.groups.home')}</SectionLabel>
          {homePending ? (
            <HomeRowsSkeleton />
          ) : (
            <ListGroup>
              <ListRow
                icon={HomeIcon}
                title={home.data?.name ?? t('settings.noHome')}
                value={
                  memberCount !== null ? (
                    <Text size="sm" className="text-muted-foreground tabular-nums">
                      {t('settings.membersCount', { count: memberCount })}
                    </Text>
                  ) : undefined
                }
                onPress={() => router.push('/settings/home')}
              />
              <ListRow
                icon={BoltIcon}
                title={t('settings.electricityInfo')}
                subtitle={
                  home.data
                    ? t('settings.billingDay', { day: home.data.profile.billingDay })
                    : undefined
                }
                onPress={() => router.push('/settings/home')}
              />
            </ListGroup>
          )}
        </View>

        <View className="gap-2">
          <SectionLabel>{t('settings.groups.app')}</SectionLabel>
          <ListGroup>
            <ListRow
              testID="settings-notifications-row"
              icon={InboxIcon}
              title={t('settings.notifications')}
              subtitle={guest ? t('settings.guest.notificationsHint') : undefined}
              disabled={guest}
              trailing={guest ? 'none' : 'chevron'}
              onPress={guest ? noop : () => router.push('/settings/notifications')}
            />
            <ListRow
              icon={ShieldIcon}
              title={t('settings.privacy')}
              onPress={() => router.push('/settings/privacy')}
            />
            <ListRow
              icon={MoonIcon}
              title={t('settings.appearance')}
              value={
                <Text size="sm" className="text-muted-foreground">
                  {t(`settings.theme.${theme}`)}
                </Text>
              }
              onPress={() => setAppearanceOpen(true)}
            />
            <ListRow
              icon={InfoIcon}
              title={t('settings.about')}
              onPress={() => setAboutOpen(true)}
            />
          </ListGroup>
        </View>

        <Button
          variant="outline"
          size="lg"
          isDisabled={signOut.isPending}
          onPress={() => signOut.mutate()}
          className="w-full"
        >
          <ButtonText>{t('account.signOut')}</ButtonText>
        </Button>

        <Text size="xs" className="text-muted-foreground pt-2 text-center tabular-nums">
          {`WattPrint ${version}`}
        </Text>
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('settings.title')}
          backLabel={t('settings.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}
      <AppearanceSheet open={appearanceOpen} onClose={() => setAppearanceOpen(false)} />
      <AboutSheet open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </View>
  );
}
