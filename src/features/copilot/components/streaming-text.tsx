import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Text as NativeText, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { type AnswerSegment, toParagraphs } from '@/features/copilot/text';

const AnimatedText = Animated.createAnimatedComponent(NativeText);
const appear = FadeIn.duration(340).reduceMotion(ReduceMotion.System);

const Paragraph = memo(
  function Paragraph({
    segments,
    tail,
    onCitation,
  }: {
    segments: AnswerSegment[];
    signature: string;
    tail: boolean;
    onCitation: () => void;
  }) {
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
              className="bg-muted font-mono text-xs text-primary-strong"
              accessibilityRole="button"
              accessibilityLabel={t('wappi.source.citation', { count: segment.label })}
              onPress={onCitation}
            >
              {' '}
              {segment.label}{' '}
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
  (a, b) => a.signature === b.signature && a.tail === b.tail && a.onCitation === b.onCitation,
);

export function StreamingText({
  segments,
  phase,
  onCitation,
}: {
  segments: AnswerSegment[];
  phase: string;
  onCitation: () => void;
}) {
  const paragraphs = toParagraphs(segments);
  return (
    <View className="gap-2" accessibilityLiveRegion={phase === 'done' ? 'polite' : 'none'}>
      {paragraphs.map((paragraph, index) => (
        <Paragraph
          key={index}
          segments={paragraph}
          signature={JSON.stringify(paragraph)}
          tail={phase === 'streaming' && index === paragraphs.length - 1}
          onCitation={onCitation}
        />
      ))}
    </View>
  );
}
