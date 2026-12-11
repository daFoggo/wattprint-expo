import { useMappingHelper } from '@shopify/flash-list';
import * as Clipboard from 'expo-clipboard';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { Banner } from '@/components/banner';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { VoiceIcon } from '@/features/copilot/components/voice-icon';
import { WidgetView } from '@/features/copilot/components/widget-view';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { answerState } from '@/features/copilot/moods';
import type { AssistantMessage, UserMessage } from '@/features/copilot/schemas';
import { showSnackbar } from '@/stores/snackbar-store';

export type AnswerSheet = 'steps' | 'source' | 'sent' | 'sql' | 'feedback';

export const ChatBubble = memo(function ChatBubble({ message }: { message: UserMessage }) {
  return (
    <View className="bg-primary-strong max-w-[90%] self-end rounded-3xl rounded-br-md px-4 py-2">
      <Text selectable className="text-primary-foreground">
        {message.text}
      </Text>
    </View>
  );
});

export const AnswerCard = memo(function AnswerCard({
  message,
  last,
  open,
  feedback,
  retry,
  followUp,
  ended,
  daily,
  ratingPending,
  reading,
  read,
}: {
  message: AssistantMessage;
  /** The latest answer keeps Wappi moving, like the web. */
  last?: boolean;
  open: (kind: AnswerSheet, message: AssistantMessage) => void;
  feedback: (messageId: string, value: 'up' | null) => void;
  retry?: () => void;
  followUp?: (text: string) => void;
  ended: ReadonlySet<string>;
  daily: boolean;
  ratingPending: boolean;
  reading: boolean;
  read?: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const { getMappingKey } = useMappingHelper();
  const { reply, phase } = message;
  const step = message.steps.at(-1);
  const isWorking = phase === 'thinking' || phase === 'working' || phase === 'streaming';
  const errorKey = `wappi.errors.${message.error}`;
  async function copyAnswer() {
    const copied = await Clipboard.setStringAsync(message.text).catch(() => false);
    showSnackbar(t(copied ? 'wappi.clipboard.copied' : 'wappi.clipboard.failed'));
  }

  return (
    <Card size="sm" className="gap-2">
      <View className="flex-row flex-wrap items-center gap-2">
        <WappiAvatar state={answerState(message)} live={last} size={32} />
        <Text size="sm" bold>
          {t('tabs.wappi')}
        </Text>
        {reply && reply.steps.length > 0 ? (
          <Badge
            variant={
              reply.tier === 'inferred'
                ? 'warning'
                : reply.tier === 'measured'
                  ? 'success'
                  : 'outline'
            }
          >
            <BadgeText>{t(`wappi.tiers.${reply.tier}`)}</BadgeText>
          </Badge>
        ) : null}
      </View>
      {step ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          onPress={() => open('steps', message)}
        >
          {isWorking ? <ButtonSpinner /> : null}
          <ButtonText numberOfLines={1}>
            {isWorking ? step.label : t('wappi.steps.count', { count: message.steps.length })}
          </ButtonText>
        </Button>
      ) : phase === 'thinking' ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator colorClassName="accent-primary" />
          <Text accessibilityLiveRegion="polite">{t('wappi.replying')}</Text>
        </View>
      ) : null}
      {message.text ? <Text selectable>{message.text}</Text> : null}
      {phase === 'stopped' ? <Text size="sm">{t('wappi.stopped')}</Text> : null}
      {reply?.sources.length || reply?.sql ? (
        <View className="flex-row flex-wrap gap-2">
          {reply.sources.length ? (
            <Button size="sm" variant="outline" onPress={() => open('source', message)}>
              <ButtonText>{t('wappi.source.title')}</ButtonText>
            </Button>
          ) : null}
          {reply.sql ? (
            <Button size="sm" variant="outline" onPress={() => open('sql', message)}>
              <ButtonText>{t('wappi.sql')}</ButtonText>
            </Button>
          ) : null}
        </View>
      ) : null}
      {reply?.widgets.map((widget, index) => (
        <WidgetView
          key={getMappingKey(widget.kind + index, index)}
          widget={widget}
          ended={widget.kind === 'watch' && ended.has(widget.id)}
          daily={daily}
        />
      ))}
      {phase === 'error' ? (
        <>
          <Banner tone="error">{t(i18n.exists(errorKey) ? errorKey : 'wappi.errors.other')}</Banner>
          {retry ? (
            <Button size="sm" variant="outline" onPress={retry}>
              <ButtonText>{t('wappi.retry')}</ButtonText>
            </Button>
          ) : null}
        </>
      ) : null}
      {phase === 'done' && (reply || read) ? (
        <View className="flex-row flex-wrap gap-1">
          {message.text ? (
            <Button size="sm" variant="ghost" onPress={() => void copyAnswer()}>
              <ButtonText>{t('wappi.clipboard.copy')}</ButtonText>
            </Button>
          ) : null}
          {read ? (
            <Button
              size="sm"
              variant="ghost"
              accessibilityLabel={t(reading ? 'wappi.voice.stopReading' : 'wappi.voice.read')}
              onPress={() => read(message.id)}
            >
              <VoiceIcon action={reading ? 'stop' : 'read'} />
            </Button>
          ) : null}
          {reply ? (
            <>
              <Button
                size="sm"
                variant={message.feedback === 'up' ? 'secondary' : 'ghost'}
                isDisabled={ratingPending}
                accessibilityState={{ selected: message.feedback === 'up' }}
                onPress={() => feedback(message.id, message.feedback === 'up' ? null : 'up')}
              >
                <ButtonText>{t('wappi.feedback.good')}</ButtonText>
              </Button>
              <Button
                size="sm"
                variant={message.feedback === 'down' ? 'secondary' : 'ghost'}
                isDisabled={ratingPending}
                accessibilityState={{ selected: message.feedback === 'down' }}
                onPress={() =>
                  message.feedback === 'down'
                    ? feedback(message.id, null)
                    : open('feedback', message)
                }
              >
                <ButtonText>{t('wappi.feedback.bad')}</ButtonText>
              </Button>
            </>
          ) : null}
        </View>
      ) : null}
      {reply?.sent?.parties.length || reply?.sent?.data.length ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          onPress={() => open('sent', message)}
        >
          <ButtonText>{t('wappi.sent.count', { count: reply.sent.data.length })}</ButtonText>
        </Button>
      ) : null}
      {phase === 'done' && followUp && reply?.followUps.length ? (
        <View className="flex-row flex-wrap gap-1">
          {reply.followUps.map((item, index) => (
            <Button
              key={getMappingKey(item, index)}
              size="sm"
              variant="outline"
              onPress={() => followUp(item)}
            >
              <ButtonText>{item}</ButtonText>
            </Button>
          ))}
        </View>
      ) : null}
    </Card>
  );
});
