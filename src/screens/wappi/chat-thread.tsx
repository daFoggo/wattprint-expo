import { useMappingHelper } from '@shopify/flash-list';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ActivityIndicator, ScrollView, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Banner } from '@/components/banner';
import { Button, ButtonText } from '@/components/ui/button';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { VoiceIcon } from '@/features/copilot/components/voice-icon';
import { WidgetView } from '@/features/copilot/components/widget-view';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { StreamingText } from '@/features/copilot/components/streaming-text';
import type { LiveAnswer } from '@/features/copilot/live-answer';
import { answerState } from '@/features/copilot/moods';
import type { AssistantMessage, UserMessage } from '@/features/copilot/schemas';
import { citedSegments, plainText } from '@/features/copilot/text';
import { showSnackbar } from '@/stores/snackbar-store';

export type AnswerSheet = 'steps' | 'source' | 'sent' | 'sql' | 'feedback';

export const ChatBubble = memo(function ChatBubble({
  message,
  enter,
}: {
  message: UserMessage;
  enter?: boolean;
}) {
  return (
    <Animated.View
      entering={enter ? FadeIn.duration(280).reduceMotion(ReduceMotion.System) : undefined}
      className="max-w-[82%] self-end"
    >
      <View className="bg-muted rounded-3xl rounded-br-md px-4 py-2">
        <Text selectable>{message.text}</Text>
      </View>
    </Animated.View>
  );
});

const noop = () => () => {};
const noAnswer = () => undefined;

export const AnswerCard = memo(function AnswerCard({
  message: row,
  live,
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
  newTurn,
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
  daily: boolean;
  ratingPending: boolean;
  reading: boolean;
  read?: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const { getMappingKey } = useMappingHelper();
  const message =
    useSyncExternalStore(live?.subscribe ?? noop, live?.getSnapshot ?? noAnswer) ?? row;
  const { reply, phase } = message;
  const step = message.steps.at(-1);
  const isWorking = phase === 'thinking' || phase === 'working' || phase === 'streaming';
  const showTimer = phase === 'thinking' || phase === 'working';
  const [now, setNow] = useState(Date.now);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [copiedId, setCopiedId] = useState<string>();
  const { segments, cited } = citedSegments(message.text, reply?.sources);
  const openSources = useCallback(() => open('source', message), [open, message]);
  useEffect(() => {
    if (!showTimer) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [showTimer]);
  useEffect(() => {
    if (!showTimer) return;
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduceMotion(value);
    });
    return () => {
      mounted = false;
    };
  }, [showTimer]);
  const elapsed = showTimer ? Math.max(0, now - (message.startedAt ?? now)) : message.duration;
  const duration =
    elapsed === undefined
      ? ''
      : t('wappi.steps.seconds', {
          seconds: new Intl.NumberFormat(i18n.resolvedLanguage, {
            maximumFractionDigits: 1,
          }).format(showTimer ? Math.floor(elapsed / 1000) : elapsed / 1000),
        });
  const errorKey = `wappi.errors.${message.error}`;
  async function copyAnswer() {
    const copied = await Clipboard.setStringAsync(plainText(message.text)).catch(() => false);
    if (copied) {
      setCopiedId(message.id);
      setTimeout(() => setCopiedId((id) => (id === message.id ? undefined : id)), 2000);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    showSnackbar(t(copied ? 'wappi.clipboard.copied' : 'wappi.clipboard.failed'));
  }

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap items-center gap-2">
        <WappiAvatar state={answerState(message)} live={last && isWorking} size={24} />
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
          {showTimer && !reduceMotion ? (
            <ActivityIndicator colorClassName="accent-primary" />
          ) : null}
          <ButtonText numberOfLines={1}>
            {showTimer ? step.label : t('wappi.steps.worked', { count: message.steps.length })}
            {duration ? ` · ${duration}` : ''}
          </ButtonText>
        </Button>
      ) : phase === 'thinking' ? (
        <View className="flex-row items-center gap-2">
          <Text importantForAccessibility="no" className="text-muted-foreground">
            •••
          </Text>
          <Text accessibilityLiveRegion="polite">{t('wappi.replying')}</Text>
          <Text className="font-mono text-xs text-muted-foreground">{duration}</Text>
        </View>
      ) : null}
      {message.text ? <StreamingText segments={segments} phase={phase} /> : null}
      {phase === 'stopped' ? <Text size="sm">{t('wappi.stopped')}</Text> : null}
      {cited.length || reply?.sql ? (
        <View className="flex-row flex-wrap gap-2">
          {cited.length ? (
            <Button
              size="sm"
              variant="ghost"
              accessibilityLabel={t('wappi.source.title')}
              onPress={openSources}
            >
              <ButtonText>{cited.map(({ n, title }) => `${n} ${title}`).join(' · ')}</ButtonText>
            </Button>
          ) : null}
          {reply?.sql ? (
            <Button size="sm" variant="outline" onPress={() => open('sql', message)}>
              <ButtonText>{t('wappi.sql')}</ButtonText>
            </Button>
          ) : null}
        </View>
      ) : null}
      {reply?.widgets.map((widget, index) => (
        <Animated.View
          entering={FadeIn.duration(340)
            .delay(index * 60)
            .reduceMotion(ReduceMotion.System)}
          key={getMappingKey(widget.kind + index, index)}
        >
          <WidgetView
            widget={widget}
            ended={widget.kind === 'watch' && ended.has(widget.id)}
            daily={daily}
          />
        </Animated.View>
      ))}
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
        <Animated.View
          entering={FadeIn.duration(320).delay(60).reduceMotion(ReduceMotion.System)}
          className="flex-row flex-wrap"
        >
          {message.text ? (
            <Button
              size="icon"
              variant="ghost"
              accessibilityLabel={t('wappi.clipboard.copy')}
              onPress={() => void copyAnswer()}
            >
              <VoiceIcon action={copiedId === message.id ? 'copied' : 'copy'} />
            </Button>
          ) : null}
          {read ? (
            <Button
              size="icon"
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
                <VoiceIcon action="good" />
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
                <VoiceIcon action="bad" />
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
              <VoiceIcon action="sent" />
            </Button>
          ) : null}
        </Animated.View>
      ) : null}
      {phase === 'done' ? (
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
              entering={FadeIn.duration(320)
                .delay(120 + index * 60)
                .reduceMotion(ReduceMotion.System)}
              className="mr-1.5"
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
