import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';

import { WappiSheet } from './conversation-sheet';

export function FeedbackSheet({
  close,
  submit,
  pending,
  failed,
}: {
  close: () => void;
  submit: (share: boolean) => void;
  pending: boolean;
  failed: boolean;
}) {
  const { t } = useTranslation();
  const [share, setShare] = useState(false);
  const label = t('wappi.feedback.share');
  return (
    <WappiSheet title={t('wappi.feedback.bad')} close={close}>
      <View className="min-h-12 flex-row items-center justify-between gap-2">
        <Text className="flex-1">{label}</Text>
        <Switch accessibilityLabel={label} value={share} onValueChange={setShare} />
      </View>
      {failed ? <Banner tone="error">{t('wappi.errors.write')}</Banner> : null}
      <Button isDisabled={pending} onPress={() => submit(share)}>
        {pending ? <ButtonSpinner /> : null}
        <ButtonText>{t('wappi.feedback.send')}</ButtonText>
      </Button>
    </WappiSheet>
  );
}
