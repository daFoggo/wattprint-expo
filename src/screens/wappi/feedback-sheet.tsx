import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SegmentedControl } from '@/components/segmented-control';
import { Button, ButtonText } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';

import { WappiSheet } from './conversation-sheet';

export const feedbackReasons = ['incorrect', 'unclear', 'other'] as const;
export type FeedbackDetails = {
  reason: (typeof feedbackReasons)[number];
  includeConversation: boolean;
};

export function FeedbackSheet({
  close,
  submit,
  initial,
}: {
  close: () => void;
  submit: (details: FeedbackDetails) => void;
  initial?: FeedbackDetails;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState(initial?.reason ?? 'incorrect');
  const [includeConversation, setIncludeConversation] = useState(
    initial?.includeConversation ?? false,
  );
  const shareLabel = t('wappi.feedback.share');

  return (
    <WappiSheet title={t('wappi.feedback.bad')} close={close}>
      <SegmentedControl
        value={reason}
        onChange={setReason}
        options={feedbackReasons.map((value) => ({ value, label: t(`wappi.feedback.${value}`) }))}
      />
      <View className="min-h-12 flex-row items-center justify-between gap-2">
        <Text className="flex-1">{shareLabel}</Text>
        <Switch
          accessibilityLabel={shareLabel}
          value={includeConversation}
          onValueChange={setIncludeConversation}
        />
      </View>
      <Button onPress={() => submit({ reason, includeConversation })}>
        <ButtonText>{t('wappi.feedback.send')}</ButtonText>
      </Button>
    </WappiSheet>
  );
}
