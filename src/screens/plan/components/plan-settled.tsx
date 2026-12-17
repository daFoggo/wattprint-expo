import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Badge, BadgeText } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { useSettledStore } from '@/stores/settled-actions-store';

/**
 * What Wappi just did to the plan, shown at once while the page reads it again: a plan the page
 * does not hold yet, or a stopped one it still lists as running. It gives way as soon as the page
 * agrees (`planId` is the running plan's id, or null).
 */
export function PlanSettled({ planId }: { planId: string | null }) {
  const { t } = useTranslation();
  const items = useSettledStore((state) => state.items);
  const dismiss = useSettledStore((state) => state.dismiss);
  // The page agrees with an entry: it has done its work and must not return when the plan changes again.
  useEffect(() => {
    for (const item of items)
      if (
        (item.kind === 'start_plan' && item.ref === planId) ||
        (item.kind === 'stop_plan' && item.ref !== planId)
      )
        dismiss(item.id);
  }, [items, planId, dismiss]);
  const entry = items
    .filter(
      (item) =>
        !item.undone &&
        ((item.kind === 'start_plan' && item.ref !== planId) ||
          (item.kind === 'stop_plan' && item.ref === planId)),
    )
    .at(-1);
  if (!entry) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      className="bg-muted flex-row items-center justify-between gap-3 rounded-2xl p-3"
    >
      <View className="shrink gap-1">
        <Text bold>{entry.title}</Text>
        {entry.detail ? (
          <Text size="sm" className="text-muted-foreground">
            {entry.detail}
          </Text>
        ) : null}
      </View>
      <Badge variant="outline">
        <BadgeText>
          {t(entry.kind === 'start_plan' ? 'plan.settled.starting' : 'plan.settled.stopping')}
        </BadgeText>
      </Badge>
    </View>
  );
}
