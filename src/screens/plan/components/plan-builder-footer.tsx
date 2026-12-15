import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { MAX_ACTIONS } from '@/features/plan/builder';
import { errorMessage } from '@/lib/errors';

import { StartDateSheet } from './start-date-sheet';

export type PlanBuilderFooterProps = {
  error: unknown;
  failCode: string | undefined;
  selectedCount: number;
  delta: number;
  rangeLabel: string;
  approxMoney: string;
  beforeAfterText: string;
  avoidsTier: boolean;
  tier: number;
  signal: number | null;
  startOn: string;
  dates: string[];
  dateOpen: boolean;
  dateLabel: (date: string) => string;
  pending: boolean;
  onOpenDate: () => void;
  onCloseDate: () => void;
  onSelectDate: (date: string) => void;
  onSubmit: () => void;
};

export function PlanBuilderFooter({
  error,
  failCode,
  selectedCount,
  delta,
  rangeLabel,
  approxMoney,
  beforeAfterText,
  avoidsTier,
  tier,
  signal,
  startOn,
  dates,
  dateOpen,
  dateLabel,
  pending,
  onOpenDate,
  onCloseDate,
  onSelectDate,
  onSubmit,
}: PlanBuilderFooterProps) {
  const { t } = useTranslation();

  return (
    <Card>
      {error ? (
        <Banner tone="error">
          {failCode ? t(`plan.refused.${failCode}`) : errorMessage(error, t)}
        </Banner>
      ) : null}
      {selectedCount > 0 ? (
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text size="xl" bold>
            {rangeLabel}
          </Text>
          <Text>{approxMoney}</Text>
        </View>
      ) : null}
      {selectedCount > 0 ? (
        <Text size="sm" className="text-muted-foreground">
          {beforeAfterText}
        </Text>
      ) : null}
      {selectedCount > 0 && (avoidsTier || signal !== null) ? (
        <View className="flex-row flex-wrap gap-2">
          {avoidsTier ? (
            <Badge variant="success">
              <BadgeText>{t('plan.avoidsTierResult', { tier })}</BadgeText>
            </Badge>
          ) : null}
          {signal !== null ? (
            <Badge variant={signal < 1 ? 'warning' : 'success'}>
              <BadgeText>{t(signal < 1 ? 'plan.lowSignal' : 'plan.clearSignal')}</BadgeText>
            </Badge>
          ) : null}
        </View>
      ) : null}
      <ListGroup>
        <ActionRow title={t('plan.startDate')} value={dateLabel(startOn)} onPress={onOpenDate} />
      </ListGroup>
      <Button isDisabled={delta <= 0 || pending} onPress={onSubmit}>
        {pending ? <ButtonSpinner /> : null}
        <ButtonText>{t('plan.begin', { count: selectedCount, max: MAX_ACTIONS })}</ButtonText>
      </Button>
      <StartDateSheet
        open={dateOpen}
        onClose={onCloseDate}
        dates={dates}
        selected={startOn}
        dateLabel={dateLabel}
        onSelect={onSelectDate}
      />
    </Card>
  );
}
