import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState, type ElementType } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { ClockIcon, DownloadIcon, GlobeIcon } from '@/components/ui/icon';
import { homeQuery } from '@/features/household/queries';
import { useExportData } from '@/features/privacy/hooks/use-privacy-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { aiHomeQuery, consentsQuery, keptQuery, outboundQuery } from '@/features/privacy/queries';
import { showSnackbar } from '@/stores/snackbar-store';
import { useOnline } from '@/hooks/use-online';
import { OutboundDataSheet } from '@/features/privacy/components/outbound-data-sheet';
import { RetentionSheet } from '@/features/privacy/components/retention-sheet';
import { QueryState } from '@/components/states/query-state';
import { DetailScreen } from '@/components/layout/detail-screen';
import { countOutboundParties, summarizeRetention } from '@/features/privacy/summary';

import { WappiPrivacySection } from './components/wappi-privacy-section';
import { EraseHistoryFlow } from './components/erase-history-flow';
import { DeleteChatsRow } from './components/delete-chats-row';

/** An icon row whose value is still to come. */
function SummaryRowSkeleton({ icon, title }: { icon: ElementType; title: string }) {
  return (
    <ListGroup>
      <InfoRow
        icon={icon}
        title={title}
        trailing="chevron"
        value={
          <Skeleton>
            <Bone className="h-6 w-16" />
          </Skeleton>
        }
      />
    </ListGroup>
  );
}

export function PrivacySettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const online = useOnline();

  const home = useQuery(homeQuery());
  const consents = useQuery(consentsQuery());
  const outbound = useQuery(outboundQuery());
  const kept = useQuery(keptQuery());
  const aiHome = useQuery(aiHomeQuery());

  const exportData = useExportData();
  const [outboundOpen, setOutboundOpen] = useState(false);
  const [retentionOpen, setRetentionOpen] = useState(false);
  const queries = [home, consents, outbound, kept, aiHome];
  const failed = queries.filter((q) => q.isError && q.data !== undefined);
  const retry = () => {
    for (const q of failed) void q.refetch();
  };

  const distinctParties = countOutboundParties(outbound.data?.rows ?? []);
  const retentionSummary = summarizeRetention(kept.data?.levels ?? [], t);
  const isOwner = home.data?.role === 'owner' && !home.data.isDemo;
  const canErase = isOwner && kept.data?.can_erase === true;
  const showMappedError = (error: unknown) => {
    showSnackbar(t(privacyErrorKey(error)));
  };
  const handleExport = async () => {
    try {
      await exportData.mutateAsync();
      showSnackbar(t('privacy.export.done'));
    } catch (error) {
      showMappedError(error);
    }
  };
  return (
    <DetailScreen
      onBack={() => router.back()}
      backLabel={t('privacy.back')}
      title={t('privacy.title')}
    >
      <ScrollView
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {failed.length > 0 ? (
          <ErrorState className="flex-none" error={failed[0].error} onRetry={retry} />
        ) : null}

        <Banner tone="success">{t('privacy.statement')}</Banner>

        <WappiPrivacySection
          isOwner={isOwner}
          homeLoaded={home.data !== undefined}
          homeQueryState={home}
          consents={consents}
          aiHome={aiHome}
          online={online}
          onError={showMappedError}
        />
        {outbound.data === undefined ? (
          <QueryState
            className="flex-none"
            query={outbound}
            skeleton={<SummaryRowSkeleton icon={GlobeIcon} title={t('privacy.outbound.title')} />}
          />
        ) : (
          <ListGroup>
            <ActionRow
              icon={GlobeIcon}
              title={t('privacy.outbound.title')}
              value={t('privacy.outbound.places', { count: distinctParties })}
              onPress={() => setOutboundOpen(true)}
            />
          </ListGroup>
        )}

        {kept.data === undefined ? (
          <QueryState
            className="flex-none"
            query={kept}
            skeleton={<SummaryRowSkeleton icon={ClockIcon} title={t('privacy.kept.title')} />}
          />
        ) : kept.data ? (
          <ListGroup>
            <ActionRow
              icon={ClockIcon}
              title={t('privacy.kept.title')}
              value={retentionSummary}
              onPress={() => setRetentionOpen(true)}
            />
          </ListGroup>
        ) : null}

        <ListGroup>
          <ActionRow
            icon={DownloadIcon}
            title={t('privacy.export.title')}
            disabled={exportData.isPending}
            onPress={() => void handleExport()}
          />
        </ListGroup>

        <EraseHistoryFlow
          homeId={home.data?.id}
          online={online}
          canErase={canErase}
          showRestricted={kept.data?.can_erase === false}
        />
        <DeleteChatsRow homeId={home.data?.id} online={online} />
      </ScrollView>
      <OutboundDataSheet
        open={outboundOpen}
        onClose={() => setOutboundOpen(false)}
        rows={outbound.data?.rows ?? []}
        missing={outbound.data?.missing ?? null}
      />

      <RetentionSheet
        open={retentionOpen}
        onClose={() => setRetentionOpen(false)}
        kept={kept.data ?? null}
      />
    </DetailScreen>
  );
}
