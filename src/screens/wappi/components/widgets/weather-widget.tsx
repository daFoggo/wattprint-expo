import { Text } from '@/components/ui/text';

import type { Widget } from '@/features/copilot/schemas';

import { useWidgetFormat } from './use-widget-format';

export function WeatherWidget({ widget }: { widget: Extract<Widget, { kind: 'weather' }> }) {
  const { t, number } = useWidgetFormat();
  return (
    <>
      <Text size="lg" bold>
        {number(widget.temp)} °C
      </Text>
      <Text>{t('wappi.widget.feels', { value: number(widget.feels) })}</Text>
      <Text>{t('wappi.widget.humidity', { value: number(widget.humidity) })}</Text>
    </>
  );
}
