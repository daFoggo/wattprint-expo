import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { actionIcons } from '@/components/action-icons';
import { LanguageSwitch } from '@/components/language-switch';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { DemoHomePicker } from '@/features/household/components/demo-home-picker';
import { homeQuery } from '@/features/household/queries';
import { ProfileCard } from '@/features/profile/components/profile-card';
import { usePreferencesStore, type ThemePreference } from '@/stores/preferences-store';

import { SettingsRow } from './settings-controls';
import { SettingsLayout } from './settings-layout';

const THEMES: ThemePreference[] = ['system', 'light', 'dark'];
const sections = ['home', 'account', 'notifications', 'privacy'] as const;

export function Settings() {
  const { t } = useTranslation();
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const signOut = useSignOut();
  const home = useQuery(homeQuery()).data;
  const [showDemo, setShowDemo] = useState(false);

  return (
    <SettingsLayout title={t('settings.title')}>
      <ProfileCard />

      <Card>
        {home?.isDemo && (
          <SettingsRow
            label={t('settingsHub.demo', { name: home.name })}
            onPress={() => setShowDemo(true)}
          />
        )}
        {sections.map((section) => (
          <SettingsRow
            key={section}
            label={t(`settingsHub.${section}`)}
            onPress={() => router.push(`/settings/${section}`)}
          >
            {section === 'home' && home && !home.isDemo && (
              <Text size="sm" className="text-muted-foreground">
                {home.name}
              </Text>
            )}
          </SettingsRow>
        ))}
      </Card>

      <Card>
        <Heading size="md" accessibilityRole="header">
          {t('settings.theme')}
        </Heading>
        <View className="flex-row flex-wrap gap-2" role="radiogroup">
          {THEMES.map((item) => (
            <Button
              key={item}
              variant={theme === item ? 'default' : 'outline'}
              role="radio"
              accessibilityState={{ checked: theme === item }}
              onPress={() => setTheme(item)}
            >
              <ButtonText>{t(`settings.themes.${item}`)}</ButtonText>
            </Button>
          ))}
        </View>
        <Heading size="md" accessibilityRole="header">
          {t('settings.language')}
        </Heading>
        <LanguageSwitch />
      </Card>

      {__DEV__ && (
        <SettingsRow label={t('mock.devTitle')} onPress={() => router.push('/settings/dev')} />
      )}

      <Button variant="outline" isDisabled={signOut.isPending} onPress={() => signOut.mutate()}>
        <ButtonIcon as={actionIcons.signOut} />
        <ButtonText>{t('settings.signOut')}</ButtonText>
      </Button>
      {showDemo && <DemoHomePicker onClose={() => setShowDemo(false)} />}
    </SettingsLayout>
  );
}
