import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { DetailHeader } from '@/components/detail-header';
import { SegmentedControl } from '@/components/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { CheckIcon, ChevronDownIcon, Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAddWatch } from '@/features/alerts/hooks/use-alert-mutations';
import { alertsQuery } from '@/features/alerts/queries';
import { devicesQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import { NoHome } from '@/screens/no-home';

const templates = ['day', 'cycle', 'power', 'device'] as const;
type Template = (typeof templates)[number];

function closeForm() {
  if (router.canGoBack()) router.back();
  else router.replace('/alerts');
}

export function NewAlert({ device }: { device?: string }) {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const canWrite = !!home.data && home.data.role !== 'viewer';
  const hourly = home.data?.detail === 'hourly';
  const feed = useQuery({ ...alertsQuery(), enabled: canWrite });
  const devices = useQuery({ ...devicesQuery(), enabled: canWrite && hourly });
  const addWatch = useAddWatch();
  const [templateChoice, setTemplateChoice] = useState<Template>();
  const [deviceId, setDeviceId] = useState<string>();
  const [showDevices, setShowDevices] = useState(false);
  const [threshold, setThreshold] = useState('');

  const options = (hourly ? templates : templates.slice(0, 2)).map((value) => ({
    value,
    label: t(`alerts.templates.${value}`),
  }));
  const selectedDevice = hourly
    ? devices.data?.find(({ id }) => id === (deviceId ?? device))
    : undefined;
  const preferredTemplate = templateChoice ?? (selectedDevice ? 'device' : 'day');
  const template = options.some(({ value }) => value === preferredTemplate)
    ? preferredTemplate
    : 'day';
  const unit = template === 'power' ? 'W' : 'kWh';
  const input = threshold.trim();
  const value = Number(input.replace(',', '.'));
  const valid = /^\d*(?:[.,]\d+)?$/.test(input) && Number.isFinite(value) && value > 0;
  const canSave = valid && (template !== 'device' || !!selectedDevice) && !addWatch.isPending;
  const thresholdLabel = t('alerts.thresholdLabel', { unit });

  function save() {
    if (!canWrite || !feed.data || !canSave) return;
    const watchedDevice = template === 'device' ? selectedDevice : undefined;
    addWatch.mutate(
      {
        deviceId: watchedDevice?.id ?? null,
        label: t('alerts.watchLabel', {
          name: watchedDevice?.name ?? t(`alerts.watchNames.${template}`),
          threshold: input,
          unit,
        }),
      },
      { onSuccess: closeForm },
    );
  }

  function renderForm() {
    if (home.data === null) return <NoHome />;
    if (home.data?.role === 'viewer') return <EmptyState title={t('alerts.readOnly')} />;
    const failed = home.isError ? home : feed.isError ? feed : devices.isError ? devices : null;
    const needsDevices = hourly && (!!device || template === 'device');

    if (!home.data || !feed.data || (needsDevices && !devices.data)) {
      if (failed) return <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;
      if (home.isPaused || feed.isPaused || (needsDevices && devices.isPaused))
        return <OfflineState />;
      return <LoadingState />;
    }

    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 pt-4 pb-safe-offset-4"
      >
        {failed && (
          <ErrorState
            error={failed.error}
            onRetry={() => void failed.refetch()}
            className="flex-none"
          />
        )}
        <SegmentedControl value={template} options={options} onChange={setTemplateChoice} />
        {template === 'device' &&
          (devices.data?.length ? (
            <View className="gap-2">
              <Button
                variant="outline"
                accessibilityState={{ expanded: showDevices }}
                onPress={() => setShowDevices(!showDevices)}
              >
                <ButtonText>{selectedDevice?.name ?? t('alerts.chooseDevice')}</ButtonText>
                <Icon as={ChevronDownIcon} />
              </Button>
              {showDevices && (
                <View accessibilityRole="radiogroup" className="bg-card rounded-2xl">
                  {devices.data.map(({ id, name }) => (
                    <Pressable
                      key={id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: id === selectedDevice?.id }}
                      className="min-h-12 flex-row items-center justify-between gap-2 rounded-2xl px-3 py-2 data-[active=true]:bg-accent"
                      onPress={() => {
                        setDeviceId(id);
                        setShowDevices(false);
                      }}
                    >
                      <Text className="flex-1">{name}</Text>
                      {id === selectedDevice?.id && (
                        <Icon as={CheckIcon} className="text-primary-strong" />
                      )}
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <EmptyState title={t('alerts.noDevices')} className="flex-none" />
          ))}
        <View className="gap-1">
          <Text bold>{thresholdLabel}</Text>
          <Input isInvalid={input !== '' && !valid}>
            <InputField
              aria-label={thresholdLabel}
              keyboardType="decimal-pad"
              value={threshold}
              onChangeText={setThreshold}
            />
          </Input>
          {input !== '' && !valid && (
            <Text
              size="sm"
              selectable
              accessibilityLiveRegion="polite"
              className="text-destructive"
            >
              {t('alerts.invalidThreshold')}
            </Text>
          )}
        </View>
        <Button isDisabled={!canSave} onPress={save}>
          <ButtonText>{t('alerts.save')}</ButtonText>
        </Button>
      </ScrollView>
    );
  }

  return (
    <View className="bg-background flex-1 px-4">
      <DetailHeader title={t('alerts.add')} backLabel={t('alerts.back')} onBack={closeForm} />
      {renderForm()}
    </View>
  );
}
