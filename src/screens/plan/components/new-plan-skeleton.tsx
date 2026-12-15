import { MAX_ACTIONS } from '@/features/plan/builder';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup, ListRow } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';

/** The hint, then `PlanActionPick` cards. */
export function NewPlanSkeleton() {
  const { t } = useTranslation();
  return (
    <>
      <Text className="text-muted-foreground">{t('plan.pick', { count: MAX_ACTIONS })}</Text>
      <Skeleton className="gap-3">
        {[0, 1, 2].map((card) => (
          <View key={card} className="bg-card flex-row items-center gap-3 rounded-3xl p-4">
            <View className="flex-1 gap-2">
              <Bone className="h-6 w-32" />
              <Bone className="h-5 w-48" />
              <View className="flex-row gap-2">
                <Bone className="h-6 w-24" />
                <Bone className="h-6 w-16" />
              </View>
            </View>
            <Bone className="size-6" />
          </View>
        ))}
      </Skeleton>
    </>
  );
}

/** The footer card: the start date row and the begin button. */
export function NewPlanFooterSkeleton() {
  const { t } = useTranslation();
  return (
    <Card>
      <ListGroup>
        <ListRow
          title={t('plan.startDate')}
          trailing="chevron"
          value={
            <Skeleton>
              <Bone className="h-6 w-20" />
            </Skeleton>
          }
        />
      </ListGroup>
      <Button isDisabled>
        <ButtonText>{t('plan.begin', { count: 0, max: MAX_ACTIONS })}</ButtonText>
      </Button>
    </Card>
  );
}
