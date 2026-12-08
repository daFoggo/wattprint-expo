import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import '@/i18n';

import { OutboundDataSheet, RetentionSheet } from './privacy-data';

test('OutboundDataSheet renders grouped rows and missing-services warning', async () => {
  await render(
    <GluestackUIProvider>
      <OutboundDataSheet
        open
        onClose={jest.fn()}
        rows={[
          {
            created_at: '2026-12-07T08:00:00+07:00',
            party: 'OpenRouter',
            purpose: 'wappi',
            data: ['daily_kwh'],
            detail: 'daily',
          },
          {
            created_at: '2026-12-07T09:00:00+07:00',
            party: 'OpenRouter',
            purpose: 'wappi',
            data: ['daily_kwh'],
            detail: 'daily',
          },
        ]}
        missing="copilot"
      />
    </GluestackUIProvider>,
  );

  expect(await screen.findByText('OpenRouter')).toBeOnTheScreen();
  expect(screen.getByText(/copilot/)).toBeOnTheScreen();
});

test('OutboundDataSheet renders empty state when there are no outbound rows', async () => {
  await render(
    <GluestackUIProvider>
      <OutboundDataSheet open onClose={jest.fn()} rows={[]} missing={null} />
    </GluestackUIProvider>,
  );

  expect(
    await screen.findByText(/No data was sent|Chưa có dữ liệu nào gửi ra ngoài/i),
  ).toBeOnTheScreen();
});

test('RetentionSheet renders retention levels and erased date', async () => {
  await render(
    <GluestackUIProvider>
      <RetentionSheet
        open
        onClose={jest.fn()}
        kept={{
          levels: [
            { level: 'raw', keep_days: 7, oldest: '2026-12-01' },
            { level: '1d', keep_days: null, oldest: '2026-01-01' },
          ],
          erased_before: '2026-01-01',
          can_erase: true,
        }}
      />
    </GluestackUIProvider>,
  );

  expect(await screen.findByText(/Live readings|Đo trực tiếp/i)).toBeOnTheScreen();
  expect(screen.getByText(/Indefinitely|Không giới hạn/i)).toBeOnTheScreen();
});
