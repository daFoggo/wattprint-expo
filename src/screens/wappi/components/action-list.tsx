import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import type { Action } from '@/features/copilot/actions/schemas';
import { targetHref, targetPage } from '@/features/copilot/actions/targets';
import type { AssistantMessage } from '@/features/copilot/schemas';
import { applyResult, useActionMutations } from '@/screens/wappi/use-action-mutations';

import { ActionCard } from './action-card';
import { useWappiActions, useWappiState } from './wappi-context';

const TICK_MS = 30_000;

/** The clock of the cards' time left; it ticks only while a proposal can still run out. */
function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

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
  );
  return (
    <ActionCard
      action={result ? applyResult(action, result) : action}
      now={now}
      streaming={streaming}
      pending={pending}
      failed={error != null}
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
