import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/banner';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { VoiceIssue } from '@/features/copilot/voice-errors';

import { MOODS } from '@/features/copilot/moods';

import { WappiAvatar } from './wappi-avatar';

export type VoicePhase = 'idle' | 'starting' | 'listening' | 'thinking' | 'speaking';

export function VoiceMode({
  phase,
  line,
  issue,
  waiting,
  ready,
  start,
  end,
}: {
  phase: VoicePhase;
  line: string;
  issue?: VoiceIssue | 'personal';
  waiting: boolean;
  ready: boolean;
  start: () => void;
  end: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 pb-4">
      <View className="flex-1 items-center justify-center gap-4">
        <WappiAvatar
          size={192}
          live
          state={
            phase === 'speaking'
              ? MOODS.speaking
              : phase === 'listening'
                ? MOODS.listening
                : phase === 'starting'
                  ? MOODS.listening
                  : phase === 'thinking'
                    ? MOODS.transcribing
                    : MOODS.idle
          }
        />
        {phase === 'idle' ? (
          <Button onPress={start} isDisabled={!ready}>
            <ButtonText>{t(waiting ? 'wappi.voice.resume' : 'wappi.voice.talk')}</ButtonText>
          </Button>
        ) : (
          <Text size="lg" bold accessibilityLiveRegion="polite">
            {t(`wappi.voice.${phase}`)}
          </Text>
        )}
        {line ? (
          <Text selectable numberOfLines={1} ellipsizeMode="head" className="w-full text-center">
            {line}
          </Text>
        ) : null}
        {issue ? (
          <Banner tone={issue === 'personal' ? 'warning' : 'error'}>
            {issue === 'personal' ? t('wappi.privacy.blocked') : t(`wappi.voice.errors.${issue}`)}
          </Banner>
        ) : null}
      </View>
      <Button variant="outline" size="lg" onPress={end}>
        <ButtonText>{t('wappi.voice.end')}</ButtonText>
      </Button>
    </View>
  );
}
