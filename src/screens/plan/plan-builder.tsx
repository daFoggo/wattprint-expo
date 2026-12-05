import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Headline, HeadlineEm } from '@/components/headline';
import { ErrorState } from '@/components/states/error-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetItem,
  ActionsheetItemText,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CalendarDaysIcon, CheckIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useStartPlan } from '@/features/plan/hooks/use-plan-mutations';
import type { PlanSuggestion } from '@/features/plan/schemas';
import { formatMoneyShort } from '@/lib/format';

import { planDateFormatter, startDates } from './plan-dates';

export function PlanBuilder({
  suggestions,
  pick,
}: {
  suggestions: PlanSuggestion[];
  pick?: string;
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const [selected, setSelected] = useState(() =>
    suggestions.filter(({ id }) => id === pick).map(({ id }) => id),
  );
  const [startDate, setStartDate] = useState(startDates[0]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { mutate, isPending, error } = useStartPlan();
  const format = planDateFormatter(language);
  const money = (value: number) => formatMoneyShort(value, language);
  const picked = suggestions.filter(({ id }) => selected.includes(id));
  const total = picked.reduce(
    (sum, suggestion) => ({
      low: sum.low + suggestion.savingLow,
      high: sum.high + suggestion.savingHigh,
    }),
    { low: 0, high: 0 },
  );
  const date = format.format(new Date(startDate));

  return (
    <>
      <Headline>
        {t('plan.estimate')}{' '}
        <HeadlineEm>
          {picked.length
            ? t('plan.range', { low: money(total.low), high: money(total.high) })
            : money(0)}
        </HeadlineEm>
      </Headline>
      <Card className="gap-2">
        {suggestions.map((suggestion) => {
          const { id, label, savingHigh } = suggestion;
          const checked = selected.includes(id);
          const disabled = !checked && picked.length >= 3;
          return (
            <Pressable
              key={id}
              className="min-h-14 flex-row items-center gap-3"
              accessibilityRole="checkbox"
              accessibilityLabel={label}
              accessibilityHint={t('plan.upTo', { amount: money(savingHigh) })}
              accessibilityState={{ checked, disabled }}
              disabled={disabled}
              onPress={() =>
                setSelected((ids) => {
                  if (ids.includes(id)) return ids.filter((selectedId) => selectedId !== id);
                  return ids.length < 3 ? [...ids, id] : ids;
                })
              }
            >
              <View
                className={`h-6 w-6 items-center justify-center rounded-md border ${checked ? 'bg-primary-strong border-primary-strong' : 'border-input'}`}
              >
                {checked ? (
                  <Icon as={CheckIcon} size="sm" className="text-primary-foreground" />
                ) : null}
              </View>
              <Text className="flex-1">{label}</Text>
              <Text size="sm" className="text-primary-strong">
                {money(savingHigh)}
              </Text>
            </Pressable>
          );
        })}
      </Card>
      <Button
        variant="outline"
        accessibilityLabel={t('plan.startDateWithValue', { date })}
        onPress={() => setSheetOpen(true)}
      >
        <ButtonIcon as={CalendarDaysIcon} />
        <ButtonText>{t('plan.startDateWithValue', { date })}</ButtonText>
      </Button>
      <Button
        isDisabled={picked.length === 0 || isPending}
        onPress={() => mutate({ startDate, suggestionIds: selected })}
      >
        <ButtonText>{t('plan.start')}</ButtonText>
      </Button>
      {error ? <ErrorState error={error} /> : null}
      <Actionsheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <Text size="lg" bold accessibilityRole="header">
            {t('plan.startDate')}
          </Text>
          <ActionsheetScrollView>
            {startDates.map((day) => (
              <ActionsheetItem
                key={day}
                accessibilityState={{ selected: day === startDate }}
                onPress={() => {
                  setStartDate(day);
                  setSheetOpen(false);
                }}
              >
                <ActionsheetItemText>{format.format(new Date(day))}</ActionsheetItemText>
                {day === startDate ? <Icon as={CheckIcon} className="text-primary-strong" /> : null}
              </ActionsheetItem>
            ))}
          </ActionsheetScrollView>
        </ActionsheetContent>
      </Actionsheet>
    </>
  );
}
