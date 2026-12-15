import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { useConversationActions } from '@/features/copilot/chat/use-conversation-actions';
import { conversationsQuery } from '@/features/copilot/queries';
import type { AssistantMessage, Conversation, Rating } from '@/features/copilot/schemas';
import { copilotThreads } from '@/stores/copilot-thread-store';

import { ConsentSheet } from '@/features/privacy/components/consent-sheet';
import { type AnswerSheet } from './answer-card';
import { AnswerDetails } from './answer-details';
import { ConversationSheet } from './conversation-sheet';
import { FeedbackSheet } from './feedback-sheet';

export type WorkspaceSheet =
  | { kind: 'history' }
  | { kind: 'consent'; accept: () => void }
  | { kind: AnswerSheet; answer: AssistantMessage };

export function WorkspaceSheets({
  homeId,
  id,
  sheet,
  actions,
  inviteConsent,
  online,
  close,
  show,
  openThread,
  dismissConsent,
  rate,
}: {
  homeId: string;
  id: string | null;
  sheet: WorkspaceSheet | undefined;
  actions: ReturnType<typeof useConversationActions>;
  inviteConsent: boolean;
  online: boolean;
  close: () => void;
  show: (sheet: WorkspaceSheet) => void;
  openThread: (id: string | null) => void;
  dismissConsent: () => void;
  rate: (id: string, rating: Rating, share?: boolean) => void;
}) {
  const { t } = useTranslation();
  const [deleteAll, setDeleteAll] = useState(false);
  const history = useQuery({
    ...conversationsQuery(homeId),
    enabled: sheet?.kind === 'history' || deleteAll,
  });
  return (
    <>
      {sheet?.kind === 'history' ? (
        <ConversationSheet
          conversations={history.data}
          loading={history.isLoading}
          paused={history.fetchStatus === 'paused'}
          error={history.error}
          reload={() => void history.refetch()}
          close={close}
          open={openThread}
          busy={actions.edit.isPending || actions.remove.isPending || !online}
          failed={actions.edit.isError || actions.remove.isError}
          deleting={actions.deleting}
          undo={actions.undo}
          edit={{
            rename: (target, title, onSuccess) =>
              actions.edit.mutate({ id: target, patch: { title } }, { onSuccess }),
            pin: (target, pinned) => actions.edit.mutate({ id: target, patch: { pinned } }),
            remove: (target: Conversation | 'all') => {
              if (target === 'all') {
                close();
                setDeleteAll(true);
                return;
              }
              // Wait for Undo, like the web; the open chat makes way for a new one at once.
              actions.deleteLater(target.id);
              if (target.id === id) copilotThreads.setActive(homeId, null);
            },
          }}
        />
      ) : null}
      <ConfirmDialog
        open={deleteAll}
        title={t('wappi.history.deleteAll')}
        body={t('wappi.history.deleteAllBody')}
        confirmLabel={t('wappi.history.confirmDelete')}
        cancelLabel={t('wappi.cancel')}
        tone="danger"
        busy={actions.remove.isPending}
        onCancel={() => {
          setDeleteAll(false);
          show({ kind: 'history' });
        }}
        onConfirm={() => {
          actions.remove.mutate(undefined, {
            onSuccess: () => {
              openThread(null);
              setDeleteAll(false);
              show({ kind: 'history' });
            },
            onError: () => {
              setDeleteAll(false);
              show({ kind: 'history' });
            },
          });
        }}
      />
      {sheet?.kind === 'consent' || inviteConsent ? (
        <ConsentSheet
          online={online}
          close={() => {
            dismissConsent();
          }}
          accept={sheet?.kind === 'consent' ? sheet.accept : () => {}}
        />
      ) : null}
      {sheet?.kind === 'feedback' ? (
        <FeedbackSheet
          close={close}
          pending={actions.rate.isPending || !online}
          failed={actions.rate.isError}
          submit={(share) => rate(sheet.answer.id, 'down', share)}
        />
      ) : null}
      {sheet && 'answer' in sheet && sheet.kind !== 'feedback' ? (
        <AnswerDetails kind={sheet.kind} answer={sheet.answer} close={close} />
      ) : null}
    </>
  );
}
