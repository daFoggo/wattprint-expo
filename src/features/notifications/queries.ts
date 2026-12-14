import { Platform } from 'react-native';

import { preparePushPermission } from '@/lib/push-device';

import { queryOptions } from '@tanstack/react-query';

import { fetchInbox, fetchNotificationPreferences } from './api';

export const notificationKeys = {
  preferences: () => ['notifications', 'preferences'] as const,
  inbox: () => ['notifications', 'inbox'] as const,
  devicePermission: () => ['notifications', 'device-permission'] as const,
};

export const notificationQuery = () =>
  queryOptions({
    queryKey: notificationKeys.preferences(),
    queryFn: ({ signal }) => fetchNotificationPreferences(signal),
  });

export const inboxQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: notificationKeys.inbox(),
    queryFn: ({ signal }) => fetchInbox(signal),
    enabled,
  });

export const pushPermissionQuery = (channel: string) =>
  queryOptions({
    queryKey: notificationKeys.devicePermission(),
    queryFn: () => preparePushPermission(channel, Number(Platform.Version)),
    networkMode: 'always',
    refetchOnWindowFocus: 'always',
  });
