import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DetailHeader } from '@/components/layout/detail-header';
import { ListGroup, ListRow, RowChevron } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { useSessions } from '@/features/profile/hooks/use-account';
import { useEndOtherSessions, useEndSession } from '@/features/profile/hooks/use-account-mutations';
import type { AccountSession } from '@/features/profile/schemas';
import { formatAccountError } from '@/features/profile/step-up-error';
import { formatVnDayLabel } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import { Icon } from '@/components/ui/icon';
import { DevicesIcon } from '@/screens/settings/components/settings-icons';

function formatRelativeTime(iso: string, locale: string, now = Date.now()): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  if (typeof Intl.RelativeTimeFormat !== 'function') {
    return formatVnDayLabel(ms, locale, {
      day: 'numeric',
      month: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
  const days = (now - ms) / 86_400_000;
  if (days >= 7) {
    const sameYear =
      formatVnDayLabel(ms, locale, { year: 'numeric' }) ===
      formatVnDayLabel(now, locale, { year: 'numeric' });
    return formatVnDayLabel(ms, locale, {
      day: 'numeric',
      month: 'short',
      year: sameYear ? undefined : 'numeric',
    });
  }
  const diffSec = -Math.floor(Math.max(0, now - ms) / 1000);
  const abs = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (abs < 60) return rtf.format(diffSec, 'second');
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  return rtf.format(Math.ceil(diffSec / 86_400), 'day');
}

/** The session rows and the "sign out others" button. */
function SessionsSkeleton() {
  return (
    <View className="gap-6 px-4 pt-2">
      <ListGroup>
        {[0, 1, 2].map((row) => (
          <View key={row} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <Icon as={DevicesIcon} size="xl" className="text-primary-strong" />
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-32" />
                <Bone className="h-5 w-44" />
              </View>
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
      <Skeleton>
        <Bone className="h-12 w-full" />
      </Skeleton>
    </View>
  );
}

export default function SessionsScreen() {
  const { t, i18n } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  const sessions = useSessions();
  const endSession = useEndSession();
  const endOtherSessions = useEndOtherSessions();

  const [selected, setSelected] = useState<AccountSession | null>(null);
  const [signOutOthersOpen, setSignOutOthersOpen] = useState(false);

  const clientLabel = (clients: string[]) => {
    if (clients.length === 0) return t('account.sessionsScreen.unknownClient');
    return clients
      .map((id) =>
        t(`account.sessionsScreen.clients.${id}`, {
          defaultValue: id,
        }),
      )
      .join(', ');
  };

  const handleConfirmEnd = async () => {
    if (!selected) return;
    const target = selected;
    try {
      await endSession.mutateAsync(target.id);
      setSelected(null);
      showSnackbar(t('account.sessionsScreen.endedOne'));
    } catch (error) {
      setSelected(null);
      showSnackbar(formatAccountError(error, t));
    }
  };

  const handleConfirmEndOthers = async () => {
    try {
      await endOtherSessions.mutateAsync();
      setSignOutOthersOpen(false);
      showSnackbar(t('account.sessionsScreen.endedOthers'));
    } catch (error) {
      setSignOutOthersOpen(false);
      showSnackbar(formatAccountError(error, t));
    }
  };

  const renderBody = () => {
    if (!sessions.data) {
      if (sessions.isError) {
        return <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />;
      }
      if (sessions.fetchStatus === 'paused') return <OfflineState />;
      return <SessionsSkeleton />;
    }

    if (sessions.data.length === 0) {
      return <EmptyState title={t('account.sessionsScreen.empty')} />;
    }

    const hasOthers = sessions.data.some((s) => !s.current);

    return (
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {sessions.isError ? (
          <ErrorState
            className="flex-none"
            error={sessions.error}
            onRetry={() => void sessions.refetch()}
          />
        ) : null}

        <ListGroup>
          {sessions.data.map((session) => {
            const title = clientLabel(session.clients);
            const lastAccess = formatRelativeTime(session.last_access, i18n.language);
            const subtitle = session.ip ? `${session.ip} · ${lastAccess}` : lastAccess;

            if (session.current) {
              return (
                <ListRow
                  key={session.id}
                  icon={DevicesIcon}
                  title={title}
                  subtitle={subtitle}
                  size="tall"
                  trailing={
                    <Badge variant="success">
                      <BadgeText>{t('account.sessionsScreen.current')}</BadgeText>
                    </Badge>
                  }
                />
              );
            }

            return (
              <ListRow
                key={session.id}
                icon={DevicesIcon}
                title={title}
                subtitle={subtitle}
                size="tall"
                trailing="chevron"
                onPress={() => setSelected(session)}
              />
            );
          })}
        </ListGroup>

        {hasOthers ? (
          <Button
            variant="outline"
            size="lg"
            isDisabled={endOtherSessions.isPending}
            onPress={() => setSignOutOthersOpen(true)}
          >
            {endOtherSessions.isPending ? <ButtonSpinner /> : null}
            <ButtonText>{t('account.sessionsScreen.signOutOthers')}</ButtonText>
          </Button>
        ) : null}
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('account.sessionsScreen.title')}
          backLabel={t('settings.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}

      <ConfirmDialog
        open={selected !== null}
        title={t('account.sessionsScreen.endTitle')}
        body={
          selected
            ? t('account.sessionsScreen.endBody', {
                client: clientLabel(selected.clients),
                ip: selected.ip,
              })
            : ''
        }
        confirmLabel={t('account.sessionsScreen.endConfirm')}
        cancelLabel={t('account.sessionsScreen.endCancel')}
        tone="danger"
        busy={endSession.isPending}
        onConfirm={() => void handleConfirmEnd()}
        onCancel={() => setSelected(null)}
      />

      <ConfirmDialog
        open={signOutOthersOpen}
        title={t('account.sessionsScreen.signOutOthersTitle')}
        body={t('account.sessionsScreen.signOutOthersBody')}
        confirmLabel={t('account.sessionsScreen.signOutOthersConfirm')}
        cancelLabel={t('account.sessionsScreen.endCancel')}
        tone="danger"
        busy={endOtherSessions.isPending}
        onConfirm={() => void handleConfirmEndOthers()}
        onCancel={() => setSignOutOthersOpen(false)}
      />
    </View>
  );
}
