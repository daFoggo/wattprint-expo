import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/states/empty-state';
import { QueryState } from '@/components/states/query-state';
import { Button, ButtonText } from '@/components/ui/button';

import { Greeting } from './greeting';
import { ThreadSkeleton } from './thread-skeleton';
import { useWappiActions, useWappiState } from './wappi-provider';

export function WorkspaceBody({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { consent, loadingThread, detail } = useWappiState();
  const { retryConsent, requestConsent } = useWappiActions();

  return consent === 'pending' ? (
    <Greeting />
  ) : consent === 'unread' ? (
    <EmptyState
      title={t('wappi.consent.unread.title')}
      description={t('wappi.consent.unread.body')}
    >
      <Button variant="outline" onPress={retryConsent}>
        <ButtonText>{t('wappi.consent.unread.retry')}</ButtonText>
      </Button>
    </EmptyState>
  ) : consent === 'required' ? (
    <EmptyState
      title={t('wappi.consent.required.title')}
      description={t('wappi.consent.required.description')}
    >
      <Button onPress={requestConsent}>
        <ButtonText>{t('wappi.consent.required.action')}</ButtonText>
      </Button>
    </EmptyState>
  ) : loadingThread ? (
    <QueryState query={detail} skeleton={<ThreadSkeleton />} />
  ) : (
    children
  );
}
