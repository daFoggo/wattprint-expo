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
import { Text } from '@/components/ui/text';
import { useReauthenticate } from '@/features/auth/hooks/use-reauthenticate';
import { useSendStepUp, useVerifyStepUp } from '@/features/profile/hooks/use-account-mutations';
import { codeInputSchema, type StepUpPurpose } from '@/features/profile/schemas';
import { formatAccountError } from '@/features/profile/step-up-error';
import { errorCode } from '@/lib/errors';
import { showSnackbar } from '@/stores/snackbar-store';

export type StepUpSheetProps = {
  purpose: StepUpPurpose;
  totp: boolean;
  isOpen: boolean;
  onClose: () => void;
  onVerified: (token: string | null) => void;
};

export function StepUpSheet(props: StepUpSheetProps) {
  if (!props.isOpen) return null;
  return <StepUpSheetBody {...props} />;
}

function StepUpSheetBody({ purpose, totp, onClose, onVerified }: StepUpSheetProps) {
  const { t } = useTranslation();
  const sendStepUp = useSendStepUp();
  const verifyStepUp = useVerifyStepUp();
  const reauth = useReauthenticate();

  const [useBrowser, setUseBrowser] = useState(totp);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSend = async () => {
    setErrorText(null);
    try {
      await sendStepUp.mutateAsync(purpose);
      setSent(true);
    } catch (error) {
      if (errorCode(error) === 'step_up_browser') {
        setUseBrowser(true);
        return;
      }
      setErrorText(formatAccountError(error, t));
    }
  };

  const handleVerify = async () => {
    const parsed = codeInputSchema.safeParse(code.trim());
    if (!parsed.success) {
      setErrorText(t('account.errors.codeInvalid'));
      return;
    }
    setErrorText(null);
    try {
      const token = await verifyStepUp.mutateAsync({ purpose, code: parsed.data });
      onVerified(token);
    } catch (error) {
      setErrorText(formatAccountError(error, t));
    }
  };

  const handleReauth = async () => {
    setErrorText(null);
    try {
      const status = await reauth.mutateAsync();
      if (status === 'success') {
        onVerified(null);
      } else if (status === 'mismatch') {
        showSnackbar(t('account.actionStatus.mismatch'));
      } else if (status === 'cancelled') {
        showSnackbar(t('account.stepUp.cancelled'));
      } else {
        showSnackbar(t('account.actionStatus.error'));
      }
    } catch {
      showSnackbar(t('account.actionStatus.error'));
    }
  };

  const busy = sendStepUp.isPending || verifyStepUp.isPending || reauth.isPending;

  return (
    <Actionsheet isOpen onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full pb-6">
          <SheetHeader
            title={t('account.stepUp.title')}
            closeLabel={t('settings.close')}
            onClose={onClose}
          />
          <View className="gap-4 px-4 pt-2">
            {errorText ? <Banner tone="error">{errorText}</Banner> : null}

            {useBrowser ? (
              <>
                <Text size="sm" className="text-muted-foreground">
                  {t('account.stepUp.browserHint')}
                </Text>
                <Button size="lg" isDisabled={busy} onPress={() => void handleReauth()}>
                  {reauth.isPending ? <ButtonSpinner /> : null}
                  <ButtonText>{t('account.stepUp.browserAction')}</ButtonText>
                </Button>
              </>
            ) : !sent ? (
              <>
                <Text size="sm" className="text-muted-foreground">
                  {t('account.stepUp.codeHint')}
                </Text>
                <Button size="lg" isDisabled={busy} onPress={() => void handleSend()}>
                  {sendStepUp.isPending ? <ButtonSpinner /> : null}
                  <ButtonText>{t('account.stepUp.sendCode')}</ButtonText>
                </Button>
              </>
            ) : (
              <>
                <Text size="sm" className="text-muted-foreground">
                  {t('account.stepUp.enterCodeHint')}
                </Text>
                <FormField label={t('account.stepUp.codeLabel')}>
                  <Input isDisabled={busy}>
                    <InputField
                      value={code}
                      onChangeText={(value) => {
                        setCode(value.replace(/\D/g, '').slice(0, 6));
                        if (errorText) setErrorText(null);
                      }}
                      keyboardType="number-pad"
                      textContentType="oneTimeCode"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder={t('account.stepUp.codePlaceholder')}
                      aria-label={t('account.stepUp.codeLabel')}
                      accessibilityLabel={t('account.stepUp.codeLabel')}
                      returnKeyType="done"
                      onSubmitEditing={() => void handleVerify()}
                    />
                  </Input>
                </FormField>
                <Button
                  size="lg"
                  isDisabled={busy || code.trim().length !== 6}
                  onPress={() => void handleVerify()}
                >
                  {verifyStepUp.isPending ? <ButtonSpinner /> : null}
                  <ButtonText>{t('account.stepUp.verify')}</ButtonText>
                </Button>
                <Button variant="ghost" isDisabled={busy} onPress={() => void handleSend()}>
                  <ButtonText>{t('account.stepUp.resend')}</ButtonText>
                </Button>
              </>
            )}
          </View>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}
