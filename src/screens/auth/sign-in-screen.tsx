import { onlineManager } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Fragment, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { z } from 'zod';

import { Banner } from '@/components/shared/banner';
import { FormField } from '@/components/shared/form-field';
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Divider } from '@/components/ui/divider';
import { GlobeIcon } from '@/components/ui/icon';
import { Heading } from '@/components/ui/heading';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { env } from '@/env';
import { authErrorKey } from '@/features/auth/auth-error';
import { useSignIn } from '@/features/auth/hooks/use-sign-in';
import { useSignInGuest } from '@/features/auth/hooks/use-sign-in-guest';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { errorMessage } from '@/lib/errors';
import { usePreferencesStore } from '@/stores/preferences-store';

import { DemoHomesSheet } from '@/features/household/components/demo-homes-sheet';
import { GoogleMark } from '@/screens/auth/components/google-mark';

const SafeArea = withUniwind(SafeAreaView);
const emailSchema = z.string().trim().pipe(z.email());
const LEGAL = ['terms', 'privacy'] as const;
// Each language is named in itself, so these labels are the same in both locales.
const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
] as const;

const subscribeOnline = (onStoreChange: () => void) => onlineManager.subscribe(onStoreChange);
const getOnlineSnapshot = () => onlineManager.isOnline();

export function SignInScreen() {
  const { t, i18n } = useTranslation();
  const isOnline = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, () => true);
  const signIn = useSignIn();
  const signInGuest = useSignInGuest();
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);

  const otherLanguage = LANGUAGES[i18n.language === 'en' ? 1 : 0];

  const isPending = signIn.isPending || signInGuest.isPending;
  const isDisabled = isPending || !isOnline;
  const busyGoogle = signIn.isPending && signIn.variables === 'google';
  const busyEmail = signIn.isPending && !busyGoogle;
  const busyDemo = signInGuest.isPending;

  const activeError = signIn.error ?? signInGuest.error;
  const errorKey = authErrorKey(activeError);
  const bannerError = activeError
    ? errorKey
      ? t(errorKey)
      : errorMessage(activeError, t)
    : openFailed
      ? t('auth.errors.openPage')
      : null;

  // Same paths as the web app: Vietnamese is the landing site's default, without a prefix.
  const landing = `${env.EXPO_PUBLIC_LANDING_URL}${i18n.language === 'vi' ? '' : `/${i18n.language}`}`;

  const handleGoogle = () => {
    setEmailError(null);
    setOpenFailed(false);
    signIn.mutate('google');
  };

  const handleEmail = () => {
    setOpenFailed(false);
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(t('auth.signIn.emailInvalid'));
      return;
    }
    setEmailError(null);
    signIn.mutate({ loginHint: parsed.data });
  };

  const handleSelectDemo = (homeKey: string) => {
    setDemoOpen(false);
    setEmailError(null);
    setOpenFailed(false);
    signInGuest.mutate(homeKey);
  };

  const openLegal = (page: (typeof LEGAL)[number]) => {
    setOpenFailed(false);
    WebBrowser.openBrowserAsync(`${landing}/${page}`).catch(() => setOpenFailed(true));
  };

  return (
    <SafeArea className="bg-background flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow justify-center gap-4 px-6 py-6"
        keyboardShouldPersistTaps="handled"
      >
        <Button
          variant="ghost"
          size="sm"
          className="self-end"
          accessibilityLabel={otherLanguage.label}
          onPress={() => setLanguage(otherLanguage.value)}
        >
          <ButtonIcon as={GlobeIcon} />
          <ButtonText>{otherLanguage.label}</ButtonText>
        </Button>

        <View className="my-auto gap-4">
          <View className="items-center">
            <WappiAvatar state="playful" size={144} live />
          </View>

          <Heading size="2xl" accessibilityRole="header" className="text-center">
            {t('auth.signIn.title')}
          </Heading>

          {!isOnline ? (
            <Banner testID="sign-in-offline" tone="warning">
              {`${t('states.pausedTitle')}. ${t('states.pausedDescription')}`}
            </Banner>
          ) : null}

          {bannerError !== null ? <Banner tone="error">{bannerError}</Banner> : null}

          <Button
            variant="outline"
            size="lg"
            isDisabled={isDisabled}
            accessibilityLabel={t('auth.signIn.google')}
            accessibilityState={{ busy: busyGoogle, disabled: isDisabled }}
            onPress={handleGoogle}
          >
            {busyGoogle ? (
              <ButtonSpinner
                testID="sign-in-google-spinner"
                importantForAccessibility="no-hide-descendants"
              />
            ) : (
              <GoogleMark />
            )}
            <ButtonText>{t('auth.signIn.google')}</ButtonText>
          </Button>

          <View className="flex-row items-center gap-3">
            <Divider className="flex-1" />
            <Text size="xs" className="text-muted-foreground">
              {t('auth.signIn.or')}
            </Text>
            <Divider className="flex-1" />
          </View>

          <FormField error={emailError ?? undefined}>
            <Input isInvalid={emailError !== null} isDisabled={isDisabled}>
              <InputField
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (emailError !== null) setEmailError(null);
                }}
                placeholder={t('auth.signIn.emailPlaceholder')}
                aria-label={t('auth.signIn.emailLabel')}
                accessibilityLabel={t('auth.signIn.emailLabel')}
                keyboardType="email-address"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                returnKeyType="go"
                onSubmitEditing={handleEmail}
              />
            </Input>
          </FormField>

          <Button
            size="lg"
            isDisabled={isDisabled}
            accessibilityLabel={t('auth.signIn.continue')}
            accessibilityState={{ busy: busyEmail, disabled: isDisabled }}
            onPress={handleEmail}
          >
            {busyEmail ? (
              <ButtonSpinner
                testID="sign-in-email-spinner"
                importantForAccessibility="no-hide-descendants"
              />
            ) : null}
            <ButtonText>{t('auth.signIn.continue')}</ButtonText>
          </Button>

          <Button
            variant="link"
            size="sm"
            className="self-center"
            onPress={() => router.push('/forgot-password')}
          >
            <ButtonText>{t('auth.signIn.forgot')}</ButtonText>
          </Button>

          <Button
            variant="secondary"
            size="lg"
            isDisabled={isDisabled}
            accessibilityLabel={t('auth.signIn.tryDemo')}
            accessibilityState={{ busy: busyDemo, disabled: isDisabled }}
            onPress={() => setDemoOpen(true)}
          >
            {busyDemo ? (
              <ButtonSpinner
                testID="sign-in-demo-spinner"
                importantForAccessibility="no-hide-descendants"
              />
            ) : null}
            <ButtonText>{t('auth.signIn.tryDemo')}</ButtonText>
          </Button>
        </View>

        <View className="items-center">
          <Text size="xs" className="text-muted-foreground text-center">
            {t('auth.signIn.agree')}
          </Text>
          <View className="flex-row flex-wrap items-center justify-center">
            {LEGAL.map((page, index) => (
              <Fragment key={page}>
                {index > 0 ? (
                  <Text size="xs" className="text-muted-foreground">
                    {t('auth.signIn.and')}
                  </Text>
                ) : null}
                <Button variant="link" size="sm" role="link" onPress={() => openLegal(page)}>
                  <ButtonText numberOfLines={1}>{t(`auth.signIn.${page}`)}</ButtonText>
                </Button>
              </Fragment>
            ))}
          </View>
        </View>
      </ScrollView>

      <DemoHomesSheet
        isOpen={demoOpen}
        onClose={() => setDemoOpen(false)}
        onSelect={handleSelectDemo}
        isPending={isPending}
      />
    </SafeArea>
  );
}
