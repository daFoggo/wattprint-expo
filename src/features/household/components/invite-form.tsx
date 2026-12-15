import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormField } from '@/components/shared/form-field';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { inviteCodeSchema } from '@/features/household/schemas';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';

export function InviteForm({
  onAccept,
  joining,
  disabled = joining,
  onAttempt,
  onJoined,
}: {
  onAccept: (code: string) => Promise<unknown>;
  joining: boolean;
  disabled?: boolean;
  onAttempt?: () => void;
  onJoined: () => void;
}) {
  const { t } = useTranslation();
  const homeErrorText = useHomeErrorText();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const handleJoin = async () => {
    if (disabled) return;
    const parsed = inviteCodeSchema.safeParse(code);
    if (!parsed.success) {
      setCodeError(t(code.trim() ? 'noHome.codeTooLong' : 'noHome.codeRequired'));
      return;
    }
    setCodeError(null);
    onAttempt?.();
    try {
      await onAccept(parsed.data);
      onJoined();
    } catch (error) {
      setCodeError(homeErrorText(error));
    }
  };

  return (
    <>
      <FormField label={t('noHome.codeLabel')} error={codeError ?? undefined}>
        <Input isInvalid={codeError !== null} isDisabled={disabled}>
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
        isDisabled={disabled}
        accessibilityLabel={t('noHome.join')}
        accessibilityState={{ busy: joining, disabled }}
        onPress={() => void handleJoin()}
      >
        {joining ? <ButtonSpinner importantForAccessibility="no-hide-descendants" /> : null}
        <ButtonText>{t('noHome.join')}</ButtonText>
      </Button>
    </>
  );
}
