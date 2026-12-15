import { router } from 'expo-router';

import { LineChart } from '@/components/charts/line-chart';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import type { Widget } from '@/features/copilot/schemas';

import { useWidgetFormat } from './use-widget-format';

export function StandbyWidget({
  widget,
  label,
  daily,
}: {
  widget: Extract<Widget, { kind: 'standby' }>;
  label: string;
  daily: boolean;
}) {
  const { t, number, energy, money } = useWidgetFormat();
  return (
    <>
      <Text size="lg" bold>
        ≈{energy(widget.kwh)}
      </Text>
      {widget.vnd !== null ? <Text>≈{money(widget.vnd)}</Text> : null}
      {!daily && widget.watts.length > 0 ? (
        <LineChart
          accessibilityLabel={label}
          series={widget.watts}
          formatY={(value) => `${number(value)} W`}
        />
      ) : null}
      <Button size="sm" variant="outline" onPress={() => router.push('/stats/standby')}>
        <ButtonText>{t('wappi.links.standby')}</ButtonText>
      </Button>
    </>
  );
}
