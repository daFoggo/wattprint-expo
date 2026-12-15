import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';

import { Banner } from '@/components/shared/banner';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { type VoiceIssue } from '@/features/copilot/voice/voice-errors';

import type { ReactNode } from 'react';

const suggestions = ['devices', 'bill', 'plan', 'weather'] as const;

export function WorkspaceComposer({
  tabBarSpace,
  voiceError,
  empty,
  cannotSend,
  suggest,
  children,
}: {
  tabBarSpace: number;
  voiceError: VoiceIssue | undefined;
  empty: boolean;
  cannotSend: boolean;
  suggest: (question: string) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <KeyboardStickyView offset={{ closed: 0, opened: tabBarSpace }}>
      <View className="gap-2 bg-background pb-2 pt-2" style={{ marginBottom: tabBarSpace }}>
        {voiceError ? (
          <View className="px-4">
            <Banner tone="error">{t(`wappi.voice.errors.${voiceError}`)}</Banner>
          </View>
        ) : null}
        {empty ? (
          <ScrollView
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            className="grow-0"
          >
            <View className="flex-row gap-2 px-4">
              {suggestions.map((kind) => {
                const question = t(`wappi.suggest.${kind}`);
                return (
                  <Button
                    key={kind}
                    size="sm"
                    variant="outline"
                    isDisabled={cannotSend}
                    onPress={() => suggest(question)}
                  >
                    <ButtonText>{question}</ButtonText>
                  </Button>
                );
              })}
            </View>
          </ScrollView>
        ) : null}
        {children}
        {empty ? (
          <Text size="xs" className="px-4 text-center text-muted-foreground">
            {t('wappi.notice')}
          </Text>
        ) : null}
      </View>
    </KeyboardStickyView>
  );
}
