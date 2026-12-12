import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { vnDayKey } from '@/lib/format';

import { billingKeys } from '@/features/billing/queries';

export function useVietnamDay(asOf?: number) {
  const [today, setToday] = useState(() => vnDayKey(Date.now()));
  useEffect(() => {
    if (asOf !== undefined) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const now = Date.now();
      const date = vnDayKey(now);
      setToday(date);
      const midnight = Date.parse(date + 'T00:00:00+07:00');
      timer = setTimeout(tick, midnight + 86_400_000 - now);
    };
    tick();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [asOf]);
  return asOf === undefined ? today : vnDayKey(asOf);
}

export function useBillingCycleRefresh(today: string, periodEnd?: string) {
  const client = useQueryClient();
  useEffect(() => {
    if (periodEnd && today > periodEnd) {
      void Promise.all(
        [
          billingKeys.current,
          billingKeys.forecast,
          billingKeys.deviceForecasts,
          billingKeys.past,
        ].map((queryKey) =>
          client.invalidateQueries({ queryKey, exact: true }, { cancelRefetch: false }),
        ),
      );
    }
  }, [client, periodEnd, today]);
}
