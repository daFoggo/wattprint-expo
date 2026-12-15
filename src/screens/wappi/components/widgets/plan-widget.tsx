import { useMappingHelper } from '@shopify/flash-list';
import { router } from 'expo-router';

import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import type { Widget } from '@/features/copilot/schemas';

import { useWidgetFormat } from './use-widget-format';

export function PlanWidget({ widget }: { widget: Extract<Widget, { kind: 'plan' }> }) {
  const { t, i18n, energy, money } = useWidgetFormat();
  const { getMappingKey } = useMappingHelper();
  return (
    <>
      <Text size="lg" bold>
        ≈{energy(widget.kwh)} · {money(widget.vnd)}
      </Text>
      {widget.actions.map(({ id, key, device, params, kwh }, index) => (
        <Text key={getMappingKey(id, index)}>
          {t('wappi.widget.planAction', { device, saving: energy(kwh) })}
          {i18n.exists(`wappi.advice.${key}`) ? ` · ${t(`wappi.advice.${key}`, params)}` : ''}
        </Text>
      ))}
      <Text size="sm" className="text-muted-foreground">
        {t('wappi.widget.planNote')}
      </Text>
      <Button
        size="sm"
        variant="outline"
        onPress={() =>
          router.push({
            pathname: '/plan/new',
            params: { add: widget.actions.map((action) => action.id) },
          })
        }
      >
        <ButtonText>{t('wappi.links.plan')}</ButtonText>
      </Button>
    </>
  );
}
