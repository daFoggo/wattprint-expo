import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { billingKeys } from '@/features/billing/queries';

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
