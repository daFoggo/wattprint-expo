import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import type { UseQueryResult } from '@tanstack/react-query';

import { SCREEN } from '@/components/layout/spacing';
import { Avatar } from '@/components/shared/avatar';
import { Banner } from '@/components/shared/banner';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Card } from '@/components/ui/card';
import { EditIcon, GlobeIcon, LinkIcon, MailIcon, TrashIcon } from '@/components/ui/icon';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { type SupportedLanguage } from '@/i18n';
import { initialsOf } from '@/lib/initials';
import { DevicesIcon, KeyIcon, ShieldLockIcon } from '@/components/shared/icons';
import type { Account, Me } from '@/features/profile/schemas';

const noop = () => undefined;

/** The avatar, name and email of the profile card. */
function ProfileCardSkeleton() {
  return (
    <Skeleton>
      <Card>
        <View className="flex-row items-center gap-3">
          <Bone className="size-10" />
          <View className="flex-1 gap-1">
            <Bone className="h-7 w-36" />
            <Bone className="h-5 w-48" />
          </View>
        </View>
      </Card>
    </Skeleton>
  );
}

/** The value at the end of a row that waits for the account. */
function ValueSkeleton() {
  return (
    <Skeleton>
      <Bone className="h-5 w-16" />
    </Skeleton>
  );
}

export function AccountDetails({
  me,
  account,
  guest,
  picture,
  busy,
  currentLanguage,
  sessionsWarning,
  deleteHasMembers,
  deleteOfflineError,
  onEdit,
  onSecurityAction,
  onDelete,
}: {
  me: UseQueryResult<Me>;
  account: UseQueryResult<Account>;
  guest: boolean;
  picture: string | null | undefined;
  busy: boolean;
  currentLanguage: SupportedLanguage;
  sessionsWarning: boolean;
  deleteHasMembers: boolean;
  deleteOfflineError: string | null;
  onEdit: (kind: 'name' | 'email' | 'password' | 'language') => void;
  onSecurityAction: (action: 'toggle-totp' | 'toggle-google') => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const hasPassword = account.data?.has_password ?? true;
  const totpEnabled = account.data?.totp_enabled ?? false;
  const googleLinked = account.data?.google_linked ?? false;
  if (!me.data) {
    if (me.isError) return <ErrorState error={me.error} onRetry={() => void me.refetch()} />;
    if (me.fetchStatus === 'paused') return <OfflineState />;
  }

  const accountReady = !guest && Boolean(account.data);
  const accountPending =
    !guest && !account.data && !account.isError && account.fetchStatus !== 'paused';
  const email = account.data?.email ?? me.data?.email ?? '';
  const fullName = (account.data?.full_name ?? me.data?.full_name)?.trim() || null;
  const displayName = guest ? t('settings.guest.name') : (fullName ?? email);

  const actionDisabled = guest || busy;
  const needsAccountDisabled = guest || !accountReady || busy;
  const googleUnlinkDisabled = accountReady && googleLinked && !hasPassword;

  return (
    <ScrollView className="flex-1" contentContainerClassName={SCREEN}>
      {me.isError ? (
        <ErrorState className="flex-none" error={me.error} onRetry={() => void me.refetch()} />
      ) : !guest && account.isError ? (
        <ErrorState
          className="flex-none"
          error={account.error}
          onRetry={() => void account.refetch()}
        />
      ) : !guest && !account.data && account.fetchStatus === 'paused' ? (
        <OfflineState className="flex-none" />
      ) : null}

      {me.data ? (
        <Card>
          <View className="flex-row items-center gap-3">
            <Avatar initials={initialsOf(displayName, 'K')} uri={picture} tone="me" />
            <View className="min-w-0 flex-1 gap-1">
              <Text size="lg" className="text-foreground font-semibold">
                {displayName}
              </Text>
              {!guest ? (
                <Text size="sm" className="text-muted-foreground">
                  {email}
                </Text>
              ) : null}
            </View>
          </View>
        </Card>
      ) : (
        <ProfileCardSkeleton />
      )}

      {guest ? <Banner tone="info">{t('settings.guest.accountHint')}</Banner> : null}

      <ListGroup>
        <ListRow
          icon={EditIcon}
          title={t('account.editName')}
          value={
            !guest && fullName ? (
              <Text size="sm" className="text-muted-foreground">
                {fullName}
              </Text>
            ) : undefined
          }
          disabled={actionDisabled || !me.data}
          trailing={guest ? 'none' : 'chevron'}
          onPress={guest ? noop : () => onEdit('name')}
        />
        <ListRow
          icon={MailIcon}
          title={t('account.email.row')}
          value={
            accountReady ? (
              <Text size="sm" className="text-muted-foreground">
                {email}
              </Text>
            ) : accountPending ? (
              <ValueSkeleton />
            ) : undefined
          }
          disabled={needsAccountDisabled}
          trailing={needsAccountDisabled ? 'none' : 'chevron'}
          onPress={needsAccountDisabled ? noop : () => onEdit('email')}
        />
        <ListRow
          icon={KeyIcon}
          title={
            accountReady && !hasPassword ? t('account.passwordSheet.setRow') : t('account.password')
          }
          disabled={needsAccountDisabled}
          trailing={needsAccountDisabled ? 'none' : 'chevron'}
          onPress={needsAccountDisabled ? noop : () => onEdit('password')}
        />
        <ListRow
          icon={ShieldLockIcon}
          title={t('account.twoFactor')}
          value={
            accountReady ? (
              <Text size="sm" className="text-muted-foreground">
                {totpEnabled ? t('account.status.on') : t('account.status.off')}
              </Text>
            ) : accountPending ? (
              <ValueSkeleton />
            ) : undefined
          }
          disabled={needsAccountDisabled}
          trailing={needsAccountDisabled ? 'none' : 'chevron'}
          onPress={needsAccountDisabled ? noop : () => onSecurityAction('toggle-totp')}
        />
        <ListRow
          icon={LinkIcon}
          title={t('account.google.row')}
          subtitle={googleUnlinkDisabled ? t('account.google.needPassword') : undefined}
          value={
            accountReady ? (
              <Text size="sm" className="text-muted-foreground">
                {googleLinked ? t('account.google.linked') : t('account.google.notLinked')}
              </Text>
            ) : accountPending ? (
              <ValueSkeleton />
            ) : undefined
          }
          disabled={needsAccountDisabled || googleUnlinkDisabled}
          trailing={needsAccountDisabled || googleUnlinkDisabled ? 'none' : 'chevron'}
          onPress={
            needsAccountDisabled || googleUnlinkDisabled
              ? noop
              : () => onSecurityAction('toggle-google')
          }
        />
        <ListRow
          icon={DevicesIcon}
          title={t('account.sessions')}
          disabled={guest}
          trailing={guest ? 'none' : 'chevron'}
          onPress={guest ? noop : () => router.push('/settings/sessions')}
        />
        <ListRow
          icon={GlobeIcon}
          title={t('account.language')}
          value={
            <Text size="sm" className="text-muted-foreground">
              {t(`languages.${currentLanguage}`)}
            </Text>
          }
          onPress={() => onEdit('language')}
        />
      </ListGroup>

      {sessionsWarning ? (
        <View className="gap-2">
          <Banner tone="warning">{t('account.sessionsScreen.revocationIncomplete')}</Banner>
          <Button variant="outline" onPress={() => router.push('/settings/sessions')}>
            <ButtonText>{t('account.sessionsScreen.view')}</ButtonText>
          </Button>
        </View>
      ) : null}
      {deleteHasMembers ? (
        <View className="gap-2">
          <Banner tone="error">{t('account.delete.errors.homeHasMembers')}</Banner>
          <Button variant="outline" onPress={() => router.push('/settings/home')}>
            <ButtonText>{t('account.delete.manageMembers')}</ButtonText>
          </Button>
        </View>
      ) : null}
      {deleteOfflineError ? <Banner tone="error">{deleteOfflineError}</Banner> : null}

      <ListGroup>
        <ListRow
          icon={TrashIcon}
          title={t('account.delete.title')}
          subtitle={t('account.delete.subtitle')}
          tone="danger"
          size="tall"
          trailing="none"
          disabled={needsAccountDisabled}
          onPress={needsAccountDisabled ? noop : onDelete}
        />
      </ListGroup>
    </ScrollView>
  );
}
