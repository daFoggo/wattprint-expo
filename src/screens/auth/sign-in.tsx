import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { actionIcons } from '@/components/action-icons';
import { LanguageSwitch } from '@/components/language-switch';
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { env } from '@/env';
import { authErrorKey } from '@/features/auth/auth-error';
import { useSignIn } from '@/features/auth/hooks/use-sign-in';
import { errorMessage } from '@/lib/errors';

import { DemoSignIn } from './demo-sign-in';

const SafeArea = withUniwind(SafeAreaView);
const Mark = withUniwind(Image);

const LEGAL = ['terms', 'privacy'] as const;

export function SignInScreen() {
  const { t, i18n } = useTranslation();
  const signIn = useSignIn();

  const errorKey = authErrorKey(signIn.error);
  const apiError = signIn.error ? (errorKey ? t(errorKey) : errorMessage(signIn.error, t)) : null;
  const busyGoogle = signIn.isPending && signIn.variables === 'google';
  const busyEmail = signIn.isPending && !busyGoogle;
  // Same paths as the web app: Vietnamese is the landing site's default, without a prefix.
  const landing = `${env.EXPO_PUBLIC_LANDING_URL}${i18n.language === 'vi' ? '' : `/${i18n.language}`}`;

  const [showDemo, setShowDemo] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);
  const openLegal = (page: (typeof LEGAL)[number]) => {
    setOpenFailed(false);
    WebBrowser.openBrowserAsync(`${landing}/${page}`).catch(() => setOpenFailed(true));
  };

  const spinner = (
    <ButtonSpinner testID="sign-in-spinner" importantForAccessibility="no-hide-descendants" />
  );

  return (
    <SafeArea className="bg-background flex-1">
      <ScrollView className="flex-1" contentContainerClassName="grow gap-4 px-6 py-6">
        <View className="items-end">
          <LanguageSwitch />
        </View>
        <Heading size="3xl" bold accessibilityRole="header" className="pt-8">
          {t('auth.signIn.title')}
        </Heading>
        <Text className="text-muted-foreground text-sm">{t('auth.signIn.subtitle')}</Text>

        {apiError !== null && (
          <Text selectable accessibilityLiveRegion="polite" className="text-destructive text-sm">
            {apiError}
          </Text>
        )}

        {/* The session store flips on success and the route guard moves the user. */}
        <Button
          variant="outline"
          isDisabled={signIn.isPending}
          accessibilityLabel={t('auth.signIn.google')}
          accessibilityState={{ busy: busyGoogle, disabled: signIn.isPending }}
          onPress={() => signIn.mutate('google')}
        >
          {busyGoogle ? (
            spinner
          ) : (
            <Mark source={require('../../../assets/images/google.svg')} className="size-5" />
          )}
          <ButtonText>{t('auth.signIn.google')}</ButtonText>
        </Button>
        <Button
          isDisabled={signIn.isPending}
          accessibilityLabel={t('auth.signIn.email')}
          accessibilityState={{ busy: busyEmail, disabled: signIn.isPending }}
          onPress={() => signIn.mutate(undefined)}
        >
          {busyEmail ? spinner : <ButtonIcon as={actionIcons.mail} />}
          <ButtonText>{t('auth.signIn.email')}</ButtonText>
        </Button>
        <Button variant="link" isDisabled={signIn.isPending} onPress={() => setShowDemo(true)}>
          <ButtonText>{t('noHome.viewDemo')}</ButtonText>
        </Button>
        {showDemo && <DemoSignIn onClose={() => setShowDemo(false)} />}

        <View className="mt-auto items-center pt-8">
          <Text className="text-muted-foreground text-center text-sm">
            {t('auth.signIn.agree')}
          </Text>
          <View className="flex-row flex-wrap justify-center">
            {LEGAL.map((page) => (
              <Button key={page} variant="link" role="link" onPress={() => openLegal(page)}>
                <ButtonText>{t(`auth.signIn.${page}`)}</ButtonText>
              </Button>
            ))}
          </View>
          {openFailed && (
            <Text selectable accessibilityLiveRegion="polite" className="text-destructive text-sm">
              {t('auth.errors.openPage')}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeArea>
  );
}
