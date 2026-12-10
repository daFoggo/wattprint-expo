import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/banner';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useSetConsent } from '@/features/privacy/hooks/use-privacy-actions';

import { WappiSheet } from './conversation-sheet';

export function ConsentSheet({
  online,
  close,
  accept,
}: {
  online: boolean;
  close: () => void;
  accept: () => void;
}) {
  const { t } = useTranslation();
  const grant = useSetConsent();

  return (
    <WappiSheet title={t('wappi.consent.title')} close={close}>
      <Text>{t('wappi.consent.data')}</Text>
      {grant.isError ? <Banner tone="error">{t('wappi.errors.write')}</Banner> : null}
      <View className="flex-row justify-end gap-2">
        <Button variant="ghost" onPress={close} isDisabled={grant.isPending}>
          <ButtonText>{t('wappi.consent.decline')}</ButtonText>
        </Button>
        <Button
          isDisabled={grant.isPending || !online}
          onPress={() =>
            grant.mutate(
              { purpose: 'wappi', granted: true },
              {
                onSuccess: () => {
                  close();
                  accept();
                },
              },
            )
          }
        >
          {grant.isPending ? <ButtonSpinner /> : null}
          <ButtonText>{t('wappi.consent.accept')}</ButtonText>
        </Button>
      </View>
    </WappiSheet>
  );
}
