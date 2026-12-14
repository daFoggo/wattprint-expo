import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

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
import {
  useConfirmEmailChange,
  useRequestEmailChange,
} from '@/features/profile/hooks/use-account-mutations';
import { codeInputSchema, emailInputSchema } from '@/features/profile/schemas';
import { formatAccountError, isStepUpRequired } from '@/features/profile/step-up-error';
import { showSnackbar } from '@/stores/snackbar-store';

import { StepUpSheet } from './step-up-sheet';

export type EmailSheetProps = {
  isOpen: boolean;
  currentEmail: string;
  totp: boolean;
  onClose: () => void;
  onSaved?: (sessionsRevoked: boolean) => void;
};

export function EmailSheet(props: EmailSheetProps) {
  if (!props.isOpen) return null;
  return <EmailSheetBody {...props} />;
}

function EmailSheetBody({ currentEmail, totp, onClose, onSaved }: EmailSheetProps) {
  const { t } = useTranslation();
  const requestChange = useRequestEmailChange();
  const confirmChange = useConfirmEmailChange();

  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [code, setCode] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [stepUpToken, setStepUpToken] = useState<string | null>(null);
  const [stepUpOpen, setStepUpOpen] = useState(false);

  const sendCodeWithToken = async (nextEmail: string, token: string | null) => {
    setSubmitError(null);
    const resend = step === 'code';
    try {
      await requestChange.mutateAsync({ email: nextEmail, stepUp: token ?? undefined });
      if (resend) showSnackbar(t('account.email.resent', { email: nextEmail }));
      setPendingEmail(nextEmail);
      setCode('');
      setFieldError(null);
      setStep('code');
    } catch (error) {
      if (isStepUpRequired(error)) {
        setStepUpToken(null);
        setStepUpOpen(true);
        return;
      }
      setSubmitError(formatAccountError(error, t));
    }
  };

  const handleRequestEmail = () => {
    const parsed = emailInputSchema.safeParse(email);
    if (!parsed.success) {
      setFieldError(t('account.email.invalid'));
      return;
    }
    if (parsed.data.toLowerCase() === currentEmail.toLowerCase()) {
      setFieldError(t('account.email.same'));
      return;
    }
    setFieldError(null);
    void sendCodeWithToken(parsed.data, stepUpToken);
  };

  const handleStepUpVerified = (token: string | null) => {
    setStepUpOpen(false);
    setStepUpToken(token);
    const parsed = emailInputSchema.safeParse(step === 'code' ? pendingEmail : email);
    if (parsed.success) void sendCodeWithToken(parsed.data, token);
  };

  const handleConfirmCode = async () => {
    const parsed = codeInputSchema.safeParse(code.trim());
    if (!parsed.success) {
      setFieldError(t('account.errors.codeInvalid'));
      return;
    }
    setFieldError(null);
    setSubmitError(null);
    try {
      const result = await confirmChange.mutateAsync(parsed.data);
      onSaved?.(result.sessions_revoked);
      showSnackbar(
        result.sessions_revoked ? t('account.email.saved') : t('account.email.savedSessionsLeft'),
      );
      onClose();
    } catch (error) {
      setSubmitError(formatAccountError(error, t));
    }
  };

  const busy = requestChange.isPending || confirmChange.isPending;

  return (
    <>
      {!stepUpOpen ? (
        <Actionsheet isOpen onClose={onClose}>
          <ActionsheetBackdrop />
          <ActionsheetContent>
            <ActionsheetDragIndicatorWrapper>
              <ActionsheetDragIndicator />
            </ActionsheetDragIndicatorWrapper>
            <View className="w-full pb-6">
              <SheetHeader
                title={step === 'email' ? t('account.email.title') : t('account.email.codeTitle')}
                closeLabel={t('settings.close')}
                onClose={onClose}
              />
              <ScrollView
                className="w-full"
                contentContainerClassName="gap-4 px-4 pt-2"
                keyboardShouldPersistTaps="handled"
              >
                {submitError ? <Banner tone="error">{submitError}</Banner> : null}

                {step === 'email' ? (
                  <>
                    <FormField label={t('account.email.label')} error={fieldError ?? undefined}>
                      <Input isInvalid={fieldError !== null} isDisabled={busy}>
                        <InputField
                          value={email}
                          onChangeText={(value) => {
                            setEmail(value);
                            if (fieldError) setFieldError(null);
                          }}
                          keyboardType="email-address"
                          autoComplete="email"
                          textContentType="emailAddress"
                          autoCapitalize="none"
                          autoCorrect={false}
                          placeholder={t('account.email.placeholder')}
                          aria-label={t('account.email.label')}
                          accessibilityLabel={t('account.email.label')}
                          returnKeyType="done"
                          onSubmitEditing={handleRequestEmail}
                        />
                      </Input>
                    </FormField>
                    <Button size="lg" isDisabled={busy} onPress={handleRequestEmail}>
                      {requestChange.isPending ? <ButtonSpinner /> : null}
                      <ButtonText>{t('account.email.sendCode')}</ButtonText>
                    </Button>
                  </>
                ) : (
                  <>
                    <Text size="sm" className="text-muted-foreground">
                      {t('account.email.codeHint', { email: pendingEmail })}
                    </Text>
                    <FormField label={t('account.email.codeLabel')} error={fieldError ?? undefined}>
                      <Input isInvalid={fieldError !== null} isDisabled={busy}>
                        <InputField
                          value={code}
                          onChangeText={(value) => {
                            setCode(value.replace(/\D/g, '').slice(0, 6));
                            if (fieldError) setFieldError(null);
                          }}
                          keyboardType="number-pad"
                          textContentType="oneTimeCode"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder={t('account.email.codePlaceholder')}
                          aria-label={t('account.email.codeLabel')}
                          accessibilityLabel={t('account.email.codeLabel')}
                          returnKeyType="done"
                          onSubmitEditing={() => void handleConfirmCode()}
                        />
                      </Input>
                    </FormField>
                    <Button
                      size="lg"
                      isDisabled={busy || code.trim().length !== 6}
                      onPress={() => void handleConfirmCode()}
                    >
                      {confirmChange.isPending ? <ButtonSpinner /> : null}
                      <ButtonText>{t('account.email.confirm')}</ButtonText>
                    </Button>
                    <Button
                      variant="ghost"
                      isDisabled={busy}
                      onPress={() => void sendCodeWithToken(pendingEmail, stepUpToken)}
                    >
                      {requestChange.isPending ? <ButtonSpinner /> : null}
                      <ButtonText>{t('account.email.resend')}</ButtonText>
                    </Button>
                  </>
                )}
              </ScrollView>
            </View>
          </ActionsheetContent>
        </Actionsheet>
      ) : null}

      <StepUpSheet
        purpose="email"
        totp={totp}
        isOpen={stepUpOpen}
        onClose={() => setStepUpOpen(false)}
        onVerified={handleStepUpVerified}
      />
    </>
  );
}
