import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/round-icon-button';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CheckIcon, Icon, InfoIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { WidgetView } from '@/features/copilot/components/widget-view';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { demoQuestionId } from '@/features/copilot/mock-data';
import type { Message } from '@/features/copilot/schemas';

export function ChatBubble({ message }: { message: Message }) {
  const { t } = useTranslation();
  return (
    <View className="bg-primary-strong max-w-[90%] self-end rounded-3xl rounded-br-md px-4 py-2">
      <Text className="text-primary-foreground">
        {message.id === demoQuestionId ? t(message.text) : message.text}
      </Text>
    </View>
  );
}

export function AnswerCard({
  message,
  openSource,
  feedback,
}: {
  message: Message;
  openSource: () => void;
  feedback: { up: () => void; down: () => void };
}) {
  const { t } = useTranslation();
  return (
    <Card size="sm" className="gap-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <WappiAvatar state="happy" size={24} />
          <Text size="sm" bold>
            {t('tabs.wappi')}
          </Text>
        </View>
        <RoundIconButton accessibilityLabel={t('wappi.source.title')} onPress={openSource}>
          <Icon as={InfoIcon} className="text-muted-foreground" />
        </RoundIconButton>
      </View>
      {message.widgets.length ? (
        message.widgets.map((widget) => <WidgetView key={widget.kind} widget={widget} />)
      ) : (
        <Text>{t(message.text)}</Text>
      )}
      <View className="flex-row flex-wrap gap-1">
        <Button
          variant={message.feedback === 'up' ? 'secondary' : 'ghost'}
          size="sm"
          accessibilityState={{ selected: message.feedback === 'up' }}
          onPress={feedback.up}
        >
          <Icon as={CheckIcon} className="text-primary-strong" />
          <ButtonText>{t('wappi.feedback.good')}</ButtonText>
        </Button>
        <Button
          variant={message.feedback === 'down' ? 'secondary' : 'ghost'}
          size="sm"
          accessibilityState={{ selected: message.feedback === 'down' }}
          onPress={feedback.down}
        >
          <ButtonText>{t('wappi.feedback.bad')}</ButtonText>
        </Button>
      </View>
    </Card>
  );
}
