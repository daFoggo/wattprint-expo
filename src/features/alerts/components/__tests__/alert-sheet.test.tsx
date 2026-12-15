import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import type { Alert } from '@/features/alerts/schemas';
import { i18n } from '@/i18n';
import { AlertSheet } from '@/features/alerts/components/alert-sheet';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

const anomaly = (payload: Alert['payload']): Alert => ({
  id: '01234567-89ab-4def-a123-456789abcdef',
  kind: 'device_anomaly',
  severity: 'warning',
  status: 'open',
  ts: Date.parse('2026-12-10T01:00:00Z'),
  device: null,
  payload,
  feedback: null,
});

const show = (payload: Alert['payload']) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <GluestackUIProvider>
        <AlertSheet
          alert={anomaly(payload)}
          title="t"
          meta="m"
          body="the sentence"
          homeId="h"
          canWrite={false}
          onClose={() => {}}
        />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

test.each([
  ['long_run', 90, 30, () => i18n.t('alerts.compare.long_run', { value: '90' })],
  ['denser', 0.6, 0.2, () => '60%'],
])('sets this %s run against the usual one', async (signal, value, usual, now) => {
  await show({ signal, value, usual });
  expect(screen.getByText(now())).toBeTruthy();
});

test('falls back to the sentence for an odd hour, which has no amount to compare', async () => {
  await show({ signal: 'odd_hour', value: 3, usual: 0.1 });
  expect(screen.getByText('the sentence')).toBeTruthy();
});
