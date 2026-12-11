import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { z } from 'zod';

import { Banner } from '@/components/banner';
import { DetailHeader } from '@/components/detail-header';
import { FormField } from '@/components/form-field';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useForgotPassword } from '@/features/auth/hooks/use-forgot-password';
import { ApiError, errorCode, errorMessage } from '@/lib/errors';

const emailSchema = z.string().trim().max(320).pipe(z.email());

export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const forgotPassword = useForgotPassword();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  const handleSubmit = () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(t('auth.signIn.emailInvalid'));
      return;
    }
    setEmailError(null);
    forgotPassword.mutate(parsed.data);
  };

  const errorBanner = forgotPassword.isError
    ? forgotPassword.error instanceof ApiError &&
      (forgotPassword.error.status === 429 || errorCode(forgotPassword.error) === 'rate_limited')
      ? t('auth.forgotPassword.rateLimited')
      : errorMessage(forgotPassword.error, t)
    : null;

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('auth.forgotPassword.title')}
          backLabel={t('auth.forgotPassword.back')}
          onBack={() => router.back()}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-6 pt-4 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        <Text size="sm" className="text-muted-foreground">
          {t('auth.forgotPassword.hint')}
        </Text>

        {forgotPassword.isSuccess ? (
          <Banner tone="success">{t('auth.forgotPassword.sent')}</Banner>
        ) : null}

        {errorBanner ? <Banner tone="error">{errorBanner}</Banner> : null}

        <FormField label={t('auth.forgotPassword.emailLabel')} error={emailError ?? undefined}>
          <Input isInvalid={emailError !== null} isDisabled={forgotPassword.isPending}>
            <InputField
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (emailError !== null) setEmailError(null);
              }}
              placeholder={t('auth.forgotPassword.emailPlaceholder')}
              aria-label={t('auth.forgotPassword.emailLabel')}
              accessibilityLabel={t('auth.forgotPassword.emailLabel')}
              keyboardType="email-address"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={handleSubmit}
            />
          </Input>
        </FormField>

        <Button
          size="lg"
          isDisabled={forgotPassword.isPending}
          accessibilityLabel={t('auth.forgotPassword.submit')}
          accessibilityState={{
            busy: forgotPassword.isPending,
            disabled: forgotPassword.isPending,
          }}
          onPress={handleSubmit}
        >
          {forgotPassword.isPending ? <ButtonSpinner /> : null}
          <ButtonText>{t('auth.forgotPassword.submit')}</ButtonText>
        </Button>
      </ScrollView>
    </View>
  );
}
