import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import type { Widget } from '@/features/copilot/schemas';
import { formatWatchUntil } from '@/features/copilot/widgets/chart';

import { useWidgetFormat } from './use-widget-format';

export function WatchWidget({
  widget,
  daily,
  ended,
}: {
  widget: Extract<Widget, { kind: 'watch' }>;
  daily: boolean;
  ended: boolean;
}) {
  const { t, locale, number, energy, money } = useWidgetFormat();
  const live = !ended;
  const unit = widget.unit.toLowerCase();
  const figure = (value: number) =>
    unit === 'vnd'
      ? money(value)
      : unit === 'kwh'
        ? energy(value)
        : `${number(value)} ${unit === 'w' ? 'W' : widget.unit}`;
  // Daily-detail homes have no live power reading to compare a W threshold against.
  const showValue = !daily || unit !== 'w';
  const until = formatWatchUntil(widget.ends_at, locale);
  return (
    <>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text bold>{widget.label}</Text>
        <Badge variant={live ? 'success' : 'warning'}>
          <BadgeText>{t(live ? 'wappi.widget.active' : 'wappi.widget.ended')}</BadgeText>
        </Badge>
      </View>
      {showValue ? (
        <Text>{t(`wappi.widget.${widget.op}`, { value: figure(widget.threshold) })}</Text>
      ) : null}
      {showValue && widget.value !== null ? (
        <Text>{t('wappi.widget.watchValue', { value: figure(widget.value) })}</Text>
      ) : null}
      {live ? <Text size="sm">{t('wappi.widget.until', { date: until })}</Text> : null}
      {live ? (
        <Button
          size="sm"
          variant="outline"
          onPress={() => router.push({ pathname: '/alerts', params: { watch: widget.id } })}
        >
          <ButtonText>{t('wappi.links.alerts')}</ButtonText>
        </Button>
      ) : null}
    </>
  );
}
