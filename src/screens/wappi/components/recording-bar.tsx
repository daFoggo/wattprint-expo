import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ActionIcon } from '@/features/copilot/components/action-icon';

type Stage = 'starting' | 'recording' | 'transcribing';

export function RecordingBar({
  stage,
  seconds,
  cancel,
  submit,
}: {
  stage: Stage;
  seconds: number;
  cancel: () => void;
  submit: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="bg-card mx-4 min-h-12 flex-row items-center gap-2 rounded-2xl px-3">
      {stage === 'recording' ? <View className="bg-destructive size-2 rounded-full" /> : null}
      <Text
        className="flex-1 tabular-nums"
        accessibilityLabel={stage === 'recording' ? t('wappi.voice.recording') : undefined}
      >
        {stage === 'recording'
          ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
          : t(`wappi.voice.${stage}`)}
      </Text>
      <Button size="sm" variant="ghost" onPress={cancel}>
        <ButtonText>{t('wappi.cancel')}</ButtonText>
      </Button>
      {stage === 'recording' ? (
        <Button size="icon" accessibilityLabel={t('wappi.voice.stopRecording')} onPress={submit}>
          <ActionIcon action="stop" variant="primary" />
        </Button>
      ) : null}
    </View>
  );
}
