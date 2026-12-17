import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, {
  cancelAnimation,
  FadeOut,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  ZoomIn,
  type SharedValue,
} from 'react-native-reanimated';

import { Banner } from '@/components/shared/banner';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { MOODS } from '@/components/shared/wappi-avatar/moods';
import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { ArrowUpIcon, CloseIcon, Icon, RepeatIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ActionIcon } from '@/features/copilot/components/action-icon';
import type { VoicePhase } from '@/features/copilot/voice/use-voice-session';
import type { VoiceIssue } from '@/features/copilot/voice/voice-errors';

import { VoiceStageField } from './voice-stage-field';

const STAGE_SIZE = 240;
const AVATAR_SIZE = 136;
const SLOW_START_MS = 350;
// One size and one weight for the whole caption and status, so a chunk change never reflows the text;
// the spoken chunk differs by colour only. shortcut: the colour switches at once (nested Text cannot
// animate and Uniwind Pro is not installed), upgrade when a transition is wanted.
const CAPTION = 'text-center text-sm leading-5';

function buttonLabelKey(
  phase: VoicePhase,
  waiting: boolean,
  issue: VoiceIssue | undefined,
  holdTalk: boolean,
): string {
  if (phase === 'idle' || holdTalk) {
    if (issue === 'permission') return 'wappi.voice.labels.permission';
    if (issue === 'empty') return 'wappi.voice.labels.noSpeech';
    if (issue) return 'wappi.voice.labels.retry';
    if (waiting) return 'wappi.voice.labels.resume';
    return 'wappi.voice.labels.idle';
  }
  if (phase === 'starting') return 'wappi.voice.labels.starting';
  if (phase === 'listening') return 'wappi.voice.labels.listening';
  if (phase === 'thinking') return 'wappi.voice.labels.thinking';
  if (phase === 'confirming') return 'wappi.voice.labels.confirming';
  return 'wappi.voice.labels.speaking';
}

function stageMood(phase: VoicePhase, issue: VoiceIssue | undefined, mood: string | undefined) {
  if (phase === 'speaking') return MOODS.speaking;
  if (phase === 'listening' || phase === 'starting' || phase === 'confirming') {
    return MOODS.listening;
  }
  if (phase === 'thinking') return mood ?? MOODS.transcribing;
  if (issue) return MOODS.failed;
  return MOODS.idle;
}

export function VoiceMode({
  phase,
  line,
  spokenChunk = '',
  issue,
  waiting,
  ready,
  mood,
  level,
  toggle,
  endSession,
  card,
}: {
  phase: VoicePhase;
  line: string;
  spokenChunk?: string;
  issue?: VoiceIssue;
  waiting: boolean;
  ready: boolean;
  /** The chat turn's mood while Wappi thinks (tool, writing, done). */
  mood?: string;
  level: SharedValue<number>;
  toggle: () => void;
  endSession: () => void;
  /** The proposal Wappi is asking about, under the avatar. */
  card?: ReactNode;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const speakPulse = useSharedValue(0);
  const [slowStart, setSlowStart] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const userScrolled = useRef(false);
  const contentHeight = useRef(0);
  const viewportHeight = useRef(0);

  // Show "Starting" only when mic setup takes longer than 350 ms, avoiding a one-frame label flash.
  useEffect(() => {
    if (phase !== 'starting') return;
    const timer = setTimeout(() => setSlowStart(true), SLOW_START_MS);
    return () => {
      clearTimeout(timer);
      setSlowStart(false);
    };
  }, [phase]);

  useEffect(() => {
    if (reduced || phase !== 'speaking') {
      cancelAnimation(speakPulse);
      speakPulse.set(0);
      return;
    }
    speakPulse.set(0.15);
    speakPulse.set(withRepeat(withTiming(0.55, { duration: 240 }), -1, true));
    return () => cancelAnimation(speakPulse);
  }, [phase, reduced, speakPulse]);

  useEffect(() => {
    if (phase === 'thinking') userScrolled.current = false;
  }, [phase]);

  useEffect(() => {
    if (!line) {
      userScrolled.current = false;
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      return;
    }
    if (userScrolled.current) return;
    if (phase === 'speaking' && spokenChunk) {
      const idx = line.indexOf(spokenChunk);
      if (idx >= 0 && contentHeight.current > viewportHeight.current) {
        const y = Math.max(
          0,
          (idx / Math.max(1, line.length)) * contentHeight.current - viewportHeight.current * 0.35,
        );
        scrollRef.current?.scrollTo({ y, animated: !reduced });
      }
      return;
    }
    if (contentHeight.current > viewportHeight.current) {
      scrollRef.current?.scrollToEnd({ animated: !reduced });
    }
  }, [line, phase, reduced, spokenChunk]);

  const avatarMotion = useAnimatedStyle(() => {
    if (reduced) return {};
    const amount =
      phase === 'listening' ? level.get() : phase === 'speaking' ? speakPulse.get() : 0;
    return {
      transform: [{ translateY: -amount * 6 }, { scale: 1 + amount * 0.06 }],
    };
  });

  const active = phase !== 'idle';
  const holdTalk = phase === 'starting' && !slowStart && !line;
  const primary = !active || holdTalk;
  const labelKey = buttonLabelKey(phase, waiting, issue, holdTalk);
  const statusText = phase === 'listening' ? t('wappi.voice.labels.live') : undefined;
  const chunkIndex = phase === 'speaking' && spokenChunk ? line.indexOf(spokenChunk) : -1;

  return (
    <View className="flex-1 justify-between pb-8">
      <View className="flex-1 items-center justify-center gap-6 px-2">
        <Pressable
          testID="voice-stage"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          disabled={!ready && !active}
          onPress={toggle}
          className="items-center justify-center"
          style={{ width: STAGE_SIZE, height: STAGE_SIZE }}
        >
          <VoiceStageField size={STAGE_SIZE} phase={phase} level={level} />
          <Animated.View style={avatarMotion} pointerEvents="none">
            <WappiAvatar size={AVATAR_SIZE} live={active} state={stageMood(phase, issue, mood)} />
          </Animated.View>
        </Pressable>

        <View className="h-40 w-full max-w-sm items-center justify-center">
          {line ? (
            <ScrollView
              ref={scrollRef}
              testID="voice-caption"
              className="max-h-40 w-full"
              showsVerticalScrollIndicator={false}
              accessibilityLiveRegion="polite"
              onScrollBeginDrag={() => {
                userScrolled.current = true;
              }}
              onLayout={(event) => {
                viewportHeight.current = event.nativeEvent.layout.height;
              }}
              onContentSizeChange={(_w, h) => {
                contentHeight.current = h;
                if (!userScrolled.current && phase !== 'speaking' && h > viewportHeight.current) {
                  scrollRef.current?.scrollToEnd({ animated: !reduced });
                }
              }}
            >
              {chunkIndex >= 0 ? (
                <Text selectable testID="voice-caption-text" className={CAPTION}>
                  {chunkIndex > 0 ? (
                    <Text testID="voice-spoken-before" className="text-muted-foreground">
                      {line.slice(0, chunkIndex)}
                    </Text>
                  ) : null}
                  <Text testID="voice-spoken-chunk" className="text-foreground">
                    {spokenChunk}
                  </Text>
                  {chunkIndex + spokenChunk.length < line.length ? (
                    <Text testID="voice-spoken-after" className="text-foreground/50">
                      {line.slice(chunkIndex + spokenChunk.length)}
                    </Text>
                  ) : null}
                </Text>
              ) : (
                <Text
                  selectable
                  testID="voice-caption-text"
                  className={`${CAPTION} text-foreground`}
                >
                  {line}
                </Text>
              )}
            </ScrollView>
          ) : statusText ? (
            <Text
              testID="voice-status"
              accessibilityLiveRegion="polite"
              className={`${CAPTION} text-foreground`}
            >
              {statusText}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="items-center gap-3">
        {card}
        <View className="flex-row items-center gap-2">
          <Button
            variant={primary ? 'default' : 'outline'}
            size="lg"
            accessibilityLabel={t(labelKey)}
            onPress={toggle}
            isDisabled={!ready && !active}
          >
            {phase === 'idle' || holdTalk ? (
              issue ? (
                <ButtonIcon as={RepeatIcon} />
              ) : (
                <ActionIcon action="record" variant="primary" />
              )
            ) : phase === 'listening' ? (
              <ButtonIcon as={ArrowUpIcon} />
            ) : phase === 'speaking' || phase === 'confirming' ? (
              <ActionIcon action="stop" />
            ) : (
              <ButtonSpinner />
            )}
            <ButtonText>{t(labelKey)}</ButtonText>
          </Button>

          {active ? (
            <Animated.View
              entering={ZoomIn.duration(220).reduceMotion(ReduceMotion.System)}
              exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)}
              layout={LinearTransition.duration(220).reduceMotion(ReduceMotion.System)}
            >
              <RoundIconButton
                accessibilityLabel={t('wappi.voice.labels.end')}
                onPress={endSession}
              >
                <Icon as={CloseIcon} size="sm" className="text-muted-foreground" />
              </RoundIconButton>
            </Animated.View>
          ) : null}
        </View>

        {!active && issue ? <Banner tone="error">{t(`wappi.voice.errors.${issue}`)}</Banner> : null}
      </View>
    </View>
  );
}
