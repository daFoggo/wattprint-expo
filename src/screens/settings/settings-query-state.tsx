import type { UseQueryResult } from '@tanstack/react-query';

import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';

export function SettingsQueryState({
  query,
}: {
  query: Pick<UseQueryResult, 'isError' | 'error' | 'refetch' | 'fetchStatus'>;
}) {
  if (query.isError) {
    return (
      <ErrorState className="flex-none" error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (query.fetchStatus === 'paused') return <OfflineState className="flex-none" />;
  return <LoadingState className="flex-none" />;
}
