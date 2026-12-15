import { useMappingHelper } from '@shopify/flash-list';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import type { Widget } from '@/features/copilot/schemas';

import { Donut, type DonutItem } from './widget-charts';

import { useWidgetFormat } from './use-widget-format';

// Current and saved device slices carry a UUID and a display name, with no unassigned flag.
const isUnassigned = (label: string) => label === 'Khác' || label === 'Other';

export function DevicesWidget({
  widget,
  label,
}: {
  widget: Extract<Widget, { kind: 'devices' }>;
  label: string;
}) {
  const { t, energy } = useWidgetFormat();
  const { getMappingKey } = useMappingHelper();
  const [showRest, setShowRest] = useState(false);
  const ranked = widget.slices
    .filter((slice) => slice.value > 0 && !isUnassigned(slice.label))
    .sort((a, b) => b.value - a.value);
  const rest = ranked.slice(3);
  const items: DonutItem[] = ranked.slice(0, 3).map((slice) => ({
    key: slice.id,
    label: slice.label,
    value: energy(slice.value),
    amount: slice.value,
  }));
  if (rest.length > 0) {
    const amount = rest.reduce((sum, slice) => sum + slice.value, 0);
    items.push({
      key: 'other-devices',
      label: t('wappi.widget.otherDevices', { count: rest.length }),
      value: energy(amount),
      amount,
      tone: 'neutral',
    });
  }
  for (const slice of widget.slices.filter(
    (slice) => slice.value > 0 && isUnassigned(slice.label),
  )) {
    items.push({
      key: slice.id,
      label: slice.label,
      value: energy(slice.value),
      amount: slice.value,
      tone: 'warning',
    });
  }
  return (
    <>
      <Donut label={label} items={items} />
      {rest.length > 0 ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          accessibilityState={{ expanded: showRest }}
          onPress={() => setShowRest((open) => !open)}
        >
          <ButtonText>
            {showRest
              ? t('wappi.widget.hideOtherDevices')
              : t('wappi.widget.showOtherDevices', { count: rest.length })}
          </ButtonText>
        </Button>
      ) : null}
      {showRest
        ? rest.map((slice, index) => (
            <View key={getMappingKey(slice.id, index)} className="flex-row justify-between gap-2">
              <Text size="sm">{slice.label}</Text>
              <Text size="sm">{energy(slice.value)}</Text>
            </View>
          ))
        : null}
    </>
  );
}
