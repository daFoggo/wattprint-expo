import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { SheetHeader } from '@/components/shared/sheet-header';
import { ActionsheetScrollView } from '@/components/ui/actionsheet';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useSetConsent } from '@/features/privacy/hooks/use-privacy-actions';

// Same rows as the web consent dialog, shown before anything is sent.
const rows = ['what', 'to', 'where', 'note', 'who', 'off'] as const;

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
    <BottomSheet open onClose={close}>
      <SheetHeader title={t('wappi.consent.title')} onClose={close} closeLabel={t('wappi.close')} />
      <ActionsheetScrollView keyboardShouldPersistTaps="handled">
        <View className="w-full gap-3 px-4 pb-6">
          <Text>{t('wappi.consent.description')}</Text>
          {rows.map((row) => (
            <View key={row} className="gap-1">
              <Text size="sm" bold>
                {t(`wappi.consent.labels.${row}`)}
              </Text>
              <Text size="sm">{t(`wappi.consent.rows.${row}`)}</Text>
            </View>
          ))}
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
        </View>
      </ActionsheetScrollView>
    </BottomSheet>
  );
}
