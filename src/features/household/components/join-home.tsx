import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useSetActiveHome } from '@/features/household/hooks/use-set-active-home';
import { home } from '@/features/household/mock-data';

export function JoinHome() {
  const { t } = useTranslation();
  const setHome = useSetActiveHome();
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState(false);

  function join() {
    // shortcut: one local invite for the mock house, replace with the join endpoint.
    if (code.toUpperCase() !== 'DEMO01') {
      setInvalid(true);
      return;
    }
    setHome({ ...home, role: 'member' });
  }

  return (
    <View className="w-full gap-3">
      <Input isInvalid={invalid}>
        <InputField
          aria-label={t('noHome.code')}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={6}
          onChangeText={(value) => {
            setCode(value);
            setInvalid(false);
          }}
          onSubmitEditing={join}
          placeholder={t('noHome.code')}
          returnKeyType="go"
          value={code}
        />
      </Input>
      {invalid && (
        <Text selectable size="sm" className="text-destructive" accessibilityLiveRegion="polite">
          {t('noHome.invalid')}
        </Text>
      )}
      <Button onPress={join}>
        <ButtonText>{t('noHome.join')}</ButtonText>
      </Button>
    </View>
  );
}
