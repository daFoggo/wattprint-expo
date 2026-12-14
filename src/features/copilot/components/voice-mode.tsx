import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { VoiceIssue } from '@/features/copilot/voice-errors';

import { MOODS } from '@/components/shared/wappi-avatar/moods';

import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';

export type VoicePhase = 'idle' | 'starting' | 'listening' | 'thinking' | 'speaking';

export function VoiceMode({
  phase,
  line,
  issue,
  waiting,
  ready,
  mood,
  start,
  submit,
  interrupt,
  end,
}: {
  phase: VoicePhase;
  line: string;
  issue?: VoiceIssue;
  waiting: boolean;
  ready: boolean;
  /** The chat turn's mood while Wappi thinks (tool, writing, done). */
  mood?: string;
  start: () => void;
  submit: () => void;
  interrupt: () => void;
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
                    ? (mood ?? MOODS.transcribing)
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
        {issue ? <Banner tone="error">{t(`wappi.voice.errors.${issue}`)}</Banner> : null}
        {phase === 'listening' ? (
          <Button variant="outline" onPress={submit}>
            <ButtonText>{t('wappi.voice.sendTurn')}</ButtonText>
          </Button>
        ) : phase === 'speaking' ? (
          <Button variant="outline" onPress={interrupt}>
            <ButtonText>{t('wappi.voice.interrupt')}</ButtonText>
          </Button>
        ) : null}
      </View>
      <Button variant="outline" size="lg" onPress={end}>
        <ButtonText>{t('wappi.voice.end')}</ButtonText>
      </Button>
    </View>
  );
}
