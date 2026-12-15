import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DetailScreen } from '@/components/layout/detail-screen';
import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { sessionsQuery } from '@/features/profile/queries';
import { useEndOtherSessions, useEndSession } from '@/features/profile/hooks/use-account-mutations';
import type { AccountSession } from '@/features/profile/schemas';
import { formatAccountError } from '@/features/profile/errors';
import { showSnackbar } from '@/stores/snackbar-store';
import { DevicesIcon } from '@/components/shared/icons';
import { formatRelativeTime } from '@/features/profile/session-time';
import { QueryState } from '@/components/states/query-state';
import { useLocale } from '@/i18n/use-locale';

import { SessionsSkeleton } from './components/sessions-skeleton';

export function SessionsScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { bottom } = useSafeAreaInsets();
  const sessions = useQuery(sessionsQuery());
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
    if (!sessions.data) return <QueryState query={sessions} skeleton={<SessionsSkeleton />} />;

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
            const lastAccess = formatRelativeTime(session.lastAccess, locale);
            const subtitle = session.ip ? `${session.ip} · ${lastAccess}` : lastAccess;

            if (session.current) {
              return (
                <InfoRow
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
              <ActionRow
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
    <DetailScreen
      title={t('account.sessionsScreen.title')}
      backLabel={t('settings.back')}
      onBack={() => router.back()}
    >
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
    </DetailScreen>
  );
}
