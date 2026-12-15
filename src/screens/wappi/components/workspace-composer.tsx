import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';

import { Banner } from '@/components/shared/banner';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import { useWappiActions, useWappiState } from './wappi-provider';

const suggestions = ['devices', 'bill', 'plan', 'weather'] as const;

export function WorkspaceComposer({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { voiceError, messages, cannotSend } = useWappiState();
  const { meta, sendQuestion } = useWappiActions();
  const empty = messages.length === 0;

  return (
    <KeyboardStickyView offset={{ closed: 0, opened: meta.tabBarSpace }}>
      <View className="bg-background gap-2 pt-2 pb-2" style={{ marginBottom: meta.tabBarSpace }}>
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
                    onPress={() => sendQuestion(question)}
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
          <Text size="xs" className="text-muted-foreground px-4 text-center">
            {t('wappi.notice')}
          </Text>
        ) : null}
      </View>
    </KeyboardStickyView>
  );
}
