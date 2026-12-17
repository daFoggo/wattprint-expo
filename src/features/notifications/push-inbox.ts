import {
  DEFAULT_ACTION_IDENTIFIER,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';

import { ApiError } from '@/lib/errors';
import type { NotificationRoute } from '@/features/notifications/routes';

import { markInboxRead } from './api';
import { parsePushTap } from './inbox';

const READ_WAIT_MS = 1_500;

type InboxEvents = {
  active: () => boolean;
  refresh: () => void;
  markRead?: (id: string) => Promise<unknown>;
  open: (path: NotificationRoute, id: string, conversationId?: string) => void;
  readTimeoutMs?: number;
};

function extractTap(response: NotificationResponse) {
  const { content, trigger } = response.notification.request;
  const fromContent = parsePushTap(content.data);
  if (fromContent) return fromContent;
  if (trigger && typeof trigger === 'object' && 'type' in trigger && trigger.type === 'push') {
    return parsePushTap(trigger.remoteMessage?.data);
  }
  return null;
}

export function watchPushInbox({
  active,
  refresh,
  markRead = markInboxRead,
  open,
  readTimeoutMs = READ_WAIT_MS,
}: InboxEvents) {
  let lastHandled: string | undefined;
  let watching = true;
  let tapSeq = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const receive = addNotificationReceivedListener(() => {
    if (active()) refresh();
  });
  const onTap = (response: NotificationResponse) => {
    const { actionIdentifier, notification } = response;
    const { identifier } = notification.request;
    if (!active() || actionIdentifier !== DEFAULT_ACTION_IDENTIFIER || identifier === lastHandled) {
      return;
    }
    lastHandled = identifier;
    clearLastNotificationResponse();
    const tap = extractTap(response);
    if (!tap) return;

    const seq = ++tapSeq;
    let opened = false;
    const openOnce = () => {
      if (opened || !watching || !active() || seq !== tapSeq) return;
      opened = true;
      open(tap.path, tap.id, tap.conversationId);
    };
    const clearTimer = () => {
      clearTimeout(timer);
      timers.delete(timer);
    };
    const timer = setTimeout(() => {
      timers.delete(timer);
      openOnce();
    }, readTimeoutMs);
    timers.add(timer);

    // The read endpoint checks ownership (404 for another user's stale tray item); cap the wait
    // so slow networks never stall navigation, and still open on transient failures.
    void markRead(tap.id).then(
      () => {
        clearTimer();
        if (!watching || !active()) return;
        refresh();
        openOnce();
      },
      (error: unknown) => {
        clearTimer();
        if (!watching || !active()) return;
        if (error instanceof ApiError && error.status === 404) return;
        openOnce();
      },
    );
  };

  const responses = addNotificationResponseReceivedListener(onTap);
  const pending = getLastNotificationResponse();
  if (pending) onTap(pending);

  return () => {
    watching = false;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    receive.remove();
    responses.remove();
  };
}
