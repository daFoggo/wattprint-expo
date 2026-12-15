import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { conversationsQuery } from '@/features/copilot/queries';
import type { AssistantMessage, Conversation } from '@/features/copilot/schemas';
import { ConsentSheet } from '@/features/privacy/components/consent-sheet';
import { useCopilotThreadStore } from '@/stores/copilot-thread-store';

import type { AnswerSheet } from './answer-card';
import { AnswerDetails } from './answer-details';
import { ConversationSheet } from './conversation-sheet';
import { FeedbackSheet } from './feedback-sheet';
import { useWappiActions, useWappiState } from './wappi-provider';

export type WorkspaceSheet =
  | { kind: 'history' }
  | { kind: 'consent'; accept: () => void }
  | { kind: AnswerSheet; answer: AssistantMessage };

export function WorkspaceSheets() {
  const { t } = useTranslation();
  const { id, sheet, conversationActions, inviteConsent, online } = useWappiState();
  const { meta, closeSheet, showSheet, openThread, dismissConsent, rate } = useWappiActions();
  const homeId = meta.home.id;
  const [deleteAll, setDeleteAll] = useState(false);
  const history = useQuery({
    ...conversationsQuery(homeId),
    enabled: sheet?.kind === 'history' || deleteAll,
  });

  const { edit: editMutation, deleteLater } = conversationActions;
  const edit = useMemo(
    () => ({
      rename: (target: string, title: string, onSuccess: () => void) =>
        editMutation.mutate({ id: target, patch: { title } }, { onSuccess }),
      pin: (target: string, pinned: boolean) =>
        editMutation.mutate({ id: target, patch: { pinned } }),
      remove: (target: Conversation | 'all') => {
        if (target === 'all') {
          closeSheet();
          setDeleteAll(true);
          return;
        }
        // Wait for Undo, like the web; the open chat makes way for a new one at once.
        deleteLater(target.id);
        if (target.id === id) useCopilotThreadStore.getState().setActive(homeId, null);
      },
    }),
    [editMutation, deleteLater, closeSheet, id, homeId],
  );

  return (
    <>
      {sheet?.kind === 'history' ? (
        <ConversationSheet
          conversations={history.data}
          loading={history.isLoading}
          paused={history.fetchStatus === 'paused'}
          error={history.error}
          reload={() => void history.refetch()}
          close={closeSheet}
          open={openThread}
          busy={
            conversationActions.edit.isPending || conversationActions.remove.isPending || !online
          }
          failed={conversationActions.edit.isError || conversationActions.remove.isError}
          deleting={conversationActions.deleting}
          undo={conversationActions.undo}
          edit={edit}
        />
      ) : null}
      <ConfirmDialog
        open={deleteAll}
        title={t('wappi.history.deleteAll')}
        body={t('wappi.history.deleteAllBody')}
        confirmLabel={t('wappi.history.confirmDelete')}
        cancelLabel={t('wappi.cancel')}
        tone="danger"
        busy={conversationActions.remove.isPending}
        onCancel={() => {
          setDeleteAll(false);
          showSheet({ kind: 'history' });
        }}
        onConfirm={() => {
          conversationActions.remove.mutate(undefined, {
            onSuccess: () => {
              openThread(null);
              setDeleteAll(false);
              showSheet({ kind: 'history' });
            },
            onError: () => {
              setDeleteAll(false);
              showSheet({ kind: 'history' });
            },
          });
        }}
      />
      {sheet?.kind === 'consent' || inviteConsent ? (
        <ConsentSheet
          online={online}
          close={dismissConsent}
          accept={sheet?.kind === 'consent' ? sheet.accept : () => {}}
        />
      ) : null}
      {sheet?.kind === 'feedback' ? (
        <FeedbackSheet
          close={closeSheet}
          pending={conversationActions.rate.isPending || !online}
          failed={conversationActions.rate.isError}
          submit={(share) => rate(sheet.answer.id, 'down', share)}
        />
      ) : null}
      {sheet && 'answer' in sheet && sheet.kind !== 'feedback' ? (
        <AnswerDetails kind={sheet.kind} answer={sheet.answer} close={closeSheet} />
      ) : null}
    </>
  );
}
