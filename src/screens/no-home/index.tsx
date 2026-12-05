import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

import { Headline } from '@/components/headline';
import { Button, ButtonText } from '@/components/ui/button';
import { DemoHomePicker } from '@/features/household/components/demo-home-picker';
import { JoinHome } from '@/features/household/components/join-home';

const StyledSymbol = withUniwind(SymbolView);

export function NoHome() {
  const { t } = useTranslation();
  const [showDemo, setShowDemo] = useState(false);

  return (
    <View className="flex-1 items-center justify-center gap-5 px-5 py-8">
      <View
        className="bg-primary/15 h-40 w-full items-center justify-center rounded-3xl"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <StyledSymbol
          name={{ android: 'home', ios: 'house' }}
          size={96}
          tintColorClassName="accent-primary-strong"
        />
      </View>
      <Headline>{t('noHome.title')}</Headline>
      <JoinHome />
      <Button variant="outline" className="w-full" onPress={() => setShowDemo(true)}>
        <ButtonText>{t('noHome.viewDemo')}</ButtonText>
      </Button>
      {showDemo && <DemoHomePicker onClose={() => setShowDemo(false)} />}
    </View>
  );
}
