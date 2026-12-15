import { onlineManager } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { TrashIcon } from '@/components/ui/icon';
import { useConversationActions } from '@/features/copilot/chat/use-conversation-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { showSnackbar } from '@/stores/snackbar-store';

export function DeleteChatsRow({
  homeId,
  online,
}: {
  homeId: string | undefined;
  online: boolean;
}) {
  const { t } = useTranslation();
  const { remove: deleteChats } = useConversationActions(homeId ?? '');
  const [deleteChatsOpen, setDeleteChatsOpen] = useState(false);
  return (
    <>
      {homeId ? (
        <ListGroup>
          <ListRow
            icon={TrashIcon}
            tone="danger"
            size="tall"
            title={t('wappi.history.deleteAll')}
            subtitle={t('privacy.deleteChats.subtitle')}
            trailing="none"
            disabled={!online}
            onPress={() => setDeleteChatsOpen(true)}
          />
        </ListGroup>
      ) : null}
      <ConfirmDialog
        open={deleteChatsOpen}
        title={t('wappi.history.deleteAll')}
        body={`${t('wappi.history.deleteAllBody')} ${t('privacy.deleteChats.sent')}`}
        confirmLabel={t('wappi.history.confirmDelete')}
        cancelLabel={t('privacy.cancel')}
        tone="danger"
        busy={deleteChats.isPending}
        onConfirm={() => {
          if (!homeId) return;
          if (!onlineManager.isOnline()) {
            setDeleteChatsOpen(false);
            showSnackbar(t('errors.network'));
            return;
          }
          deleteChats.mutate(undefined, {
            onSuccess: () => {
              setDeleteChatsOpen(false);
              showSnackbar(t('privacy.deleteChats.done'));
            },
            onError: (error) => {
              setDeleteChatsOpen(false);
              showSnackbar(t(privacyErrorKey(error)));
            },
          });
        }}
        onCancel={() => setDeleteChatsOpen(false)}
      />
    </>
  );
}
