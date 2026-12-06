import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { acceptInvite } from '@/features/household/api';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { householdKeys } from '@/features/household/queries';

export function JoinHome() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const errorText = useHomeErrorText();
  const [code, setCode] = useState('');
  const join = useMutation({
    mutationFn: (value: string) => acceptInvite(value),
    onSuccess: (home) => {
      client.setQueryData(householdKeys.home, home);
      void client.invalidateQueries({ queryKey: ['household'] });
    },
  });

  function submit() {
    const trimmed = code.trim();
    if (trimmed && !join.isPending) join.mutate(trimmed);
  }

  return (
    <View className="w-full gap-3">
      <Input isInvalid={join.isError}>
        <InputField
          aria-label={t('noHome.code')}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={32}
          onChangeText={(value) => {
            setCode(value);
            if (join.isError) join.reset();
          }}
          onSubmitEditing={submit}
          placeholder={t('noHome.code')}
          returnKeyType="go"
          value={code}
        />
      </Input>
      {join.isError && (
        <Text selectable size="sm" className="text-destructive" accessibilityLiveRegion="polite">
          {errorText(join.error)}
        </Text>
      )}
      <Button onPress={submit} isDisabled={join.isPending}>
        <ButtonText>{t('noHome.join')}</ButtonText>
      </Button>
    </View>
  );
}
