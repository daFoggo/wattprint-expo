import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { ArrowDownIcon } from '@/components/ui/icon';

const motion = ReduceMotion.System;

/** Round ↓ that grows a label while Wappi writes below the fold, or once a new reply is there. */
export function JumpToLatest({
  state,
  onPress,
}: {
  state: 'idle' | 'writing' | 'new';
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const label =
    state === 'writing' ? t('wappi.jump.writing') : state === 'new' ? t('wappi.jump.newReply') : '';
  return (
    <Animated.View
      entering={FadeIn.duration(200).reduceMotion(motion)}
      exiting={FadeOut.duration(150).reduceMotion(motion)}
      layout={LinearTransition.duration(300).reduceMotion(motion)}
      style={{ position: 'absolute', bottom: 8, alignSelf: 'center' }}
    >
      <Button
        size={label ? 'sm' : 'icon'}
        variant="outline"
        className="bg-background rounded-full"
        accessibilityLabel={label || t('wappi.jump.latest')}
        onPress={onPress}
      >
        <ButtonIcon as={ArrowDownIcon} />
        {label ? <ButtonText>{state === 'writing' ? `● ${label}` : label}</ButtonText> : null}
      </Button>
    </Animated.View>
  );
}
