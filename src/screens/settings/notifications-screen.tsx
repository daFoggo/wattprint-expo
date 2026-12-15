import { useIsMutating, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { SwitchRow } from '@/components/shared/switch-row';
import { InboxIcon, MailIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { usePushPermission } from '@/features/notifications/hooks/use-push-permission';
import { useUpdateNotificationPreference } from '@/features/notifications/hooks/use-update-notification-preference';
import { notificationKeys, notificationQuery } from '@/features/notifications/queries';
import type { NotificationPreferencesPatch } from '@/features/notifications/schemas';
import { useSetConsent } from '@/features/privacy/hooks/use-privacy-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { consentsQuery } from '@/features/privacy/queries';
import { useCurrentAccount } from '@/features/profile/hooks/use-current-account';
import { showSnackbar } from '@/stores/snackbar-store';
import { QueryState } from '@/components/states/query-state';
import { DetailScreen } from '@/components/layout/detail-screen';
import { EmailConsentSheet } from '@/features/privacy/components/email-consent-sheet';

const preferenceMutation = { mutationKey: notificationKeys.preferences(), exact: true };

function EmailRowSkeleton() {
  const { t } = useTranslation();
  return (
    <InfoRow
      icon={MailIcon}
      title={t('notifications.email.title')}
      trailing="chevron"
      value={
        <Skeleton>
          <Bone className="h-6 w-16" />
        </Skeleton>
      }
    />
  );
}

/** `SwitchRow`s with their real text; only the switches wait. */
function SwitchesSkeleton({ names }: { names: ('anomaly' | 'weekly' | 'tier')[] }) {
  const { t } = useTranslation();
  return (
    <Skeleton>
      <ListGroup>
        {names.map((name) => (
          <View key={name} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <View className="min-w-0 flex-1 gap-1">
              <Text size="md" className="text-foreground font-semibold">
                {t(`notifications.${name}.title`)}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t(`notifications.${name}.subtitle`)}
              </Text>
            </View>
            <Bone className="h-7 w-12" />
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}

export function NotificationsSettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { email, guest: isGuest } = useCurrentAccount();
  const { permission, enable, requestOnToggle } = usePushPermission(Boolean(email) && !isGuest);
  const showDeviceRow = Platform.OS === 'android';

  const prefs = useQuery(notificationQuery());
  const consents = useQuery(consentsQuery());
  const updatePref = useUpdateNotificationPreference();
  const client = useQueryClient();
  const mutatingPrefs = useIsMutating(preferenceMutation) > 0;
  const savingPrefs = updatePref.isPending || mutatingPrefs;
  const prefsDisabled = isGuest || savingPrefs;
  const setConsent = useSetConsent();

  const [emailSheetOpen, setEmailSheetOpen] = useState(false);

  const failed = [prefs, consents].filter((q) => q.isError && q.data !== undefined);
  const retry = () => {
    for (const q of failed) void q.refetch();
  };

  // Error and offline take the whole screen; while pending, only the switches wait.
  if (prefs.data === undefined && (prefs.isError || prefs.fetchStatus === 'paused')) {
    return (
      <DetailScreen
        onBack={() => router.back()}
        backLabel={t('notifications.back')}
        title={t('notifications.title')}
      >
        <View className="flex-1 px-4">
          <QueryState query={prefs} skeleton={null} />
        </View>
      </DetailScreen>
    );
  }

  const emailGranted = consents.data?.some((c) => c.purpose === 'email' && c.granted) ?? false;
  const consentsPending =
    consents.data === undefined && !consents.isError && consents.fetchStatus !== 'paused';

  const handleToggle = (patch: NotificationPreferencesPatch) => {
    if (isGuest || client.isMutating(preferenceMutation)) return;
    if (Object.values(patch).some(Boolean)) requestOnToggle();
    updatePref.mutate(patch, {
      onError: () => showSnackbar(t('notifications.saveFailed')),
    });
  };

  const handleToggleEmail = (granted: boolean) => {
    if (isGuest || consents.data === undefined || setConsent.isPending) return;
    setConsent.mutate(
      { purpose: 'email', granted },
      {
        onSuccess: () => showSnackbar(t('notifications.email.saved')),
        onError: (error) => showSnackbar(t(privacyErrorKey(error))),
      },
    );
  };

  return (
    <DetailScreen
      onBack={() => router.back()}
      backLabel={t('notifications.back')}
      title={t('notifications.title')}
    >
      <ScrollView
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {failed.length > 0 ? (
          <ErrorState className="flex-none" error={failed[0].error} onRetry={retry} />
        ) : null}

        {isGuest ? <Banner tone="info">{t('notifications.guestHint')}</Banner> : null}

        {showDeviceRow || consents.data !== undefined || consentsPending ? (
          <ListGroup>
            {showDeviceRow ? (
              isGuest || permission === undefined || permission === 'on' ? (
                <InfoRow
                  icon={InboxIcon}
                  title={t('notifications.device.title')}
                  value={
                    !isGuest && permission === 'on'
                      ? t('notifications.device.on')
                      : t('notifications.device.off')
                  }
                />
              ) : (
                <ActionRow
                  icon={InboxIcon}
                  title={t('notifications.device.title')}
                  value={t('notifications.device.off')}
                  onPress={enable}
                  trailing="chevron"
                />
              )
            ) : null}
            {consents.data !== undefined ? (
              <ActionRow
                icon={MailIcon}
                title={t('notifications.email.title')}
                value={
                  emailGranted ? t('notifications.email.allowed') : t('notifications.email.off')
                }
                disabled={isGuest}
                onPress={isGuest ? undefined : () => setEmailSheetOpen(true)}
                trailing={isGuest ? 'none' : 'chevron'}
              />
            ) : consentsPending ? (
              <EmailRowSkeleton />
            ) : null}
          </ListGroup>
        ) : null}

        {consents.data === undefined ? (
          <QueryState className="flex-none" query={consents} skeleton={null} />
        ) : !isGuest && !emailGranted ? (
          <Banner tone="info">{t('notifications.email.offHint')}</Banner>
        ) : null}

        <View className="gap-2">
          <Text size="sm" className="text-muted-foreground px-2 font-semibold">
            {t('notifications.alertsSection')}
          </Text>
          {prefs.data ? (
            <ListGroup>
              <SwitchRow
                title={t('notifications.anomaly.title')}
                subtitle={t('notifications.anomaly.subtitle')}
                value={prefs.data.notifyAnomaly}
                disabled={prefsDisabled}
                onValueChange={(value) => handleToggle({ notifyAnomaly: value })}
              />
            </ListGroup>
          ) : (
            <SwitchesSkeleton names={['anomaly']} />
          )}
        </View>

        <View className="gap-2">
          <Text size="sm" className="text-muted-foreground px-2 font-semibold">
            {t('notifications.summarySection')}
          </Text>
          {prefs.data ? (
            <ListGroup>
              <SwitchRow
                title={t('notifications.weekly.title')}
                subtitle={t('notifications.weekly.subtitle')}
                value={prefs.data.weeklySummary}
                disabled={prefsDisabled}
                onValueChange={(value) => handleToggle({ weeklySummary: value })}
              />
              <SwitchRow
                title={t('notifications.tier.title')}
                subtitle={t('notifications.tier.subtitle')}
                value={prefs.data.notifyTier}
                disabled={prefsDisabled}
                onValueChange={(value) => handleToggle({ notifyTier: value })}
              />
            </ListGroup>
          ) : (
            <SwitchesSkeleton names={['weekly', 'tier']} />
          )}
        </View>
      </ScrollView>

      <EmailConsentSheet
        open={emailSheetOpen && consents.data !== undefined}
        onClose={() => setEmailSheetOpen(false)}
        granted={emailGranted}
        disabled={isGuest || setConsent.isPending}
        onToggle={handleToggleEmail}
      />
    </DetailScreen>
  );
}
