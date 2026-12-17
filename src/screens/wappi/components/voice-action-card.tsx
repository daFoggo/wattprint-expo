import { router } from 'expo-router';
import { View } from 'react-native';

import type { Action, ActionOp } from '@/features/copilot/actions/schemas';
import { useNow } from '@/screens/wappi/use-now';

import { ActionCard } from './action-card';

/**
 * The proposal Wappi is asking about, compact under the avatar: the same card as the chat, with
 * its two big buttons. The live region announces the proposal and then its result to TalkBack;
 * the spoken sentence is also the caption, so nothing is announced twice from here.
 */
export function VoiceActionCard({
  action,
  busy,
  failed,
  ready,
  act,
}: {
  action: Action;
  busy?: ActionOp;
  failed: boolean;
  /** The answer is complete: only then does the server hold the proposal. */
  ready: boolean;
  act: (op: ActionOp) => void;
}) {
  const now = useNow(action.status === 'proposed');
  return (
    <View className="w-full max-w-sm" accessibilityLiveRegion="polite" testID="voice-action-card">
      <ActionCard
        action={action}
        now={now}
        streaming={!ready}
        pending={busy}
        failed={failed}
        onConfirm={() => act('confirm')}
        onCancel={() => act('cancel')}
        onUndo={() => act('undo')}
        onOpen={(href) => router.push(href)}
      />
    </View>
  );
}
