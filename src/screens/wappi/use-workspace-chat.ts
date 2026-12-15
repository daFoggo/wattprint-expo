import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';

import { alertsKeys, watchesQuery } from '@/features/alerts/queries';
import { isWatched } from '@/features/alerts/schemas';
import { useChat } from '@/features/copilot/chat/use-chat';
import type { Home } from '@/features/household/schemas';
import { hasWappiConsent } from '@/features/privacy/consent';
import { consentsQuery } from '@/features/privacy/queries';
import type { Consent } from '@/features/privacy/schemas';
import {
  selectCopilotActiveId,
  selectCopilotDraft,
  useCopilotThreadStore,
} from '@/stores/copilot-thread-store';

const WATCH_TOOLS = new Set(['create_watch', 'cancel_watch']);

export function useWorkspaceChat(home: Home) {
  const client = useQueryClient();
  // Shared with the hands-free screen; drafts are kept per chat (the new chat under '').
  const id = useCopilotThreadStore(selectCopilotActiveId(home.id));
  const draft = useCopilotThreadStore(selectCopilotDraft(home.id, id));
  const setDraft = useCallback(
    (value: string) => {
      const store = useCopilotThreadStore.getState();
      store.setDraft(home.id, selectCopilotActiveId(home.id)(store), value);
    },
    [home.id],
  );
  const adoptedRef = useRef(id);
  const consents = useQuery(consentsQuery());
  const wappiGranted = hasWappiConsent(consents.data);
  const consent: 'pending' | 'unread' | 'required' | 'granted' = consents.data
    ? wappiGranted
      ? 'granted'
      : 'required'
    : consents.isError
      ? 'unread'
      : 'pending';
  const [consentDismissed, setConsentDismissed] = useState(false);
  const adopt = useCallback(
    (next: string) => {
      adoptedRef.current = next;
      useCopilotThreadStore.getState().assignNewThread(home.id, next);
    },
    [home.id],
  );
  const chat = useChat(
    home.id,
    id,
    adopt,
    {
      consentRequired: () => {
        // The backend says consent was withdrawn: show the invitation instead of the chat.
        client.setQueryData<Consent[]>(consentsQuery().queryKey, (all) =>
          all?.map((row) => (row.purpose === 'wappi' ? { ...row, granted: false } : row)),
        );
        setConsentDismissed(false);
      },
      done: (answer) => {
        if (
          answer.steps.some((step) => WATCH_TOOLS.has(step.tool ?? '')) ||
          answer.reply?.widgets.some((widget) => widget.kind === 'watch')
        ) {
          void client.invalidateQueries({ queryKey: alertsKeys.watches(home.id) });
        }
      },
    },
    consent === 'granted',
  );
  const hasWatch = chat.messages.some(
    (message) =>
      message.role === 'assistant' &&
      message.reply?.widgets.some((widget) => widget.kind === 'watch'),
  );
  const watches = useQuery({ ...watchesQuery(home.id), enabled: hasWatch });
  const ended = useMemo(
    () => new Set(watches.data?.filter((watch) => !isWatched(watch)).map((watch) => watch.id)),
    [watches.data],
  );

  return {
    id,
    draft,
    setDraft,
    adoptedRef,
    consents,
    consent,
    wappiGranted,
    consentDismissed,
    setConsentDismissed,
    chat,
    watchesError: hasWatch && watches.isError,
    ended,
  };
}
