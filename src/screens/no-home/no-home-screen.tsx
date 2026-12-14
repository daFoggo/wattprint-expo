import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { Banner } from '@/components/shared/banner';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { useAcceptInvite } from '@/features/household/hooks/use-accept-invite';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useViewDemoHome } from '@/features/household/hooks/use-view-demo-home';
import { DemoHomesSheet } from '@/features/household/components/demo-homes-sheet';

import { InviteForm } from '@/features/household/components/invite-form';

const SafeArea = withUniwind(SafeAreaView);

export function NoHome() {
  const { t } = useTranslation();
  const router = useRouter();
  const acceptInvite = useAcceptInvite();
  const viewDemoHome = useViewDemoHome();
  const signOut = useSignOut();
  const homeErrorText = useHomeErrorText();

  const [inviteFormVersion, setInviteFormVersion] = useState(0);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);

  const isPending = acceptInvite.isPending || viewDemoHome.isPending || signOut.isPending;

  const finishJoin = () => {
    router.replace('/');
  };

  const handleSelectDemo = async (homeKey: string) => {
    setDemoOpen(false);
    setDemoError(null);
    setInviteFormVersion((version) => version + 1);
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
            <WappiAvatar state="playful" size={144} live />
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

          <InviteForm
            key={inviteFormVersion}
            acceptInvite={acceptInvite}
            pending={isPending}
            onAttempt={() => setDemoError(null)}
            onJoined={finishJoin}
          />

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
