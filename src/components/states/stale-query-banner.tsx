import { useTranslation } from 'react-i18next';

import { Banner } from '@/components/shared/banner';
import type { QueryLike } from '@/components/states/query-state';

export function StaleQueryBanner({
  queries,
  message,
  className,
}: {
  queries: readonly QueryLike[];
  /** Custom localized copy (e.g. with timestamp); defaults to generic offline-cached copy. */
  message?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const paused = queries.some((query) => query.fetchStatus === 'paused');
  const hasCache = queries.some((query) => (query.dataUpdatedAt ?? 0) > 0);
  if (!paused || !hasCache) return null;
  return (
    <Banner tone="info" className={className}>
      {message ?? t('states.staleOffline')}
    </Banner>
  );
}
