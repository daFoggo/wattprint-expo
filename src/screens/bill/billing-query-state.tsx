import type { UseQueryResult } from '@tanstack/react-query';

import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';

export function BillingQueryState({ queries }: { queries: readonly UseQueryResult[] }) {
  const missing = queries.filter(({ data }) => data === undefined);
  if (missing.some(({ fetchStatus }) => fetchStatus === 'paused')) return <OfflineState />;

  const failed = missing.filter(({ isError }) => isError);
  if (!failed.length) return <LoadingState />;
  return (
    <ErrorState
      error={failed[0].error}
      onRetry={() => void Promise.all(failed.map(({ refetch }) => refetch()))}
    />
  );
}
