import { useMappingHelper } from '@shopify/flash-list';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import type { Widget } from '@/features/copilot/schemas';
import { widgetHref } from '@/screens/wappi/widget-href';

import { useWidgetFormat } from './use-widget-format';

export function LinksWidget({ widget }: { widget: Extract<Widget, { kind: 'links' }> }) {
  const { t } = useWidgetFormat();
  const { getMappingKey } = useMappingHelper();
  return (
    <View className="flex-row flex-wrap gap-2">
      {widget.links.map(({ key, href }, index) => {
        const path = widgetHref(href);
        if (!path) return null;
        return (
          <Button
            key={getMappingKey(href, index)}
            size="sm"
            variant="outline"
            onPress={() => router.push(path)}
          >
            <ButtonText>{t(`wappi.links.${key}`)}</ButtonText>
          </Button>
        );
      })}
    </View>
  );
}
