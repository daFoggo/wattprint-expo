import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { formatNumber } from '@/lib/format';

export const actionsEnter = FadeIn.duration(320).delay(60).reduceMotion(ReduceMotion.System);

const widgetEnterCache = new Map<number, ReturnType<typeof FadeIn.duration>>();
const followUpEnterCache = new Map<number, ReturnType<typeof FadeIn.duration>>();

export function widgetEnter(index: number) {
  let anim = widgetEnterCache.get(index);
  if (!anim) {
    anim = FadeIn.duration(340)
      .delay(index * 60)
      .reduceMotion(ReduceMotion.System);
    widgetEnterCache.set(index, anim);
  }
  return anim;
}

export function followUpEnter(index: number) {
  let anim = followUpEnterCache.get(index);
  if (!anim) {
    anim = FadeIn.duration(320)
      .delay(120 + index * 60)
      .reduceMotion(ReduceMotion.System);
    followUpEnterCache.set(index, anim);
  }
  return anim;
}

export function ElapsedTimer({ startedAt, locale }: { startedAt?: number; locale: string }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = Math.max(0, now - (startedAt ?? now));
  return (
    <Text className="text-muted-foreground text-xs tabular-nums">
      {t('wappi.steps.seconds', {
        seconds: formatNumber(Math.floor(elapsed / 1000), locale, { maximumFractionDigits: 1 }),
      })}
    </Text>
  );
}
