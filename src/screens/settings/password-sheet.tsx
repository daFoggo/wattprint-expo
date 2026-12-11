import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { FormField } from '@/components/form-field';
import { SheetHeader } from '@/components/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { useChangePassword } from '@/features/profile/hooks/use-account-mutations';
import { passwordInputSchema } from '@/features/profile/schemas';
import { formatAccountError, isStepUpRequired } from '@/features/profile/step-up-error';
import { showSnackbar } from '@/stores/snackbar-store';

import { StepUpSheet } from './step-up-sheet';

export type PasswordSheetProps = {
  isOpen: boolean;
  hasPassword: boolean;
  totp: boolean;
  onClose: () => void;
};

export function PasswordSheet(props: PasswordSheetProps) {
  if (!props.isOpen) return null;
  return <PasswordSheetBody {...props} />;
}

function PasswordSheetBody({ hasPassword, totp, onClose }: PasswordSheetProps) {
  const { t } = useTranslation();
  const changePassword = useChangePassword();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [stepUpToken, setStepUpToken] = useState<string | null>(null);
  const [stepUpOpen, setStepUpOpen] = useState(false);

  const submitWithToken = async (nextPassword: string, token: string | null) => {
    setSubmitError(null);
    try {
      const result = await changePassword.mutateAsync({
        password: nextPassword,
        stepUp: token ?? undefined,
      });
      showSnackbar(
        result.sessions_revoked
          ? t('account.passwordSheet.saved')
          : t('account.passwordSheet.savedSessionsLeft'),
      );
      onClose();
    } catch (error) {
      if (isStepUpRequired(error)) {
        setStepUpToken(null);
        setStepUpOpen(true);
        return;
      }
      setSubmitError(formatAccountError(error, t));
    }
  };

  const handleSubmit = () => {
    const parsed = passwordInputSchema.safeParse(password);
    if (!parsed.success) {
      setFieldError(t('account.passwordSheet.required'));
      return;
    }
    if (password !== confirm) {
      setFieldError(t('account.passwordSheet.mismatch'));
      return;
    }
    setFieldError(null);
    void submitWithToken(parsed.data, stepUpToken);
  };

  const handleStepUpVerified = (token: string | null) => {
    setStepUpOpen(false);
    setStepUpToken(token);
    void submitWithToken(password, token);
  };

  const title = hasPassword
    ? t('account.passwordSheet.changeTitle')
    : t('account.passwordSheet.setTitle');
  const saveLabel = hasPassword
    ? t('account.passwordSheet.save')
    : t('account.passwordSheet.setSave');

  return (
    <>
      <Actionsheet isOpen={!stepUpOpen} onClose={onClose}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <View className="w-full pb-6">
            <SheetHeader title={title} closeLabel={t('settings.close')} onClose={onClose} />
            <ScrollView
              className="w-full"
              contentContainerClassName="gap-4 px-4 pt-2"
              keyboardShouldPersistTaps="handled"
            >
              {submitError ? <Banner tone="error">{submitError}</Banner> : null}
              <FormField label={t('account.passwordSheet.newLabel')}>
                <Input isDisabled={changePassword.isPending}>
                  <InputField
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      if (fieldError) setFieldError(null);
                    }}
                    secureTextEntry
                    textContentType="newPassword"
                    autoComplete="password-new"
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={256}
                    placeholder={t('account.passwordSheet.newPlaceholder')}
                    aria-label={t('account.passwordSheet.newLabel')}
                    accessibilityLabel={t('account.passwordSheet.newLabel')}
                  />
                </Input>
              </FormField>
              <FormField
                label={t('account.passwordSheet.confirmLabel')}
                error={fieldError ?? undefined}
              >
                <Input isInvalid={fieldError !== null} isDisabled={changePassword.isPending}>
                  <InputField
                    value={confirm}
                    onChangeText={(value) => {
                      setConfirm(value);
                      if (fieldError) setFieldError(null);
                    }}
                    secureTextEntry
                    textContentType="newPassword"
                    autoComplete="password-new"
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={256}
                    placeholder={t('account.passwordSheet.confirmPlaceholder')}
                    aria-label={t('account.passwordSheet.confirmLabel')}
                    accessibilityLabel={t('account.passwordSheet.confirmLabel')}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                  />
                </Input>
              </FormField>
              <Button size="lg" isDisabled={changePassword.isPending} onPress={handleSubmit}>
                {changePassword.isPending ? <ButtonSpinner /> : null}
                <ButtonText>{saveLabel}</ButtonText>
              </Button>
            </ScrollView>
          </View>
        </ActionsheetContent>
      </Actionsheet>

      <StepUpSheet
        purpose="password"
        totp={totp}
        isOpen={stepUpOpen}
        onClose={() => setStepUpOpen(false)}
        onVerified={handleStepUpVerified}
      />
    </>
  );
}
