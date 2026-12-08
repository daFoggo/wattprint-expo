import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/banner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DetailHeader } from '@/components/detail-header';
import { FormField } from '@/components/form-field';
import { ListGroup, ListRow } from '@/components/list-group';
import { RadioRow } from '@/components/radio-row';
import { SegmentedControl } from '@/components/segmented-control';
import { SheetHeader } from '@/components/sheet-header';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { ClockIcon, DownloadIcon, GlobeIcon, TrashIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { homeQuery } from '@/features/household/queries';
import {
  useEraseHistory,
  useExportData,
  useSetAiDetail,
  useSetConsent,
} from '@/features/privacy/hooks/use-privacy-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { aiHomeQuery, consentsQuery, keptQuery, outboundQuery } from '@/features/privacy/queries';
import { showSnackbar } from '@/stores/snackbar-store';

import { OutboundDataSheet, RetentionSheet } from './privacy-data';

type WappiLevel = 'off' | 'daily' | 'hourly';
type EraseScope = 'before' | 'all';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayVietnam(): string {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

function isValidCutoffDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  if (parsed.toISOString().slice(0, 10) !== value) return false;
  return value <= todayVietnam();
}

export function PrivacySettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();

  const home = useQuery(homeQuery());
  const consents = useQuery(consentsQuery());
  const outbound = useQuery(outboundQuery());
  const kept = useQuery(keptQuery());
  const aiHome = useQuery(aiHomeQuery());

  const setConsent = useSetConsent();
  const setAiDetail = useSetAiDetail();
  const eraseHistory = useEraseHistory();
  const exportData = useExportData();

  const [outboundOpen, setOutboundOpen] = useState(false);
  const [retentionOpen, setRetentionOpen] = useState(false);
  const [eraseSheetOpen, setEraseSheetOpen] = useState(false);
  const [eraseScope, setEraseScope] = useState<EraseScope>('before');
  const [cutoffDate, setCutoffDate] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<'history' | 'all' | null>(null);

  const queries = [home, consents, outbound, kept, aiHome];
  const failed = queries.filter((q) => q.isError);
  const retry = () => {
    for (const q of failed) void q.refetch();
  };

  const distinctParties = useMemo(() => {
    const rows = outbound.data?.rows ?? [];
    return new Set(rows.map((r) => r.party)).size;
  }, [outbound.data]);

  const retentionSummary = useMemo(() => {
    const levels = kept.data?.levels ?? [];
    if (levels.length === 0) return t('privacy.kept.none');
    if (levels.some((l) => l.keep_days === null)) return t('privacy.kept.forever');
    const maxDays = Math.max(...levels.map((l) => l.keep_days ?? 0));
    return t('privacy.kept.days', { days: maxDays });
  }, [kept.data, t]);

  if (consents.data === undefined) {
    return (
      <View className="bg-background flex-1 px-4">
        <DetailHeader
          onBack={() => router.back()}
          backLabel={t('privacy.back')}
          title={t('privacy.title')}
        />
        {consents.isError ? (
          <ErrorState error={consents.error} onRetry={retry} />
        ) : consents.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <LoadingState />
        )}
      </View>
    );
  }

  const wappiGranted = consents.data.find((c) => c.purpose === 'wappi')?.granted ?? false;
  const aiDetail = aiHome.data?.ai_detail_effective ?? 'daily';
  const currentWappiLevel: WappiLevel = !wappiGranted ? 'off' : aiDetail;
  const isOwner = home.data?.role === 'owner' && !home.data.isDemo;
  const canErase = isOwner && kept.data?.can_erase !== false;

  const showMappedError = (error: unknown) => {
    showSnackbar(t(privacyErrorKey(error) as 'privacy.errors.failed'));
  };

  const handleSelectWappi = async (next: WappiLevel) => {
    if (next === currentWappiLevel) return;
    try {
      if (next === 'off') {
        await setConsent.mutateAsync({ purpose: 'wappi', granted: false });
      } else {
        if (!wappiGranted) {
          await setConsent.mutateAsync({ purpose: 'wappi', granted: true });
        }
        if (isOwner && aiDetail !== next) {
          await setAiDetail.mutateAsync(next);
        }
      }
      showSnackbar(t('privacy.wappi.saved'));
    } catch (error) {
      showMappedError(error);
    }
  };

  const handleExport = async () => {
    try {
      await exportData.mutateAsync();
      showSnackbar(t('privacy.export.done'));
    } catch (error) {
      showMappedError(error);
    }
  };

  const handleContinueEraseHistory = () => {
    if (eraseScope === 'before' && !isValidCutoffDate(cutoffDate.trim())) {
      setDateError(t('privacy.eraseHistory.dateInvalid'));
      return;
    }
    setDateError(null);
    setEraseSheetOpen(false);
    setConfirmMode('history');
  };

  const handleConfirmErase = async () => {
    const before =
      confirmMode === 'history' && eraseScope === 'before' ? cutoffDate.trim() : undefined;
    try {
      await eraseHistory.mutateAsync(before);
      const doneKey = confirmMode === 'all' ? 'privacy.eraseAll.done' : 'privacy.eraseHistory.done';
      setConfirmMode(null);
      setCutoffDate('');
      showSnackbar(t(doneKey));
    } catch (error) {
      setConfirmMode(null);
      showMappedError(error);
    }
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4 pb-2">
        <DetailHeader
          onBack={() => router.back()}
          backLabel={t('privacy.back')}
          title={t('privacy.title')}
        />
      </View>

      <ScrollView
        contentContainerClassName="gap-4 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {failed.length > 0 ? (
          <ErrorState className="flex-none" error={failed[0].error} onRetry={retry} />
        ) : null}

        <Banner tone="success">{t('privacy.statement')}</Banner>

        <View className="gap-2">
          <Text size="sm" className="text-muted-foreground px-2 font-semibold">
            {t('privacy.wappiSection')}
          </Text>
          <ListGroup>
            <RadioRow
              title={t('privacy.wappi.off.title')}
              subtitle={t('privacy.wappi.off.subtitle')}
              selected={currentWappiLevel === 'off'}
              onPress={() => void handleSelectWappi('off')}
            />
            <RadioRow
              title={t('privacy.wappi.daily.title')}
              subtitle={t('privacy.wappi.daily.subtitle')}
              selected={currentWappiLevel === 'daily'}
              onPress={() => void handleSelectWappi('daily')}
            />
            <RadioRow
              title={t('privacy.wappi.hourly.title')}
              subtitle={t('privacy.wappi.hourly.subtitle')}
              selected={currentWappiLevel === 'hourly'}
              onPress={() => void handleSelectWappi('hourly')}
            />
          </ListGroup>
        </View>

        <ListGroup>
          <ListRow
            icon={GlobeIcon}
            title={t('privacy.outbound.title')}
            value={t('privacy.outbound.places', { count: distinctParties })}
            onPress={() => setOutboundOpen(true)}
          />
          <ListRow
            icon={ClockIcon}
            title={t('privacy.kept.title')}
            value={retentionSummary}
            onPress={() => setRetentionOpen(true)}
          />
          <ListRow
            icon={DownloadIcon}
            title={t('privacy.export.title')}
            disabled={exportData.isPending}
            onPress={() => void handleExport()}
          />
        </ListGroup>

        {canErase ? (
          <ListGroup>
            <ListRow
              icon={ClockIcon}
              tone="danger"
              size="tall"
              title={t('privacy.eraseHistory.title')}
              subtitle={t('privacy.eraseHistory.subtitle')}
              trailing="none"
              onPress={() => {
                setDateError(null);
                setEraseSheetOpen(true);
              }}
            />
            <ListRow
              icon={TrashIcon}
              tone="danger"
              size="tall"
              title={t('privacy.eraseAll.title')}
              subtitle={t('privacy.eraseAll.subtitle')}
              trailing="none"
              onPress={() => setConfirmMode('all')}
            />
          </ListGroup>
        ) : null}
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

      <Actionsheet isOpen={eraseSheetOpen} onClose={() => setEraseSheetOpen(false)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <SheetHeader
            title={t('privacy.eraseHistory.sheetTitle')}
            onClose={() => setEraseSheetOpen(false)}
            closeLabel={t('privacy.close')}
          />
          <View className="w-full gap-4 px-4 pb-6">
            <SegmentedControl
              value={eraseScope}
              options={[
                { value: 'before', label: t('privacy.eraseHistory.before') },
                { value: 'all', label: t('privacy.eraseHistory.all') },
              ]}
              onChange={(next) => {
                setEraseScope(next);
                setDateError(null);
              }}
            />
            {eraseScope === 'before' ? (
              <FormField hint={t('privacy.eraseHistory.dateHint')} error={dateError ?? undefined}>
                <Input isInvalid={dateError !== null}>
                  <InputField
                    value={cutoffDate}
                    onChangeText={(value) => {
                      setCutoffDate(value);
                      setDateError(null);
                    }}
                    placeholder={t('privacy.eraseHistory.datePlaceholder')}
                    accessibilityLabel={t('privacy.eraseHistory.datePlaceholder')}
                  />
                </Input>
              </FormField>
            ) : null}
            <Button variant="destructive" onPress={handleContinueEraseHistory}>
              <ButtonText>{t('privacy.eraseHistory.continue')}</ButtonText>
            </Button>
          </View>
        </ActionsheetContent>
      </Actionsheet>

      <ConfirmDialog
        open={confirmMode !== null}
        title={
          confirmMode === 'all'
            ? t('privacy.eraseAll.dialogTitle')
            : t('privacy.eraseHistory.dialogTitle')
        }
        body={
          confirmMode === 'all'
            ? t('privacy.eraseAll.dialogBody')
            : eraseScope === 'before'
              ? t('privacy.eraseHistory.dialogBodyBefore', { date: cutoffDate.trim() })
              : t('privacy.eraseHistory.dialogBodyAll')
        }
        confirmLabel={
          confirmMode === 'all' ? t('privacy.eraseAll.confirm') : t('privacy.eraseHistory.confirm')
        }
        cancelLabel={t('privacy.cancel')}
        tone="danger"
        busy={eraseHistory.isPending}
        onConfirm={() => void handleConfirmErase()}
        onCancel={() => setConfirmMode(null)}
      />
    </View>
  );
}

export default PrivacySettingsScreen;
