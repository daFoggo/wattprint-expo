import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { Banner } from '@/components/shared/banner';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { ArrowUpIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { redactPersonal } from '@/features/copilot/chat/privacy';
import { VoiceIcon } from '@/features/copilot/voice/voice-icon';

const swap = ZoomIn.duration(200).reduceMotion(ReduceMotion.System);
const tap = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

export function Composer({
  draft,
  setDraft,
  lang,
  mode,
  online,
  send,
  stop,
  record,
}: {
  draft: string;
  setDraft: (value: string) => void;
  lang: 'en' | 'vi';
  mode: 'replying' | 'blocked' | 'idle';
  online: boolean;
  send: (text: string) => void;
  stop: () => void;
  record: () => void;
}) {
  const { t } = useTranslation();
  const cannotSend = mode !== 'idle';
  const personal = redactPersonal(draft, lang);
  const blocked = personal.found.length > 0;
  const kinds = personal.found.map((kind) => t(`wappi.privacy.kinds.${kind}`)).join(', ');
  const submit = () => {
    if (!draft.trim() || blocked || cannotSend) return;
    tap();
    send(draft);
  };

  return (
    <View className="gap-2 px-4">
      {blocked ? (
        <View className="gap-2">
          <Banner tone="warning">
            {`${t('wappi.privacy.blocked')} ${t('wappi.privacy.body', { kinds })}`}
          </Banner>
          <View className="flex-row justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              isDisabled={cannotSend || personal.text.length > 2000}
              onPress={() => {
                tap();
                send(personal.text);
              }}
            >
              <ButtonText>{t('wappi.privacy.send')}</ButtonText>
            </Button>
          </View>
        </View>
      ) : null}
      <Input isDisabled={!online} className="h-auto min-h-14 items-end rounded-3xl p-1 pl-2">
        <InputField
          aria-label={t('wappi.composer')}
          placeholder={t('wappi.composer')}
          value={draft}
          onChangeText={setDraft}
          maxLength={2000}
          multiline
          submitBehavior="submit"
          returnKeyType="send"
          onSubmitEditing={submit}
          className="my-0 h-auto max-h-32 flex-1 py-3"
        />
        {mode === 'replying' ? (
          <Animated.View key="stop" entering={swap}>
            <Button
              size="icon"
              accessibilityLabel={t('wappi.stop')}
              onPress={() => {
                tap();
                stop();
              }}
            >
              <VoiceIcon action="stop" variant="primary" />
            </Button>
          </Animated.View>
        ) : (
          <>
            <Button
              size="icon"
              variant="ghost"
              accessibilityLabel={t('wappi.voice.record')}
              isDisabled={cannotSend}
              onPress={record}
            >
              <VoiceIcon action="record" />
            </Button>
            {draft.trim() ? (
              <Animated.View key="send" entering={swap}>
                <Button
                  size="icon"
                  accessibilityLabel={t('wappi.send')}
                  isDisabled={blocked || cannotSend}
                  onPress={submit}
                >
                  <ButtonIcon as={ArrowUpIcon} />
                </Button>
              </Animated.View>
            ) : null}
          </>
        )}
      </Input>
    </View>
  );
}
