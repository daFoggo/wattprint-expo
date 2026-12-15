import { LineChart } from '@/components/charts/line-chart';
import { Text } from '@/components/ui/text';
import { formatVnDayLabel } from '@/lib/format';

import type { Widget } from '@/features/copilot/schemas';

import { useWidgetFormat } from './use-widget-format';

const ends = (labels: string[]) =>
  labels.length > 1 ? [labels[0], labels[labels.length - 1]] : labels;

export function CompareWidget({
  widget,
  label,
}: {
  widget: Extract<Widget, { kind: 'compare' }>;
  label: string;
}) {
  const { t, locale, energy } = useWidgetFormat();
  return (
    <>
      <Text size="sm">{t(`wappi.widget.comparison.${widget.period}`)}</Text>
      <LineChart
        accessibilityLabel={label}
        series={widget.data.map((row) => row.current)}
        comparison={{ values: widget.data.map((row) => row.previous), style: 'dashed' }}
        xLabels={ends(widget.data.map((row) => row.key)).map((key) =>
          Number.isNaN(Date.parse(key)) ? key : formatVnDayLabel(key, locale),
        )}
        formatY={energy}
      />
    </>
  );
}
