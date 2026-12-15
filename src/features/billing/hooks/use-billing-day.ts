import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { billingKeys } from '@/features/billing/queries';

export function useBillingCycleRefresh(today: string, periodEnd?: string) {
  const client = useQueryClient();
  const invalidatedRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (periodEnd && today > periodEnd && invalidatedRef.current !== periodEnd) {
      invalidatedRef.current = periodEnd;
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
