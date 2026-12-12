import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { billForecastQuery, pastBillsQuery } from '@/features/billing/queries';
import {
  cohortQuery,
  dailyStatsQuery,
  powerRangesQuery,
  roomDevicesQuery,
} from '@/features/stats/queries';

/** Once Now has its figures, loads what the Money and Statistics tabs wait for, so they open with data. */
export function usePrefetchTabs(homeId: string, daily: boolean, ready: boolean) {
  const client = useQueryClient();
  useEffect(() => {
    if (!ready || !homeId) return;
    // A failed prefetch is silent: the tab asks again and shows its own error.
    const skip = () => {};
    void client.query(billForecastQuery()).catch(skip);
    void client.query(pastBillsQuery()).catch(skip);
    void client.query(dailyStatsQuery(daily)).catch(skip);
    void client.query(roomDevicesQuery()).catch(skip);
    void client.query(cohortQuery()).catch(skip);
    if (!daily) void client.query(powerRangesQuery(homeId)).catch(skip);
  }, [client, homeId, daily, ready]);
}
