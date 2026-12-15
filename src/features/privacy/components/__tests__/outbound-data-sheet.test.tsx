import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { i18n } from '@/i18n';
import { formatVnDayLabel } from '@/lib/format';
import { OutboundDataSheet } from '@/features/privacy/components/outbound-data-sheet';
import { RetentionSheet } from '@/features/privacy/components/retention-sheet';

beforeEach(async () => {
  await i18n.changeLanguage('vi');
});

test('OutboundDataSheet renders grouped rows and missing-services warning', async () => {
  await render(
    <GluestackUIProvider>
      <OutboundDataSheet
        open
        onClose={jest.fn()}
        rows={[
          {
            created_at: '2026-12-07T08:00:00+07:00',
            party: 'openrouter',
            purpose: 'wappi',
            data: ['home numbers'],
            detail: 'daily',
          },
          {
            created_at: '2026-12-07T09:00:00+07:00',
            party: 'openrouter',
            purpose: 'wappi',
            data: ['home numbers'],
            detail: 'daily',
          },
        ]}
        missing="copilot"
      />
    </GluestackUIProvider>,
  );

  expect(await screen.findByText(i18n.t('wappi.sent.parties.openrouter'))).toBeOnTheScreen();
  const date = formatVnDayLabel('2026-12-07', i18n.language, { dateStyle: 'medium' });
  expect(
    screen.getByText(
      [date, i18n.t('wappi.sent.kinds.homeNumbers'), i18n.t('wappi.sent.levels.daily')].join(' · '),
    ),
  ).toBeOnTheScreen();
  expect(screen.getByText(/copilot/)).toBeOnTheScreen();
});

test('OutboundDataSheet renders empty state when there are no outbound rows', async () => {
  await render(
    <GluestackUIProvider>
      <OutboundDataSheet open onClose={jest.fn()} rows={[]} missing={null} />
    </GluestackUIProvider>,
  );

  expect(await screen.findByText(/Chưa có dữ liệu nào gửi ra ngoài/i)).toBeOnTheScreen();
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

  expect(await screen.findByText(/Đo trực tiếp/i)).toBeOnTheScreen();
  expect(screen.getByText(/Không giới hạn/i)).toBeOnTheScreen();
});
