import { z } from 'zod';

import { ContractError } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import {
  alertReadSchema,
  toAlert,
  toWatch,
  watchCreateSchema,
  watchReadSchema,
  type Verdict,
  type WatchCreate,
} from './schemas';

const ALERT_PAGE_SIZE = 20;
const watchCreatedSchema = watchReadSchema.extend({ value_now: z.string().nullable() });

export async function fetchAlerts(offset: number, signal?: AbortSignal, status?: 'open') {
  let header: string | null = null;
  const rows = await apiClient.request(
    `/insights/alerts?limit=${ALERT_PAGE_SIZE}&offset=${offset}${status ? `&status=${status}` : ''}`,
    {
      schema: z.array(alertReadSchema),
      signal,
      onResponse: (headers) => {
        header = headers.get('X-Total-Count');
      },
    },
  );
  const total = z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.int().nonnegative())
    .safeParse(header);
  if (!total.success)
    throw new ContractError('Invalid X-Total-Count on /insights/alerts', total.error.issues);
  return {
    alerts: rows.map(toAlert).filter((alert) => alert !== null),
    hasResolved: rows.some((row) => row.status === 'resolved'),
    rowCount: rows.length,
    total: total.data,
  };
}
export type AlertPage = Awaited<ReturnType<typeof fetchAlerts>>;

export async function fetchWatches(signal?: AbortSignal) {
  const rows = await apiClient.request('/insights/watches', {
    schema: z.array(watchReadSchema),
    signal,
  });
  return rows.map(toWatch);
}

export function markSeen(id: string) {
  return apiClient.request(`/insights/alerts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status: 'acknowledged' },
    schema: z.undefined(),
  });
}

export function sendFeedback({ id, verdict }: { id: string; verdict: Verdict }) {
  return apiClient.request(`/insights/alerts/${encodeURIComponent(id)}/feedback`, {
    method: 'POST',
    body: { verdict },
    schema: z.undefined(),
  });
}

export async function createWatch(input: WatchCreate) {
  const parsed = watchCreateSchema.safeParse(input);
  if (!parsed.success) throw new ContractError('Invalid watch', parsed.error.issues);
  const { value_now: _valueNow, ...watch } = await apiClient.request('/insights/watches', {
    method: 'POST',
    body: parsed.data,
    schema: watchCreatedSchema,
  });
  return toWatch(watch);
}

export function cancelWatch(id: string) {
  return apiClient.request(`/insights/watches/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    schema: z.undefined(),
  });
}

export async function setDeviceEvent({
  deviceId,
  metric,
  enabled,
  label,
}: {
  deviceId: string;
  metric: 'device_on' | 'device_off';
  enabled: boolean;
  label: string;
}) {
  const watches = await fetchWatches();
  const active = watches.filter(
    (watch) => watch.status === 'active' && watch.metric === metric && watch.deviceId === deviceId,
  );
  if (enabled) {
    if (active.length === 0)
      await createWatch({
        metric,
        op: 'gt',
        threshold: 0,
        label,
        device_id: deviceId,
        repeat: true,
      });
  } else {
    for (const watch of active) await cancelWatch(watch.id);
  }
}
