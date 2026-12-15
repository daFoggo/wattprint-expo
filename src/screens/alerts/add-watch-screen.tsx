import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, ScrollView, View } from 'react-native';

import { DetailScreen } from '@/components/layout/detail-screen';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonSpinner } from '@/components/ui/button';
import { CheckIcon, Icon } from '@/components/ui/icon';
import { homeQuery } from '@/features/household/queries';

import { AddWatchProvider, useAddWatch } from './components/add-watch-provider';
import { DeviceChooser, EndsChooser, MinutesChooser } from './components/watch-choosers';
import {
  EventWatchConfig,
  RunMinutesWatchConfig,
  ThresholdWatchConfig,
} from './components/watch-configs';
import { TemplatesSkeleton } from './components/watch-sheet-skeletons';
import { WatchTemplateList } from './components/watch-template-list';

function AddWatchBody() {
  const { t } = useTranslation();
  const { state, actions } = useAddWatch();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (state.saving) return true;
      if (state.chooser || state.template) {
        actions.back();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [state.saving, state.chooser, state.template, actions]);

  const title = state.chooser
    ? t(`alerts.add.${state.chooser}`)
    : state.template
      ? t(`alerts.add.templates.${state.template.key}.title`)
      : t('alerts.add.title');

  const trailing = state.saving ? (
    <Button
      className="h-10 w-10 rounded-full px-0"
      isDisabled
      accessibilityLabel={t('alerts.add.save')}
      accessibilityState={{ busy: true, disabled: true }}
    >
      <ButtonSpinner />
    </Button>
  ) : state.canSave ? (
    <RoundIconButton accessibilityLabel={t('alerts.add.save')} onPress={actions.persist}>
      <View className="bg-primary-strong h-10 w-10 items-center justify-center rounded-full">
        <Icon as={CheckIcon} size="lg" className="text-primary-foreground" />
      </View>
    </RoundIconButton>
  ) : undefined;

  return (
    <DetailScreen
      title={title}
      backIcon={state.template || state.chooser ? 'back' : 'close'}
      backLabel={t(state.template || state.chooser ? 'alerts.back' : 'alerts.close')}
      onBack={actions.back}
      trailing={trailing}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-3 px-4 pb-6"
        keyboardShouldPersistTaps="handled"
      >
        {state.chooser === 'device' ? (
          <DeviceChooser />
        ) : state.chooser === 'minutes' ? (
          <MinutesChooser />
        ) : state.chooser === 'ends' ? (
          <EndsChooser />
        ) : state.template ? (
          state.event ? (
            <EventWatchConfig />
          ) : state.run ? (
            <RunMinutesWatchConfig />
          ) : (
            <ThresholdWatchConfig />
          )
        ) : state.listStatus === 'error' ? (
          <ErrorState className="flex-none" error={state.listError} onRetry={actions.retryList} />
        ) : state.listStatus === 'paused' ? (
          <OfflineState />
        ) : state.listStatus === 'pending' ? (
          <TemplatesSkeleton />
        ) : state.templates.length === 0 ? (
          <EmptyState className="flex-none" title={t('alerts.emptyWatches')} />
        ) : (
          <WatchTemplateList templates={state.templates} pickTemplate={actions.pickTemplate} />
        )}
      </ScrollView>
    </DetailScreen>
  );
}

export function AddWatchScreen({ deviceId }: { deviceId?: string }) {
  // A link can open this route directly; a viewer cannot save an alert.
  const role = useQuery(homeQuery()).data?.role;
  if (role === 'viewer') return <Redirect href="/alerts" />;
  return (
    <AddWatchProvider deviceId={deviceId}>
      <AddWatchBody />
    </AddWatchProvider>
  );
}
