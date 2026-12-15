import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { HeaderButton } from '@/components/layout/header-button';
import { Banner } from '@/components/shared/banner';
import { Heading } from '@/components/ui/heading';
import { AddIcon, ClockIcon, Icon } from '@/components/ui/icon';
import { ActionIcon } from '@/features/copilot/components/action-icon';

import { useWappiActions, useWappiState } from './wappi-provider';

export function WorkspaceHeader() {
  const { t } = useTranslation();
  const { online, historyDisabled, historyError, watchesError, ratingError } = useWappiState();
  const { meta, openHistory, openVoiceMode, startNewChat } = useWappiActions();

  return (
    <View className="px-4">
      <View
        className="min-h-14 flex-row items-center justify-between gap-3 pb-2"
        style={{ paddingTop: meta.top }}
      >
        <View className="flex-1 items-start">
          <HeaderButton
            accessibilityLabel={t('wappi.history.title')}
            disabled={historyDisabled}
            onPress={openHistory}
          >
            <Icon as={ClockIcon} size="lg" />
          </HeaderButton>
        </View>
        <Heading size="lg" accessibilityRole="header">
          {t('tabs.wappi')}
        </Heading>
        <View className="flex-1 flex-row justify-end gap-2">
          <HeaderButton accessibilityLabel={t('wappi.voice.title')} onPress={openVoiceMode}>
            <ActionIcon action="mode" />
          </HeaderButton>
          <HeaderButton accessibilityLabel={t('wappi.new')} onPress={startNewChat}>
            <Icon as={AddIcon} size="lg" />
          </HeaderButton>
        </View>
      </View>
      {!online ? <Banner tone="info">{t('wappi.offline')}</Banner> : null}
      {historyError ? <Banner tone="error">{t('wappi.errors.history')}</Banner> : null}
      {watchesError ? <Banner tone="error">{t('wappi.errors.watches')}</Banner> : null}
      {ratingError ? <Banner tone="error">{t('wappi.errors.write')}</Banner> : null}
    </View>
  );
}
