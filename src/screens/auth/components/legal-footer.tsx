import * as WebBrowser from 'expo-web-browser';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { env } from '@/env';
import { useLocale } from '@/i18n/use-locale';

const LEGAL = ['terms', 'privacy'] as const;
export function LegalFooter({ onOpenFailed }: { onOpenFailed: (failed: boolean) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // Same paths as the web app: Vietnamese is the landing site's default, without a prefix.
  const landing = `${env.EXPO_PUBLIC_LANDING_URL}${locale === 'vi' ? '' : `/${locale}`}`;
  const openLegal = (page: (typeof LEGAL)[number]) => {
    onOpenFailed(false);
    WebBrowser.openBrowserAsync(`${landing}/${page}`).catch(() => onOpenFailed(true));
  };
  return (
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
  );
}
