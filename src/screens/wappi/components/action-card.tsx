import type { Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { HoldButton } from '@/components/shared/hold-button';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { Action, ActionOp } from '@/features/copilot/actions/schemas';
import { adjustHref, targetHref, targetPage } from '@/features/copilot/actions/targets';

export type ActionCardProps = {
  action: Action;
  now: number;
  /** The answer is still being written: the proposal shows, but cannot be confirmed yet. */
  streaming: boolean;
  /** The request in flight for this card. */
  pending?: ActionOp;
  /** The last request did not reach the server. */
  failed?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onUndo: () => void;
  onOpen: (href: Href) => void;
  /** Sends the question again; absent when the chat cannot send. */
  onAskAgain?: () => void;
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const ended = new Set(['cancelled', 'expired', 'undone']);

export function ActionCard({
  action,
  now,
  streaming,
  pending,
  failed,
  onConfirm,
  onCancel,
  onUndo,
  onOpen,
  onAskAgain,
}: ActionCardProps) {
  const { t, i18n } = useTranslation();
  const { preview } = action;
  const retry = action.status === 'proposed' && action.error === 'upstream';
  // A proposal the server has not yet marked expired still cannot be confirmed past its time.
  const status =
    action.status === 'proposed' && now >= action.expiresAt && !retry ? 'expired' : action.status;
  const busy = pending === 'confirm' || pending === 'cancel' || status === 'executing';
  const open = targetHref(action.target);
  const adjust = adjustHref(action.kind, action.target);
  // Stopping a plan ends its measuring for good: a hold, never a tap.
  const hold = action.kind === 'stop_plan';
  const undoable = status === 'succeeded' && action.undo != null && action.undo.until > now;
  const reason =
    action.error && status !== 'expired'
      ? t(
          i18n.exists(`wappi.action.errors.${action.error}`)
            ? `wappi.action.errors.${action.error}`
            : 'wappi.action.errors.other',
        )
      : undefined;
  const fromSystem = action.provenance?.source === 'system';
  const remainingMs = action.expiresAt - now;
  const page = action.target
    ? t(`wappi.action.pages.${targetPage(action.target)}`, { defaultValue: '' })
    : '';

  return (
    <View className="bg-muted gap-2 rounded-2xl p-3" testID="action-card">
      {fromSystem ? (
        <Text size="xs" bold className="text-primary-strong">
          {t('wappi.action.suggestedByWappi')}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap items-center gap-2">
        <Text bold className="shrink">
          {preview.title}
        </Text>
        {status !== 'proposed' ? (
          <Badge
            variant={
              status === 'succeeded' ? 'success' : status === 'failed' ? 'warning' : 'outline'
            }
          >
            <BadgeText>{t(`wappi.action.status.${status}`)}</BadgeText>
          </Badge>
        ) : null}
      </View>
      <View className={ended.has(status) ? 'gap-1 opacity-60' : 'gap-1'}>
        {preview.label || preview.device ? (
          <Text size="sm" className="text-muted-foreground">
            {[preview.label, preview.device].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
        <View className="flex-row flex-wrap items-center gap-2">
          {preview.before ? <Text className="text-muted-foreground">{preview.before}</Text> : null}
          {preview.before ? <Text className="text-muted-foreground">→</Text> : null}
          {preview.after ? (
            <Text bold className="shrink">
              {preview.after}
            </Text>
          ) : null}
        </View>
        {typeof preview.repeat === 'boolean' ? (
          <Text size="sm" className="text-muted-foreground">
            {t(preview.repeat ? 'wappi.action.repeat' : 'wappi.action.once')}
          </Text>
        ) : null}
        {preview.value_now_text ? (
          <Text size="sm" className="text-muted-foreground">
            {t('wappi.action.now', { value: preview.value_now_text })}
          </Text>
        ) : null}
      </View>
      {preview.note ? (
        <Text size="sm" bold className="text-muted-foreground">
          {preview.note}
        </Text>
      ) : null}
      {reason ? (
        <Text accessibilityLiveRegion="polite" className="text-warning-strong">
          {reason}
        </Text>
      ) : null}
      {failed ? (
        <Text accessibilityLiveRegion="polite" className="text-warning-strong">
          {t('wappi.action.errors.request')}
        </Text>
      ) : null}
      {status === 'proposed' || status === 'executing' ? (
        <>
          {status === 'proposed' ? (
            <Text size="xs" className="text-muted-foreground">
              {remainingMs >= HOUR
                ? t('wappi.action.hoursLeft', {
                    count: Math.max(1, Math.ceil(remainingMs / HOUR)),
                  })
                : t('wappi.action.timeLeft', {
                    count: Math.max(1, Math.ceil(remainingMs / MINUTE)),
                  })}
            </Text>
          ) : null}
          <View className="flex-row gap-2">
            <Button
              size="lg"
              variant="outline"
              className="flex-1"
              isDisabled={busy || streaming}
              accessibilityLabel={t('wappi.action.cancel')}
              onPress={onCancel}
            >
              <ButtonText>{t('wappi.action.cancel')}</ButtonText>
            </Button>
            {hold ? (
              <HoldButton
                label={t('wappi.action.hold.idle')}
                holdingLabel={t('wappi.action.hold.holding')}
                isDisabled={streaming}
                busy={busy}
                onConfirm={onConfirm}
              />
            ) : (
              <Button
                size="lg"
                className="flex-1"
                isDisabled={busy || streaming}
                accessibilityLabel={t(
                  retry || failed ? 'wappi.action.retry' : 'wappi.action.confirm',
                )}
                accessibilityHint={streaming ? t('wappi.action.waitDone') : undefined}
                accessibilityState={{ busy: busy || undefined }}
                onPress={onConfirm}
              >
                {busy ? <ButtonSpinner /> : null}
                <ButtonText>
                  {t(retry || failed ? 'wappi.action.retry' : 'wappi.action.confirm')}
                </ButtonText>
              </Button>
            )}
          </View>
        </>
      ) : null}
      {status === 'succeeded' ? (
        <View className="flex-row flex-wrap gap-2">
          {open ? (
            <Button
              size="sm"
              variant="secondary"
              accessibilityLabel={t('wappi.action.open', { page })}
              onPress={() => onOpen(open)}
            >
              <ButtonText>{t('wappi.action.open', { page })}</ButtonText>
            </Button>
          ) : null}
          {undoable ? (
            <Button
              size="sm"
              variant="outline"
              isDisabled={pending === 'undo'}
              accessibilityLabel={t('wappi.action.undo')}
              onPress={onUndo}
            >
              {pending === 'undo' ? <ButtonSpinner /> : null}
              <ButtonText>{t('wappi.action.undo')}</ButtonText>
            </Button>
          ) : null}
        </View>
      ) : null}
      {status === 'failed' && adjust ? (
        <View className="flex-row">
          <Button
            size="sm"
            variant="secondary"
            accessibilityLabel={t('wappi.action.adjust')}
            onPress={() => onOpen(adjust)}
          >
            <ButtonText>{t('wappi.action.adjust')}</ButtonText>
          </Button>
        </View>
      ) : null}
      {status === 'expired' ? (
        <Text size="xs" className="text-muted-foreground">
          {t('wappi.action.expiredNote')}
        </Text>
      ) : null}
      {status === 'expired' && onAskAgain ? (
        <View className="flex-row">
          <Button
            size="sm"
            variant="secondary"
            accessibilityLabel={t('wappi.action.askAgain')}
            onPress={onAskAgain}
          >
            <ButtonText>{t('wappi.action.askAgain')}</ButtonText>
          </Button>
        </View>
      ) : null}
    </View>
  );
}
