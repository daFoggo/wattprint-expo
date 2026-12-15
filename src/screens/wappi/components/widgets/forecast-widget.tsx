import { BarChart } from '@/components/charts/bar-chart';
import { Text } from '@/components/ui/text';

import type { Widget } from '@/features/copilot/schemas';

import { useWidgetFormat } from './use-widget-format';

export function ForecastWidget({ widget }: { widget: Extract<Widget, { kind: 'forecast' }> }) {
  const { t, energy, money } = useWidgetFormat();
  return (
    <>
      <Text size="lg" bold>
        ≈{money(widget.vnd)}
      </Text>
      <Text>≈{energy(widget.kwh)}</Text>
      {widget.limit !== null ? (
        <>
          <BarChart
            accessibilityLabel={t('wappi.widget.tierLimit', { value: energy(widget.limit) })}
            bars={[
              { key: 'used', value: widget.used },
              { key: 'forecast', value: widget.kwh, projected: true },
            ]}
            target={widget.limit}
            variant="actual"
          />
          <Text size="sm">{t('wappi.widget.tierLimit', { value: energy(widget.limit) })}</Text>
        </>
      ) : null}
    </>
  );
}
