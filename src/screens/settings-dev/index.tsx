import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { DetailHeader } from '@/components/detail-header';
import { Button, ButtonText } from '@/components/ui/button';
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
import { MOCK_SCENARIOS, useMockScenarioStore } from '@/stores/mock-scenario-store';

import { SampleForm } from './sample-form';

export function SettingsDev() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const scenario = useMockScenarioStore((s) => s.scenario);
  const setScenario = useMockScenarioStore((s) => s.setScenario);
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
    <ScrollView
      className="bg-background flex-1"
      contentContainerClassName="gap-4 p-4"
      keyboardShouldPersistTaps="handled"
    >
      <DetailHeader
        title={t('mock.devTitle')}
        backLabel={t('mock.back')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings'))}
      />
      <Heading size="md" accessibilityRole="header">
        {t('mock.scenarioTitle')}
      </Heading>
      <View className="gap-2" role="radiogroup">
        {MOCK_SCENARIOS.map((item) => (
          <Button
            key={item}
            variant={scenario === item ? 'default' : 'outline'}
            role="radio"
            accessibilityLabel={t(`mock.scenarios.${item}`)}
            accessibilityState={{ checked: scenario === item }}
            onPress={() => {
              if (scenario === item) return;
              setScenario(item);
              void queryClient.resetQueries();
            }}
          >
            <ButtonText>
              {scenario === item ? '\u2713 ' : ''}
              {t(`mock.scenarios.${item}`)}
            </ButtonText>
          </Button>
        ))}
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

      <SampleForm onSubmit={() => {}} />
    </ScrollView>
  );
}
