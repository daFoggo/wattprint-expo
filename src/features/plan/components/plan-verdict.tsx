import { useTranslation } from 'react-i18next';

import { Badge, BadgeText } from '@/components/ui/badge';
import { verdict } from '@/features/plan/math';

export function PlanVerdict({ result }: { result: ReturnType<typeof verdict> }) {
  const { t } = useTranslation();
  return (
    <Badge variant={result === 'saving' ? 'success' : result === 'more' ? 'warning' : 'secondary'}>
      <BadgeText>{t(`plan.verdict.${result}`)}</BadgeText>
    </Badge>
  );
}
