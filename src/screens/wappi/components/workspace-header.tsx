import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { Heading } from '@/components/ui/heading';
import { AddIcon, ClockIcon, Icon } from '@/components/ui/icon';
import { VoiceIcon } from '@/features/copilot/voice/voice-icon';

export function WorkspaceHeader({
  top,
  online,
  historyDisabled,
  historyError,
  watchesError,
  ratingError,
  onHistory,
  onVoice,
  onNew,
}: {
  top: number;
  online: boolean;
  historyDisabled: boolean;
  historyError: boolean;
  watchesError: boolean;
  ratingError: boolean;
  onHistory: () => void;
  onVoice: () => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="px-4">
      <View
        className="flex-row items-center justify-between gap-2 pb-2"
        style={{ paddingTop: top }}
      >
        <View className="flex-1 items-start">
          <RoundIconButton
            accessibilityLabel={t('wappi.history.title')}
            disabled={historyDisabled}
            onPress={onHistory}
          >
            <Icon as={ClockIcon} size="lg" />
          </RoundIconButton>
        </View>
        <Heading size="lg" accessibilityRole="header">
          {t('tabs.wappi')}
        </Heading>
        <View className="flex-1 flex-row justify-end gap-2">
          <RoundIconButton accessibilityLabel={t('wappi.voice.title')} onPress={onVoice}>
            <VoiceIcon action="mode" />
          </RoundIconButton>
          <RoundIconButton accessibilityLabel={t('wappi.new')} onPress={onNew}>
            <Icon as={AddIcon} size="lg" />
          </RoundIconButton>
        </View>
      </View>
      {!online ? <Banner tone="info">{t('wappi.offline')}</Banner> : null}
      {historyError ? <Banner tone="error">{t('wappi.errors.history')}</Banner> : null}
      {watchesError ? <Banner tone="error">{t('wappi.errors.watches')}</Banner> : null}
      {ratingError ? <Banner tone="error">{t('wappi.errors.write')}</Banner> : null}
    </View>
  );
}
