import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import type { ReactElement, ReactNode } from 'react';

import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';
import { type Watch } from '@/features/alerts/schemas';
import { watchSubtitle } from '@/features/alerts/presentation';
import { useLocale } from '@/i18n/use-locale';
export function WatchList({
  refreshControl,
  cachedBanner,
  visibleWatches,
  setWatchId,
  addButton,
  canWrite,
  price,
}: {
  refreshControl: ReactElement;
  cachedBanner: ReactNode;
  visibleWatches: Watch[];
  setWatchId: (id: string) => void;
  addButton: ReactNode;
  canWrite: boolean;
  price: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <ScrollView contentContainerClassName="grow gap-3 px-4 pb-8" refreshControl={refreshControl}>
      {cachedBanner}
      {visibleWatches.length ? (
        <ListGroup>
          {visibleWatches.map((item) => (
            <ActionRow
              key={item.id}
              title={item.label}
              subtitle={watchSubtitle(item, locale, price, t)}
              value={
                <Badge variant={item.status === 'broken' ? 'warning' : 'success'}>
                  <BadgeText>{t(`alerts.watch.status.${item.status}`)}</BadgeText>
                </Badge>
              }
              onPress={() => setWatchId(item.id)}
            />
          ))}
        </ListGroup>
      ) : (
        <EmptyState
          title={t('alerts.emptyWatches')}
          art={<WappiAvatar state="playful" size={96} />}
        >
          {addButton}
          <Button variant="link" onPress={() => router.push('/wappi')}>
            <ButtonText>{t('alerts.askWappi')}</ButtonText>
          </Button>
        </EmptyState>
      )}
      {canWrite ? (
        <ListGroup>
          <ActionRow
            title={t('alerts.automatic')}
            onPress={() => router.push('/settings/notifications')}
          />
        </ListGroup>
      ) : null}
    </ScrollView>
  );
}
