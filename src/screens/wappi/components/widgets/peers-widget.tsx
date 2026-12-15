import { router } from 'expo-router';

import { BarChart } from '@/components/charts/bar-chart';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import type { Widget } from '@/features/copilot/schemas';

import { useWidgetFormat } from './use-widget-format';

export function PeersWidget({
  widget,
  label,
}: {
  widget: Extract<Widget, { kind: 'peers' }>;
  label: string;
}) {
  const { t, number, energy } = useWidgetFormat();
  return (
    <>
      <Text size="sm">
        {t('wappi.widget.peerGroup', {
          homes: number(widget.homes),
          days: number(widget.days),
        })}
      </Text>
      <Text>{t('wappi.widget.you', { value: energy(widget.you) })}</Text>
      <Text>{t('wappi.widget.median', { value: energy(widget.median) })}</Text>
      <BarChart
        accessibilityLabel={label}
        variant="actual"
        bars={[
          { key: 'you', value: widget.you, label: t('wappi.widget.home') },
          { key: 'median', value: widget.median, label: t('wappi.widget.typical') },
        ]}
      />
      <Button size="sm" variant="outline" onPress={() => router.push('/stats/peers')}>
        <ButtonText>{t('wappi.links.peers')}</ButtonText>
      </Button>
    </>
  );
}
