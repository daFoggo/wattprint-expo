import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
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
import { useSettledStore } from '@/stores/settled-actions-store';
export function WatchList({
  refreshControl,
  cachedBanner,
  visibleWatches,
  listedIds,
  setWatchId,
  addButton,
  canWrite,
  price,
}: {
  refreshControl: ReactElement;
  cachedBanner: ReactNode;
  visibleWatches: Watch[];
  /** Every watch the server lists, ended ones too: what an entry of Wappi's waits for. */
  listedIds: readonly string[];
  setWatchId: (id: string) => void;
  addButton: ReactNode;
  canWrite: boolean;
  price: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  // What Wappi just did shows before the list is re-read: its new alert, and not the one it removed.
  const settled = useSettledStore((state) => state.items);
  const dismiss = useSettledStore((state) => state.dismiss);
  const gone = useMemo(
    () =>
      new Set(
        settled.flatMap((entry) =>
          entry.ref &&
          (entry.kind === 'cancel_watch' || (entry.kind === 'create_watch' && entry.undone))
            ? [entry.ref]
            : [],
        ),
      ),
    [settled],
  );
  const rows = visibleWatches.filter((item) => !gone.has(item.id));
  const saving = settled.filter(
    (entry) =>
      entry.kind === 'create_watch' &&
      !entry.undone &&
      entry.ref &&
      !listedIds.includes(entry.ref) &&
      !rows.some((item) => item.id === entry.ref),
  );
  // Once the list shows an alert Wappi saved, the entry has done its work and must not return.
  useEffect(() => {
    for (const entry of settled)
      if (
        entry.kind === 'create_watch' &&
        !entry.undone &&
        entry.ref &&
        listedIds.includes(entry.ref)
      )
        dismiss(entry.id);
  }, [settled, listedIds, dismiss]);
  // An entry that hides a watch has done its work once the list no longer shows that watch.
  useEffect(() => {
    for (const entry of settled)
      if (entry.ref && gone.has(entry.ref) && !visibleWatches.some((item) => item.id === entry.ref))
        dismiss(entry.id);
  }, [settled, visibleWatches, gone, dismiss]);
  return (
    <ScrollView contentContainerClassName="grow gap-3 px-4 pb-8" refreshControl={refreshControl}>
      {cachedBanner}
      {rows.length || saving.length ? (
        <ListGroup>
          {saving.map((entry) => (
            <ActionRow
              key={entry.id}
              title={entry.title}
              subtitle={entry.detail ?? undefined}
              value={
                <Badge variant="outline">
                  <BadgeText>{t('alerts.watch.settling')}</BadgeText>
                </Badge>
              }
            />
          ))}
          {rows.map((item) => (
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
