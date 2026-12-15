import { memo } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import type { UserMessage } from '@/features/copilot/schemas';

const bubbleEnter = FadeIn.duration(280).reduceMotion(ReduceMotion.System);

export const ChatBubble = memo(function ChatBubble({
  message,
  enter,
}: {
  message: UserMessage;
  enter?: boolean;
}) {
  return (
    <Animated.View entering={enter ? bubbleEnter : undefined} className="max-w-[82%] self-end">
      <View className="bg-primary-strong rounded-3xl rounded-br-md px-4 py-2">
        <Text selectable className="text-primary-foreground">
          {message.text}
        </Text>
      </View>
    </Animated.View>
  );
});
