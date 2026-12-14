import { alertsKeys } from '@/features/alerts/queries';
import { billingKeys } from '@/features/billing/queries';
import { devicesKeys } from '@/features/devices/queries';
import { energyKeys } from '@/features/energy/queries';
import { planKeys } from '@/features/plan/queries';
import { onlineManager, useQuery, matchQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState, type ElementType } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DetailHeader } from '@/components/layout/detail-header';
import { FormField } from '@/components/shared/form-field';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { SheetHeader } from '@/components/shared/sheet-header';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { SwitchRow } from '@/components/shared/switch-row';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Button, ButtonText } from '@/components/ui/button';
import { ClockIcon, DownloadIcon, GlobeIcon, TrashIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useConversationActions } from '@/features/copilot/hooks/use-conversation-actions';
import { homeQuery } from '@/features/household/queries';
import {
  useEraseHistory,
  useExportData,
  useSetAiDetail,
  useSetConsent,
} from '@/features/privacy/hooks/use-privacy-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { aiHomeQuery, consentsQuery, keptQuery, outboundQuery } from '@/features/privacy/queries';
import type { AiDetail } from '@/features/privacy/schemas';
import { ConsentSheet } from '@/features/privacy/components/consent-sheet';
import { showSnackbar } from '@/stores/snackbar-store';

import { useOnline } from '@/hooks/use-online';
import { formatVnDayLabel, vnDayKey } from '@/lib/format';

import { OutboundDataSheet, RetentionSheet } from '@/screens/settings/components/privacy-data';

import { QueryState } from '@/components/states/query-state';

const wappiDetails = ['daily', 'hourly'] as const;
type EraseScope = 'before' | 'all';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCutoffDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  if (parsed.toISOString().slice(0, 10) !== value) return false;
  return value <= vnDayKey(Date.now());
}

/** The Wappi permission switch. */
function PermissionSkeleton() {
  const { t } = useTranslation();
  return (
    <ListGroup>
      <View className="min-h-16 flex-row items-center gap-3 px-4 py-2">
        <Text size="md" className="text-foreground flex-1 font-semibold">
          {t('privacy.wappi.permission')}
        </Text>
        <Skeleton>
          <Bone className="h-7 w-12" />
        </Skeleton>
      </View>
    </ListGroup>
  );
}

/** The detail level radios. */
function DetailLevelsSkeleton() {
  const { t } = useTranslation();
  return (
    <Skeleton>
      <ListGroup>
        {wappiDetails.map((level) => (
          <View key={level} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <View className="min-w-0 flex-1 gap-1">
              <Text size="md" className="text-foreground font-semibold">
                {t(`privacy.wappi.${level}.title`)}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t(`privacy.wappi.${level}.subtitle`)}
              </Text>
            </View>
            <Bone className="size-6" />
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}

/** An icon row whose value is still to come. */
function SummaryRowSkeleton({ icon, title }: { icon: ElementType; title: string }) {
  return (
    <ListGroup>
      <ListRow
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
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const online = useOnline();

  const home = useQuery(homeQuery());
  const consents = useQuery(consentsQuery());
  const outbound = useQuery(outboundQuery());
  const kept = useQuery(keptQuery());
  const aiHome = useQuery(aiHomeQuery());

  const setConsent = useSetConsent();
  const setAiDetail = useSetAiDetail();
  const client = useQueryClient();
  const eraseHistory = useEraseHistory((homeId) => {
    // Reset active queries so erased readings cannot display while the replacements load.
    const keys = [
      energyKeys.home(homeId),
      planKeys.home(homeId),
      alertsKeys.inbox(homeId),
      billingKeys.all,
      devicesKeys.all,
    ];
    return client.resetQueries({
      predicate: (query) => keys.some((queryKey) => matchQuery({ queryKey }, query)),
    });
  });
  const exportData = useExportData();
  const { remove: deleteChats } = useConversationActions(home.data?.id ?? '');

  const [consentOpen, setConsentOpen] = useState(false);
  const [deleteChatsOpen, setDeleteChatsOpen] = useState(false);

  const [outboundOpen, setOutboundOpen] = useState(false);
  const [retentionOpen, setRetentionOpen] = useState(false);
  const [eraseSheetOpen, setEraseSheetOpen] = useState(false);
  const [eraseScope, setEraseScope] = useState<EraseScope>('before');
  const [cutoffDate, setCutoffDate] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const queries = [home, consents, outbound, kept, aiHome];
  const failed = queries.filter((q) => q.isError && q.data !== undefined);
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

  const wappiGranted = consents.data?.some((c) => c.purpose === 'wappi' && c.granted) ?? false;
  const aiDetail = aiHome.data?.ai_detail_effective;
  const isOwner = home.data?.role === 'owner' && !home.data.isDemo;
  const canErase = isOwner && kept.data?.can_erase === true;
  const wappiBusy = !online || consentOpen || setConsent.isPending || setAiDetail.isPending;

  const showMappedError = (error: unknown) => {
    showSnackbar(t(privacyErrorKey(error) as 'privacy.errors.failed'));
  };

  const handleSelectWappi = async (next: AiDetail) => {
    if (!isOwner || wappiBusy || next === aiDetail) return;
    try {
      await setAiDetail.mutateAsync(next);
      showSnackbar(t('privacy.wappi.saved'));
    } catch (error) {
      showMappedError(error);
    }
  };

  const handleToggleWappi = (granted: boolean) => {
    if (wappiBusy) return;
    if (granted) {
      setConsentOpen(true);
    } else {
      setConsent.mutate(
        { purpose: 'wappi', granted: false },
        {
          onSuccess: () => showSnackbar(t('privacy.wappi.saved')),
          onError: showMappedError,
        },
      );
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
    setConfirmOpen(true);
  };

  const handleConfirmErase = async () => {
    const before = eraseScope === 'before' ? cutoffDate.trim() : undefined;
    if (!canErase || !home.data) return;
    // Read at the tap: the rendered flag can lag a connection that just dropped.
    if (!onlineManager.isOnline()) {
      setConfirmOpen(false);
      showSnackbar(t('errors.network'));
      return;
    }
    try {
      await eraseHistory.mutateAsync({ before, homeId: home.data.id });
      setConfirmOpen(false);
      setCutoffDate('');
      showSnackbar(t('privacy.eraseHistory.done'));
    } catch (error) {
      setConfirmOpen(false);
      showMappedError(error);
    }
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          onBack={() => router.back()}
          backLabel={t('privacy.back')}
          title={t('privacy.title')}
        />
      </View>

      <ScrollView
        contentContainerClassName="gap-6 px-4 pt-2"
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
          {consents.data === undefined ? (
            <QueryState className="flex-none" query={consents} skeleton={<PermissionSkeleton />} />
          ) : (
            <ListGroup>
              <SwitchRow
                title={t('privacy.wappi.permission')}
                value={wappiGranted}
                disabled={wappiBusy || (!wappiGranted && aiHome.data === undefined)}
                onValueChange={handleToggleWappi}
              />
            </ListGroup>
          )}
          {aiHome.data === undefined ? (
            <QueryState className="flex-none" query={aiHome} skeleton={<DetailLevelsSkeleton />} />
          ) : aiDetail ? (
            <>
              {home.data === undefined ? (
                <QueryState className="flex-none" query={home} skeleton={null} />
              ) : null}
              <ListGroup>
                {wappiDetails.map((level) => (
                  <RadioRow
                    key={level}
                    title={t(`privacy.wappi.${level}.title`)}
                    subtitle={t(`privacy.wappi.${level}.subtitle`)}
                    selected={aiDetail === level}
                    disabled={!isOwner || wappiBusy}
                    onPress={() => void handleSelectWappi(level)}
                  />
                ))}
              </ListGroup>
              {home.data !== undefined && !isOwner ? (
                <Text size="xs" className="text-muted-foreground px-2">
                  {t('privacy.wappi.ownerOnly')}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>

        {outbound.data === undefined ? (
          <QueryState
            className="flex-none"
            query={outbound}
            skeleton={<SummaryRowSkeleton icon={GlobeIcon} title={t('privacy.outbound.title')} />}
          />
        ) : (
          <ListGroup>
            <ListRow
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
            <ListRow
              icon={ClockIcon}
              title={t('privacy.kept.title')}
              value={retentionSummary}
              onPress={() => setRetentionOpen(true)}
            />
          </ListGroup>
        ) : null}

        <ListGroup>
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
              disabled={!online}
              onPress={() => {
                setDateError(null);
                setEraseSheetOpen(true);
              }}
            />
          </ListGroup>
        ) : kept.data?.can_erase === false ? (
          <ListGroup>
            <ListRow
              icon={ClockIcon}
              title={t('privacy.eraseHistory.title')}
              subtitle={t('privacy.eraseHistory.cannot')}
              size="tall"
              trailing="none"
            />
          </ListGroup>
        ) : null}
        {home.data ? (
          <ListGroup>
            <ListRow
              icon={TrashIcon}
              tone="danger"
              size="tall"
              title={t('wappi.history.deleteAll')}
              subtitle={t('privacy.deleteChats.subtitle')}
              trailing="none"
              disabled={!online}
              onPress={() => setDeleteChatsOpen(true)}
            />
          </ListGroup>
        ) : null}
      </ScrollView>

      {consentOpen ? (
        <ConsentSheet
          online={online}
          close={() => setConsentOpen(false)}
          accept={() => showSnackbar(t('privacy.wappi.saved'))}
        />
      ) : null}

      <ConfirmDialog
        open={deleteChatsOpen}
        title={t('wappi.history.deleteAll')}
        body={`${t('wappi.history.deleteAllBody')} ${t('privacy.deleteChats.sent')}`}
        confirmLabel={t('wappi.history.confirmDelete')}
        cancelLabel={t('privacy.cancel')}
        tone="danger"
        busy={deleteChats.isPending}
        onConfirm={() => {
          if (!home.data) return;
          if (!onlineManager.isOnline()) {
            setDeleteChatsOpen(false);
            showSnackbar(t('errors.network'));
            return;
          }
          deleteChats.mutate(undefined, {
            onSuccess: () => {
              setDeleteChatsOpen(false);
              showSnackbar(t('privacy.deleteChats.done'));
            },
            onError: (error) => {
              setDeleteChatsOpen(false);
              showMappedError(error);
            },
          });
        }}
        onCancel={() => setDeleteChatsOpen(false)}
      />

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

      <BottomSheet open={eraseSheetOpen} onClose={() => setEraseSheetOpen(false)}>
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
                  aria-label={t('privacy.eraseHistory.datePlaceholder')}
                  accessibilityLabel={t('privacy.eraseHistory.datePlaceholder')}
                />
              </Input>
            </FormField>
          ) : null}
          <Button variant="destructive" onPress={handleContinueEraseHistory}>
            <ButtonText>{t('privacy.eraseHistory.continue')}</ButtonText>
          </Button>
        </View>
      </BottomSheet>

      <ConfirmDialog
        open={confirmOpen}
        title={t('privacy.eraseHistory.dialogTitle')}
        body={
          eraseScope === 'before'
            ? t('privacy.eraseHistory.dialogBodyBefore', {
                date: isValidCutoffDate(cutoffDate.trim())
                  ? formatVnDayLabel(cutoffDate.trim(), i18n.language, { dateStyle: 'medium' })
                  : cutoffDate.trim(),
              })
            : t('privacy.eraseHistory.dialogBodyAll')
        }
        confirmLabel={t('privacy.eraseHistory.confirm')}
        cancelLabel={t('privacy.cancel')}
        tone="danger"
        busy={eraseHistory.isPending}
        onConfirm={() => void handleConfirmErase()}
        onCancel={() => setConfirmOpen(false)}
      />
    </View>
  );
}

export default PrivacySettingsScreen;
