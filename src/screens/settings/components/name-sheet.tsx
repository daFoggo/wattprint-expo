import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { FormField } from '@/components/shared/form-field';
import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { useRename } from '@/features/profile/hooks/use-account-mutations';
import { nameInputSchema } from '@/features/profile/schemas';
import { formatAccountError } from '@/features/profile/step-up-error';
import { showSnackbar } from '@/stores/snackbar-store';

export type NameSheetProps = {
  isOpen: boolean;
  initialName: string;
  onClose: () => void;
};

export function NameSheet({ isOpen, initialName, onClose }: NameSheetProps) {
  if (!isOpen) return null;
  return <NameSheetBody initialName={initialName} onClose={onClose} />;
}

function NameSheetBody({ initialName, onClose }: { initialName: string; onClose: () => void }) {
  const { t } = useTranslation();
  const rename = useRename();
  const [name, setName] = useState(initialName);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSave = async () => {
    const parsed = nameInputSchema.safeParse(name);
    if (!parsed.success) {
      setFieldError(t('account.name.required'));
      return;
    }
    setFieldError(null);
    setSubmitError(null);
    try {
      await rename.mutateAsync(parsed.data);
      showSnackbar(t('account.name.saved'));
      onClose();
    } catch (error) {
      setSubmitError(formatAccountError(error, t));
    }
  };

  return (
    <Actionsheet isOpen onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full pb-6">
          <SheetHeader
            title={t('account.name.title')}
            closeLabel={t('settings.close')}
            onClose={onClose}
          />
          <View className="gap-4 px-4 pt-2">
            {submitError ? <Banner tone="error">{submitError}</Banner> : null}
            <FormField label={t('account.name.label')} error={fieldError ?? undefined}>
              <Input isInvalid={fieldError !== null} isDisabled={rename.isPending}>
                <InputField
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    if (fieldError) setFieldError(null);
                  }}
                  placeholder={t('account.name.placeholder')}
                  aria-label={t('account.name.label')}
                  accessibilityLabel={t('account.name.label')}
                  autoCapitalize="words"
                  maxLength={255}
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSave()}
                />
              </Input>
            </FormField>
            <Button size="lg" isDisabled={rename.isPending} onPress={() => void handleSave()}>
              {rename.isPending ? <ButtonSpinner /> : null}
              <ButtonText>{t('account.name.save')}</ButtonText>
            </Button>
          </View>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}
