import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Linking, Platform } from 'react-native';

import { preparePushPermission } from '@/lib/push-device';
import { showSnackbar } from '@/stores/snackbar-store';

const permissionKey = ['notifications', 'device-permission'] as const;
let requesting: Promise<void> | undefined;

export function usePushPermission(accountEnabled: boolean) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const supported = Platform.OS === 'android' && accountEnabled;
  const channel = t('notifications.title');
  const read = useQuery({
    queryKey: permissionKey,
    queryFn: () => preparePushPermission(channel, Number(Platform.Version)),
    enabled: supported,
    networkMode: 'always',
    refetchOnWindowFocus: 'always',
  });

  function runRequest(openSettingsIfBlocked: boolean) {
    if (!supported || requesting) return;
    requesting = (async () => {
      const before = await preparePushPermission(channel, Number(Platform.Version));
      if (before === 'on') return;
      if (before === 'blocked') {
        if (openSettingsIfBlocked) await Linking.openSettings();
        else showSnackbar(t('notifications.push.blocked'));
        return;
      }
      const permission = await preparePushPermission(channel, Number(Platform.Version), true);
      if (permission !== 'on') showSnackbar(t('notifications.push.blocked'));
    })()
      .catch(() => showSnackbar(t('notifications.push.enableFailed')))
      .finally(() => {
        requesting = undefined;
        void client.invalidateQueries({ queryKey: permissionKey });
      });
  }

  return {
    supported,
    permission: supported ? read.data : undefined,
    checkedAt: read.dataUpdatedAt,
    enable: () => runRequest(true),
    requestOnToggle: () => runRequest(false),
  };
}
