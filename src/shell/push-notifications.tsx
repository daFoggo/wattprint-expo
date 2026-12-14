import { onlineManager, useQueryClient } from '@tanstack/react-query';
import {
  addPushTokenListener,
  setNotificationHandler,
  type DevicePushToken,
} from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { markInboxRead } from '@/features/notifications/api';
import { usePushPermission } from '@/features/notifications/hooks/use-push-permission';
import { watchPushInbox } from '@/features/notifications/push-inbox';
import { notificationKeys } from '@/features/notifications/queries';
import { shouldOfferPushPermission } from '@/lib/push-device';
import { pushDevice } from '@/lib/auth/session';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { usePushPromptStore } from '@/stores/push-prompt-store';

import { useNotificationAccount } from './use-notification-account';

export function PushNotifications() {
  const { id, ready } = useNotificationAccount();
  const { t } = useTranslation();
  const client = useQueryClient();
  const { supported, permission, checkedAt, enable } = usePushPermission(Boolean(id));
  const pending = usePushPromptStore((s) => s.pending);
  const choice = usePreferencesStore((s) => s.watchPushPrompt);
  const canOffer =
    supported && permission !== undefined && shouldOfferPushPermission(permission, choice);

  useEffect(() => {
    if (!pending) return;
    if ((ready && !supported) || (supported && permission !== undefined && !canOffer)) {
      usePushPromptStore.getState().dismiss();
    }
  }, [pending, ready, supported, permission, canOffer]);

  useEffect(() => {
    if (!supported) return;
    const active = () => useAuthStore.getState().status === 'signedIn';
    setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: active(),
        shouldShowList: active(),
        shouldPlaySound: active(),
        shouldSetBadge: false,
      }),
    });
    const stop = watchPushInbox({
      active,
      refresh: () => void client.invalidateQueries({ queryKey: notificationKeys.inbox() }),
      markRead: markInboxRead,
      open: (path, notificationId) => {
        if (path === '/notifications') {
          router.navigate({ pathname: path, params: { notificationId } });
        } else {
          router.navigate(path);
        }
      },
    });
    return () => {
      stop();
      setNotificationHandler(null);
      usePushPromptStore.getState().dismiss();
    };
  }, [client, id, supported]);

  useEffect(() => {
    if (permission !== 'on') return;
    let listening = true;
    const active = () => listening && useAuthStore.getState().status === 'signedIn';
    const sync = (token?: DevicePushToken) =>
      void pushDevice.sync(active, token).catch(() => undefined);
    const tokens = addPushTokenListener(sync);
    const unsubscribe = onlineManager.subscribe((online) => {
      if (online) sync();
    });
    sync();
    return () => {
      listening = false;
      tokens.remove();
      unsubscribe();
    };
  }, [id, permission, checkedAt]);

  if (!pending || !canOffer) return null;

  const finish = (answer: number | 'answered') => {
    usePreferencesStore.getState().setWatchPushPrompt(answer);
    usePushPromptStore.getState().dismiss();
  };
  const defer = () => finish(Date.now());

  return (
    <Actionsheet isOpen onClose={defer}>
      <ActionsheetBackdrop />
      <ActionsheetContent accessibilityLabel={t('notifications.push.watchTitle')}>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <SheetHeader
          title={t('notifications.push.watchTitle')}
          onClose={defer}
          closeLabel={t('notifications.close')}
        />
        <View className="w-full gap-2 px-4 pb-6">
          <Button
            onPress={() => {
              finish('answered');
              enable();
            }}
          >
            <ButtonText>{t('notifications.push.enableTitle')}</ButtonText>
          </Button>
          <Button variant="ghost" onPress={defer}>
            <ButtonText>{t('notifications.push.later')}</ButtonText>
          </Button>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}
