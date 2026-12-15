import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Text } from '@/components/ui/text';
import type { Privacy } from '@/features/privacy/schemas';
import { formatVnDayLabel } from '@/lib/format';

const dateOptions = { dateStyle: 'medium' } as const;

type RetentionSheetProps = {
  open: boolean;
  onClose: () => void;
  kept: Privacy | null;
};

export function RetentionSheet({ open, onClose, kept }: RetentionSheetProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  return (
    <BottomSheet open={open} onClose={onClose}>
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
                        date: formatVnDayLabel(level.oldest, locale, dateOptions),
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
              date: formatVnDayLabel(kept.erased_before, locale, dateOptions),
            })}
          </Text>
        ) : null}
      </ScrollView>
    </BottomSheet>
  );
}
