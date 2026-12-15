import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Text as NativeText, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { type AnswerSegment, superscript, toParagraphs } from '@/features/copilot/chat/text';

const AnimatedText = Animated.createAnimatedComponent(NativeText);
const appear = FadeIn.duration(340).reduceMotion(ReduceMotion.System);

function segmentsEqual(a: readonly AnswerSegment[], b: readonly AnswerSegment[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const left = a[i];
    const right = b[i];
    if (left === right) continue;
    if (typeof left === 'string' || typeof right === 'string') return false;
    if (left.label !== right.label) return false;
  }
  return true;
}

const Paragraph = memo(
  function Paragraph({ segments, tail }: { segments: AnswerSegment[]; tail: boolean }) {
    const { t } = useTranslation();
    return (
      <Text selectable={!tail} className="leading-6">
        {segments.map((segment, i) =>
          typeof segment === 'string' ? (
            tail ? (
              segment.match(/\s+|\S+/g)?.map((part, index) =>
                part.trim() ? (
                  <AnimatedText key={index} entering={appear}>
                    {part}
                  </AnimatedText>
                ) : (
                  part
                ),
              )
            ) : (
              segment
            )
          ) : (
            <Text
              key={i}
              className="font-semibold text-primary-strong"
              accessibilityLabel={t('wappi.source.citation', { count: segment.label })}
            >
              {superscript(segment.label)}
            </Text>
          ),
        )}
        {tail ? (
          <Text importantForAccessibility="no" accessibilityElementsHidden>
            ▏
          </Text>
        ) : null}
      </Text>
    );
  },
  (a, b) => a.tail === b.tail && segmentsEqual(a.segments, b.segments),
);

export function StreamingText({ segments, phase }: { segments: AnswerSegment[]; phase: string }) {
  const paragraphs = toParagraphs(segments);
  return (
    <View className="gap-2" accessibilityLiveRegion={phase === 'done' ? 'polite' : 'none'}>
      {paragraphs.map((paragraph, index) => (
        <Paragraph
          key={index}
          segments={paragraph}
          tail={phase === 'streaming' && index === paragraphs.length - 1}
        />
      ))}
    </View>
  );
}
