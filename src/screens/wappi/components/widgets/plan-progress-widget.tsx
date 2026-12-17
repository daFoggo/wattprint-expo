import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { targetHref } from '@/features/copilot/actions/targets';
import type { Widget } from '@/features/copilot/schemas';

import { useWidgetFormat } from './use-widget-format';

/** The words `verdict` can carry; another word shows no badge. */
const VERDICTS = { saving: 'success', more: 'warning', early: 'outline' } as const;
const isVerdict = (word: string): word is keyof typeof VERDICTS => Object.hasOwn(VERDICTS, word);

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-24 gap-1">
      <Text size="sm" className="text-muted-foreground">
        {label}
      </Text>
      <Text bold>{value}</Text>
    </View>
  );
}

export function PlanProgressWidget({
  widget,
}: {
  widget: Extract<Widget, { kind: 'plan_progress' }>;
}) {
  const { t, energy, money } = useWidgetFormat();
  const href = targetHref({ key: 'plan.record', params: { id: widget.id } });
  return (
    <>
      <Text>
        {t('wappi.widget.planProgress.days', {
          measured: widget.days_measured,
          left: widget.days_left,
        })}
      </Text>
      {isVerdict(widget.verdict) ? (
        <View className="flex-row">
          <Badge variant={VERDICTS[widget.verdict]}>
            <BadgeText>{t(`wappi.widget.planProgress.verdict.${widget.verdict}`)}</BadgeText>
          </Badge>
        </View>
      ) : null}
      <View className="flex-row flex-wrap gap-4">
        <Figure label={t('wappi.widget.planProgress.saved')} value={energy(widget.saved_kwh)} />
        {widget.saved_vnd === null ? null : (
          <Figure label={t('wappi.widget.planProgress.money')} value={money(widget.saved_vnd)} />
        )}
        <Figure label={t('wappi.widget.planProgress.goal')} value={energy(widget.target_kwh)} />
      </View>
      {href ? (
        <Button size="sm" variant="outline" onPress={() => router.push(href)}>
          <ButtonText>{t('wappi.widget.planProgress.open')}</ButtonText>
        </Button>
      ) : null}
    </>
  );
}
