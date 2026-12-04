import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { actionIcons } from '@/components/action-icons';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { CloseIcon, Icon } from '@/components/ui/icon';
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
} from '@/components/ui/modal';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { ProfileCard } from '@/features/profile/components/profile-card';
import { usePreferencesStore, type ThemePreference } from '@/stores/preferences-store';

const THEMES: ThemePreference[] = ['system', 'light', 'dark'];

export function Settings() {
  const { t } = useTranslation();
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const signOut = useSignOut();
  const [showModal, setShowModal] = useState(false);
  const [secureStatus, setSecureStatus] = useState<string | null>(null);

  async function checkSecureStore() {
    try {
      await SecureStore.setItemAsync('base-check', 'ok');
      setSecureStatus(
        t('settings.secureStoreOk', { value: await SecureStore.getItemAsync('base-check') }),
      );
    } catch (error) {
      setSecureStatus(t('settings.secureStoreError', { message: String(error) }));
    }
  }

  return (
    <ScrollView className="bg-background flex-1" contentContainerClassName="gap-4 p-4">
      <ProfileCard />

      <View className="gap-2">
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
      </View>

      <Button variant="outline" onPress={checkSecureStore}>
        <ButtonText>{t('settings.secureStore')}</ButtonText>
      </Button>
      {secureStatus !== null && (
        <Text selectable className="text-foreground">
          {secureStatus}
        </Text>
      )}

      <Button variant="outline" onPress={() => setShowModal(true)}>
        <ButtonText>{t('settings.openModal')}</ButtonText>
      </Button>
      <Modal isOpen={showModal} onClose={() => setShowModal(false)}>
        <ModalBackdrop />
        <ModalContent>
          <ModalHeader>
            <Text accessibilityRole="header" className="text-foreground text-lg font-semibold">
              {t('settings.modalTitle')}
            </Text>
            <ModalCloseButton
              accessibilityLabel={t('common.close')}
              className="min-h-12 min-w-12 items-center justify-center"
            >
              <Icon as={CloseIcon} size="md" />
            </ModalCloseButton>
          </ModalHeader>
          <ModalBody>
            <Text className="text-foreground">{t('settings.modalBody')}</Text>
          </ModalBody>
        </ModalContent>
      </Modal>

      <Button isDisabled={signOut.isPending} onPress={() => signOut.mutate()}>
        <ButtonIcon as={actionIcons.signOut} />
        <ButtonText>{t('settings.signOut')}</ButtonText>
      </Button>
    </ScrollView>
  );
}
