import { router } from 'expo-router';
import { Trans, useTranslation } from 'react-i18next';

import { EyebrowCard } from '@/components/eyebrow-card';
import { HeadlineEm } from '@/components/headline';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { PlanSuggestion } from '@/features/plan/schemas';
import { formatMoneyShort } from '@/lib/format';

export function ActionCard({ suggestion }: { suggestion: PlanSuggestion }) {
  const { t, i18n } = useTranslation();
  return (
    <EyebrowCard eyebrow={t('now.suggested')}>
      <Text size="lg" bold>
        <Trans
          i18nKey="now.saving"
          values={{
            suggestion: suggestion.label,
            saving: formatMoneyShort(suggestion.savingHigh, i18n.resolvedLanguage ?? i18n.language),
          }}
          components={{ em: <HeadlineEm /> }}
        />
      </Text>
      <Button onPress={() => router.push({ pathname: '/money', params: { pick: suggestion.id } })}>
        <ButtonText>{t('now.makePlan')}</ButtonText>
      </Button>
    </EyebrowCard>
  );
}
