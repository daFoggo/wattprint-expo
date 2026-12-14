import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Text } from '@/components/ui/text';
import { groupOutbound, type Outbound, type Privacy } from '@/features/privacy/schemas';

import { formatVnDayLabel } from '@/lib/format';

const dateOptions = { dateStyle: 'medium' } as const;

export type OutboundDataSheetProps = {
  open: boolean;
  onClose: () => void;
  rows: Outbound;
  missing: string | null;
};

export function OutboundDataSheet({ open, onClose, rows, missing }: OutboundDataSheetProps) {
  const { t, i18n } = useTranslation();
  const label = (group: 'parties' | 'kinds', id: string) => {
    const key = `wappi.sent.${group}.${id.replace(/ (\w)/g, (_, letter: string) => letter.toUpperCase())}`;
    if (i18n.exists(key)) return t(key);
    return group === 'parties' ? t('wappi.sent.parties.former') : id;
  };
  const grouped = groupOutbound(rows);

  return (
    <Actionsheet isOpen={open} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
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
                    formatVnDayLabel(g.day, i18n.language, dateOptions),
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
      </ActionsheetContent>
    </Actionsheet>
  );
}

export type RetentionSheetProps = {
  open: boolean;
  onClose: () => void;
  kept: Privacy | null;
};

export function RetentionSheet({ open, onClose, kept }: RetentionSheetProps) {
  const { t, i18n } = useTranslation();

  return (
    <Actionsheet isOpen={open} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <SheetHeader
          title={t('privacy.kept.sheetTitle')}
          onClose={onClose}
          closeLabel={t('privacy.close')}
        />
        <ScrollView className="max-h-96 w-full" contentContainerClassName="gap-3 px-4 pb-6">
          {kept && kept.levels.length > 0 ? (
            <ListGroup>
              {kept.levels.map((level) => (
                <ListRow
                  key={level.level}
                  size="tall"
                  title={t(`privacy.kept.levels.${level.level}`)}
                  subtitle={
                    level.oldest
                      ? t('privacy.kept.oldest', {
                          date: formatVnDayLabel(level.oldest, i18n.language, dateOptions),
                        })
                      : t('privacy.kept.none')
                  }
                  value={
                    level.keep_days === null
                      ? t('privacy.kept.forever')
                      : t('privacy.kept.days', { days: level.keep_days })
                  }
                  trailing="none"
                />
              ))}
            </ListGroup>
          ) : (
            <EmptyState className="flex-none" title={t('privacy.kept.none')} />
          )}
          {kept?.erased_before ? (
            <Text size="sm" className="text-muted-foreground px-2">
              {t('privacy.kept.erased', {
                date: formatVnDayLabel(kept.erased_before, i18n.language, dateOptions),
              })}
            </Text>
          ) : null}
        </ScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
