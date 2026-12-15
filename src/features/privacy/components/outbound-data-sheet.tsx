import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { InfoRow, ListGroup } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { BottomSheet, BottomSheetHeader } from '@/components/shared/bottom-sheet';
import { groupOutbound } from '@/features/privacy/outbound';
import type { Outbound } from '@/features/privacy/schemas';
import { formatVnDayLabel } from '@/lib/format';
import { outboundLabel } from '@/features/privacy/outbound-label';
import { useLocale } from '@/i18n/use-locale';

const dateOptions = { dateStyle: 'medium' } as const;

type OutboundDataSheetProps = {
  open: boolean;
  onClose: () => void;
  rows: Outbound;
  missing: string | null;
};

export function OutboundDataSheet({ open, onClose, rows, missing }: OutboundDataSheetProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const label = (group: 'parties' | 'kinds', id: string) => outboundLabel(group, id, t);
  const grouped = groupOutbound(rows);

  return (
    <BottomSheet open={open} onClose={onClose}>
      <BottomSheetHeader
        title={t('privacy.outbound.sheetTitle')}
        onClose={onClose}
        closeLabel={t('privacy.close')}
      />
      <ScrollView className="max-h-96 w-full" contentContainerClassName="gap-3 px-4 pb-6">
        {missing ? (
          <Banner tone="warning">{t('privacy.outbound.missing', { services: missing })}</Banner>
        ) : null}
        {grouped.length === 0 ? (
          <EmptyState className="flex-none" title={t('privacy.outbound.empty')} />
        ) : (
          <ListGroup>
            {grouped.map((g, index) => (
              <InfoRow
                key={`${g.day}-${g.party}-${index}`}
                size="tall"
                title={label('parties', g.party)}
                subtitle={[
                  formatVnDayLabel(g.day, locale, dateOptions),
                  g.data.map((id) => label('kinds', id)).join(', '),
                  g.detail === 'daily' || g.detail === 'hourly'
                    ? t(`wappi.sent.levels.${g.detail}`)
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                value={t('privacy.outbound.calls', { count: g.count })}
                trailing="none"
              />
            ))}
          </ListGroup>
        )}
      </ScrollView>
    </BottomSheet>
  );
}
