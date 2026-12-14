import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormField } from '@/components/shared/form-field';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import type { useAcceptInvite } from '@/features/household/hooks/use-accept-invite';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';

const MAX_INVITE_LENGTH = 32;

export function InviteForm({
  acceptInvite,
  pending = acceptInvite.isPending,
  onAttempt,
  onJoined,
}: {
  acceptInvite: ReturnType<typeof useAcceptInvite>;
  pending?: boolean;
  onAttempt?: () => void;
  onJoined: () => void;
}) {
  const { t } = useTranslation();
  const homeErrorText = useHomeErrorText();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const handleJoin = async () => {
    if (pending) return;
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
    onAttempt?.();
    try {
      await acceptInvite.mutateAsync(trimmed);
      onJoined();
    } catch (error) {
      setCodeError(homeErrorText(error));
    }
  };

  return (
    <>
      <FormField label={t('noHome.codeLabel')} error={codeError ?? undefined}>
        <Input isInvalid={codeError !== null} isDisabled={pending}>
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
        isDisabled={pending}
        accessibilityLabel={t('noHome.join')}
        accessibilityState={{ busy: acceptInvite.isPending, disabled: pending }}
        onPress={() => void handleJoin()}
      >
        {acceptInvite.isPending ? (
          <ButtonSpinner importantForAccessibility="no-hide-descendants" />
        ) : null}
        <ButtonText>{t('noHome.join')}</ButtonText>
      </Button>
    </>
  );
}
