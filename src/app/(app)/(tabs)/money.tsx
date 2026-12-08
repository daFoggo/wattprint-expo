import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/states/empty-state';

export default function MoneyRoute() {
  const { t } = useTranslation();
  return <EmptyState title={t('comingSoon.title')} />;
}
