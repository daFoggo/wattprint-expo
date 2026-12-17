import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import type { Action } from '@/features/copilot/actions/schemas';
import { targetHref, targetPage } from '@/features/copilot/actions/targets';
import type { AssistantMessage } from '@/features/copilot/schemas';
import { errorCode } from '@/lib/errors';
import { useNow } from '@/screens/wappi/use-now';
import { applyResult, useActionMutations } from '@/screens/wappi/use-action-mutations';

import { ActionCard } from './action-card';
import { useWappiActions, useWappiState } from './wappi-context';

function ActionItem({
  action,
  now,
  streaming,
  ask,
}: {
  action: Action;
  now: number;
  streaming: boolean;
  ask?: () => void;
}) {
  const { id } = useWappiState();
  const { meta } = useWappiActions();
  const { confirm, cancel, undo, pending, error, result } = useActionMutations(
    meta.home.id,
    id,
    action.id,
    action,
  );
  // A refusal the server explained (409 undo_expired...) shows its reason; only a request that
  // never got an answer says it did not reach the server.
  const code = errorCode(error);
  const shown = result ? applyResult(action, result) : action;
  return (
    <ActionCard
      action={code ? { ...shown, error: code } : shown}
      now={now}
      streaming={streaming}
      pending={pending}
      failed={error != null && !code}
      onConfirm={confirm}
      onCancel={cancel}
      onUndo={undo}
      onOpen={(href: Href) => router.push(href)}
      onAskAgain={ask}
    />
  );
}

/** Proposals of one answer as cards, and its `navigate` commands as page chips. */
export function ActionList({
  message,
  question,
  ask,
}: {
  message: AssistantMessage;
  /** The question that led to the answer, sent again from an expired card. */
  question?: string;
  ask?: (text: string) => void;
}) {
  const { t } = useTranslation();
  const actions = message.actions ?? [];
  const pages = (message.uiCommands ?? []).flatMap((command) => {
    const href = command.kind === 'navigate' ? targetHref(command.target) : undefined;
    return command.target && href
      ? [{ id: command.id, href, key: targetPage(command.target) }]
      : [];
  });
  const open = actions.some((action) => action.status === 'proposed');
  const now = useNow(open);
  const streaming = message.phase !== 'done';
  if (actions.length === 0 && pages.length === 0) return null;
  return (
    <>
      {actions.map((action) => (
        <ActionItem
          key={action.id}
          action={action}
          now={now}
          streaming={streaming}
          ask={ask && question ? () => ask(question) : undefined}
        />
      ))}
      {pages.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {pages.map(({ id, href, key }) => {
            const label = t('wappi.action.open', { page: t(`wappi.action.pages.${key}`) });
            return (
              <Button
                key={id}
                size="sm"
                variant="secondary"
                accessibilityLabel={label}
                onPress={() => router.push(href)}
              >
                <ButtonText>{label}</ButtonText>
              </Button>
            );
          })}
        </View>
      ) : null}
    </>
  );
}
