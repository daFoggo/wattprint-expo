import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { Banner } from '@/components/banner';
import { FormField } from '@/components/form-field';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { useAcceptInvite } from '@/features/household/hooks/use-accept-invite';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useViewDemoHome } from '@/features/household/hooks/use-view-demo-home';
import { profileKeys } from '@/features/profile/queries';
import { DemoHomesSheet } from '@/screens/auth/demo-homes-sheet';

const SafeArea = withUniwind(SafeAreaView);
const MAX_INVITE_LENGTH = 32;

export function NoHome() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const acceptInvite = useAcceptInvite();
  const viewDemoHome = useViewDemoHome();
  const signOut = useSignOut();
  const homeErrorText = useHomeErrorText();

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);

  const isPending = acceptInvite.isPending || viewDemoHome.isPending || signOut.isPending;

  const finishJoin = () => {
    void queryClient.invalidateQueries({ queryKey: profileKeys.me });
    router.replace('/');
  };

  const handleJoin = async () => {
    const trimmed = code.trim();
    if (trimmed.length === 0) {
      setCodeError(t('noHome.codeRequired'));
      return;
    }
    if (trimmed.length > MAX_INVITE_LENGTH) {
      setCodeError(t('noHome.codeTooLong'));
      return;
    }
    setCodeError(null);
    setDemoError(null);
    try {
      await acceptInvite.mutateAsync(trimmed);
      finishJoin();
    } catch (error) {
      setCodeError(homeErrorText(error));
    }
  };

  const handleSelectDemo = async (homeKey: string) => {
    setDemoOpen(false);
    setDemoError(null);
    setCodeError(null);
    try {
      await viewDemoHome.mutateAsync(homeKey);
      finishJoin();
    } catch (error) {
      setDemoError(homeErrorText(error));
    }
  };

  return (
    <SafeArea className="bg-background flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow justify-center gap-4 px-6 py-6"
        keyboardShouldPersistTaps="handled"
      >
        <View className="my-auto gap-4">
          <View className="items-center">
            <WappiAvatar state="playful" size={96} />
          </View>

          <View className="gap-2">
            <Heading size="2xl" accessibilityRole="header" className="text-center">
              {t('noHome.title')}
            </Heading>
            <Text size="sm" className="text-muted-foreground text-center">
              {t('noHome.description')}
            </Text>
          </View>

          {demoError !== null ? <Banner tone="error">{demoError}</Banner> : null}

          <FormField label={t('noHome.codeLabel')} error={codeError ?? undefined}>
            <Input isInvalid={codeError !== null} isDisabled={isPending}>
              <InputField
                value={code}
                onChangeText={(value) => {
                  setCode(value);
                  if (codeError !== null) setCodeError(null);
                }}
                placeholder={t('noHome.codePlaceholder')}
                aria-label={t('noHome.codeLabel')}
                accessibilityLabel={t('noHome.codeLabel')}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={() => void handleJoin()}
              />
            </Input>
          </FormField>

          <Button
            size="lg"
            isDisabled={isPending}
            accessibilityLabel={t('noHome.join')}
            accessibilityState={{ busy: acceptInvite.isPending, disabled: isPending }}
            onPress={() => void handleJoin()}
          >
            {acceptInvite.isPending ? (
              <ButtonSpinner importantForAccessibility="no-hide-descendants" />
            ) : null}
            <ButtonText>{t('noHome.join')}</ButtonText>
          </Button>

          <Button
            variant="secondary"
            size="lg"
            isDisabled={isPending}
            accessibilityLabel={t('noHome.viewDemo')}
            accessibilityState={{ busy: viewDemoHome.isPending, disabled: isPending }}
            onPress={() => setDemoOpen(true)}
          >
            {viewDemoHome.isPending ? (
              <ButtonSpinner importantForAccessibility="no-hide-descendants" />
            ) : null}
            <ButtonText>{t('noHome.viewDemo')}</ButtonText>
          </Button>

          <Button
            variant="link"
            isDisabled={isPending}
            accessibilityLabel={t('noHome.signOut')}
            accessibilityState={{ busy: signOut.isPending, disabled: isPending }}
            onPress={() => signOut.mutate()}
          >
            <ButtonText>{t('noHome.signOut')}</ButtonText>
          </Button>
        </View>
      </ScrollView>

      <DemoHomesSheet
        isOpen={demoOpen}
        onClose={() => setDemoOpen(false)}
        onSelect={(key) => void handleSelectDemo(key)}
        isPending={isPending}
      />
    </SafeArea>
  );
}
