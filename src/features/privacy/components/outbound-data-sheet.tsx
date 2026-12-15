import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { groupOutbound } from '@/features/privacy/outbound';
import type { Outbound } from '@/features/privacy/schemas';
import { formatVnDayLabel } from '@/lib/format';
import { outboundLabel } from '@/features/privacy/outbound-label';

const dateOptions = { dateStyle: 'medium' } as const;

type OutboundDataSheetProps = {
  open: boolean;
  onClose: () => void;
  rows: Outbound;
  missing: string | null;
};

export function OutboundDataSheet({ open, onClose, rows, missing }: OutboundDataSheetProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const label = (group: 'parties' | 'kinds', id: string) => outboundLabel(group, id, t);
  const grouped = groupOutbound(rows);

  return (
    <BottomSheet open={open} onClose={onClose}>
      <SheetHeader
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
              <ListRow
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
