import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/states/empty-state';
import { Button, ButtonText } from '@/components/ui/button';
import { useChat } from '@/features/copilot/chat/use-chat';

import { QueryState } from '@/components/states/query-state';
import type { ReactNode } from 'react';
import { Greeting } from './greeting';
import { ThreadSkeleton } from './thread-skeleton';

export function WorkspaceBody({
  state,
  retryConsent,
  requestConsent,
  loadingThread,
  detail,
  children,
}: {
  state: 'pending' | 'unread' | 'required' | 'granted';
  retryConsent: () => void;
  requestConsent: () => void;
  loadingThread: boolean;
  detail: ReturnType<typeof useChat>['detail'];
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return state === 'pending' ? (
    <Greeting />
  ) : state === 'unread' ? (
    <EmptyState
      title={t('wappi.consent.unread.title')}
      description={t('wappi.consent.unread.body')}
    >
      <Button variant="outline" onPress={retryConsent}>
        <ButtonText>{t('wappi.consent.unread.retry')}</ButtonText>
      </Button>
    </EmptyState>
  ) : state === 'required' ? (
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
