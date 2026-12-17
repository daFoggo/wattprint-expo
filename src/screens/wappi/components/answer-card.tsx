import { useMappingHelper } from '@shopify/flash-list';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Banner } from '@/components/shared/banner';
import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { LiveAnswer } from '@/features/copilot/chat/live-answer';
import { answerState } from '@/features/copilot/chat/moods';
import { citedSegments, plainText, superscript } from '@/features/copilot/chat/text';
import type { AssistantMessage } from '@/features/copilot/schemas';
import { ActionIcon } from '@/features/copilot/components/action-icon';
import { formatNumber } from '@/lib/format';
import { StreamingText } from '@/screens/wappi/components/streaming-text';
import { WidgetView } from '@/screens/wappi/components/widgets/widget-view';
import { useLocale } from '@/i18n/use-locale';

import { ActionList } from './action-list';
import { actionsEnter, ElapsedTimer, followUpEnter, widgetEnter } from './answer-parts';

export type AnswerSheet = 'steps' | 'source' | 'sent' | 'sql' | 'feedback';

const noop = () => () => {};
const noAnswer = () => undefined;
const AnswerWidget = memo(function AnswerWidget(props: Parameters<typeof WidgetView>[0]) {
  return <WidgetView {...props} />;
});

export const AnswerCard = memo(function AnswerCard({
  message: row,
  live,
  last,
  open,
  feedback,
  retry,
  followUp,
  ended,
  detail,
  ratingPending,
  reading,
  read,
  newTurn,
  notify,
  question,
  ask,
}: {
  message: AssistantMessage;
  live?: LiveAnswer;
  /** Keep the in-progress avatar moving only while its screen is focused. */
  last?: boolean;
  open: (kind: AnswerSheet, message: AssistantMessage) => void;
  feedback: (messageId: string, value: 'up' | null) => void;
  retry?: () => void;
  newTurn?: boolean;
  followUp?: (text: string) => void;
  ended: ReadonlySet<string>;
  detail: 'daily' | 'hourly';
  ratingPending: boolean;
  reading: boolean;
  read?: (id: string, text: string) => void;
  notify: (message: string) => void;
  /** The user's question this answer follows. */
  question?: string;
  /** Sends a question; absent while the chat cannot send. */
  ask?: (text: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = useLocale();
  const { getMappingKey } = useMappingHelper();
  const message =
    useSyncExternalStore(live?.subscribe ?? noop, live?.getSnapshot ?? noAnswer) ?? row;
  const { reply, phase } = message;
  const step = message.steps.at(-1);
  const isWorking = phase === 'thinking' || phase === 'working' || phase === 'streaming';
  const showTimer = phase === 'thinking' || phase === 'working';
  const [copied, setCopied] = useState<{ id: string }>();
  useEffect(() => {
    if (!copied || copied.id !== message.id) return;
    const timer = setTimeout(() => setCopied(undefined), 2000);
    return () => clearTimeout(timer);
  }, [copied, message.id]);
  const { segments, cited } = citedSegments(message.text, reply?.sources);
  const openSources = useCallback(() => open('source', message), [open, message]);
  const duration =
    message.duration === undefined
      ? ''
      : t('wappi.steps.seconds', {
          seconds: formatNumber(message.duration / 1000, locale, { maximumFractionDigits: 1 }),
        });
  const errorKey = `wappi.errors.${message.error}`;
  async function copyAnswer() {
    const copied = await Clipboard.setStringAsync(plainText(message.text)).catch(() => false);
    if (copied) {
      setCopied({ id: message.id });
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    notify(t(copied ? 'wappi.clipboard.copied' : 'wappi.clipboard.failed'));
  }

  return (
    <View className="gap-2">
      {step && !isWorking ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          onPress={() => open('steps', message)}
        >
          <ButtonText numberOfLines={1}>
            {t('wappi.steps.worked', { count: message.steps.length })}
            {duration ? ` · ${duration}` : ''}
          </ButtonText>
        </Button>
      ) : null}
      {message.text ? (
        <View className="max-w-[92%] self-start rounded-3xl rounded-bl-md bg-card px-4 py-2">
          <StreamingText segments={segments} phase={phase} />
        </View>
      ) : null}
      {isWorking ? (
        <View className="flex-row items-center gap-2">
          <WappiAvatar state={answerState(message)} live={last} size={32} />
          {step && showTimer ? (
            <Button
              size="sm"
              variant="ghost"
              className="shrink"
              onPress={() => open('steps', message)}
            >
              <ButtonText numberOfLines={1}>{step.label}</ButtonText>
            </Button>
          ) : phase === 'thinking' ? (
            <Text accessibilityLiveRegion="polite" className="text-muted-foreground">
              {t('wappi.replying')}
            </Text>
          ) : null}
          {showTimer ? <ElapsedTimer startedAt={message.startedAt} locale={locale} /> : null}
        </View>
      ) : null}
      {phase === 'stopped' ? <Text size="sm">{t('wappi.stopped')}</Text> : null}
      {cited.length || reply?.sql ? (
        <View className="flex-row flex-wrap gap-2">
          {cited.map(({ n, title }, index) => (
            <Button
              key={getMappingKey(n, index)}
              size="sm"
              variant="secondary"
              className="max-w-full"
              accessibilityLabel={`${t('wappi.source.title')}: ${title}`}
              onPress={openSources}
            >
              <ButtonText numberOfLines={1} className="shrink">
                {superscript(n)} {title}
              </ButtonText>
            </Button>
          ))}
          {reply?.sql ? (
            <Button size="sm" variant="outline" onPress={() => open('sql', message)}>
              <ButtonText>{t('wappi.sql')}</ButtonText>
            </Button>
          ) : null}
        </View>
      ) : null}
      {reply?.widgets.map((widget, index) => (
        <Animated.View
          entering={widgetEnter(index)}
          key={getMappingKey(widget.kind + index, index)}
        >
          <AnswerWidget
            widget={widget}
            ended={widget.kind === 'watch' && ended.has(widget.id)}
            daily={detail === 'daily'}
          />
        </Animated.View>
      ))}
      <ActionList message={message} question={question} ask={ask} />
      {phase === 'error' ? (
        <>
          <Banner tone="error">{t(i18n.exists(errorKey) ? errorKey : 'wappi.errors.other')}</Banner>
          {retry ? (
            <Button size="sm" variant="outline" onPress={retry}>
              <ButtonText>{t(newTurn ? 'wappi.retryNew' : 'wappi.retry')}</ButtonText>
            </Button>
          ) : null}
        </>
      ) : null}
      {phase === 'done' && (reply || read) ? (
        <Animated.View entering={actionsEnter} className="flex-row flex-wrap items-center">
          {message.text ? (
            <Button
              size="icon"
              variant="ghost"
              accessibilityLabel={t('wappi.clipboard.copy')}
              onPress={() => void copyAnswer()}
            >
              <ActionIcon action={copied?.id === message.id ? 'copied' : 'copy'} />
            </Button>
          ) : null}
          {read ? (
            <Button
              size="icon"
              variant="ghost"
              accessibilityLabel={t(reading ? 'wappi.voice.stopReading' : 'wappi.voice.read')}
              onPress={() => read(message.id, message.text)}
            >
              <ActionIcon action={reading ? 'stop' : 'read'} />
            </Button>
          ) : null}
          {reply ? (
            <>
              <Button
                size="icon"
                variant={message.feedback === 'up' ? 'secondary' : 'ghost'}
                isDisabled={ratingPending}
                accessibilityState={{ selected: message.feedback === 'up' }}
                accessibilityLabel={t('wappi.feedback.good')}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  feedback(message.id, message.feedback === 'up' ? null : 'up');
                }}
              >
                <ActionIcon action="good" />
              </Button>
              <Button
                size="icon"
                variant={message.feedback === 'down' ? 'secondary' : 'ghost'}
                isDisabled={ratingPending}
                accessibilityState={{ selected: message.feedback === 'down' }}
                accessibilityLabel={t('wappi.feedback.bad')}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => {});
                  return message.feedback === 'down'
                    ? feedback(message.id, null)
                    : open('feedback', message);
                }}
              >
                <ActionIcon action="bad" />
              </Button>
            </>
          ) : null}
          {reply?.sent?.parties.length || reply?.sent?.data.length ? (
            <Button
              size="icon"
              variant="ghost"
              className="self-start"
              accessibilityLabel={t('wappi.sent.count', { count: reply.sent.data.length })}
              onPress={() => open('sent', message)}
            >
              <ActionIcon action="sent" />
            </Button>
          ) : null}
          {reply && reply.steps.length > 0 ? (
            <Badge
              variant={
                reply.tier === 'inferred'
                  ? 'warning'
                  : reply.tier === 'measured'
                    ? 'success'
                    : 'outline'
              }
              className="ml-auto"
            >
              <BadgeText>{t(`wappi.tiers.${reply.tier}`)}</BadgeText>
            </Badge>
          ) : null}
        </Animated.View>
      ) : null}
      {phase === 'done' && followUp ? (
        <Text size="xs" className="text-muted-foreground">
          {t('wappi.aiNote')}
        </Text>
      ) : null}
      {phase === 'done' && followUp && reply?.followUps.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {reply.followUps.map((item, index) => (
            <Animated.View
              key={getMappingKey(item, index)}
              entering={followUpEnter(index)}
              className="mr-2"
            >
              <Button size="sm" variant="outline" onPress={() => followUp(item)}>
                <ButtonText>{item}</ButtonText>
              </Button>
            </Animated.View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
});
