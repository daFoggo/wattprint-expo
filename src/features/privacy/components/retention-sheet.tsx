import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { InfoRow, ListGroup } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { BottomSheet, BottomSheetHeader } from '@/components/shared/bottom-sheet';
import { Text } from '@/components/ui/text';
import type { Privacy } from '@/features/privacy/schemas';
import { formatVnDayLabel } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

const dateOptions = { dateStyle: 'medium' } as const;

type RetentionSheetProps = {
  open: boolean;
  onClose: () => void;
  kept: Privacy | null;
};

export function RetentionSheet({ open, onClose, kept }: RetentionSheetProps) {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <BottomSheet open={open} onClose={onClose}>
      <BottomSheetHeader
        title={t('privacy.kept.sheetTitle')}
        onClose={onClose}
        closeLabel={t('privacy.close')}
      />
      <ScrollView className="max-h-96 w-full" contentContainerClassName="gap-3 px-4 pb-6">
        {kept && kept.levels.length > 0 ? (
          <ListGroup>
            {kept.levels.map((level) => (
              <InfoRow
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
                  level.keepDays === null
                    ? t('privacy.kept.forever')
                    : t('privacy.kept.days', { days: level.keepDays })
                }
                trailing="none"
              />
            ))}
          </ListGroup>
        ) : (
          <EmptyState className="flex-none" title={t('privacy.kept.none')} />
        )}
        {kept?.erasedBefore ? (
          <Text size="sm" className="text-muted-foreground px-2">
            {t('privacy.kept.erased', {
              date: formatVnDayLabel(kept.erasedBefore, locale, dateOptions),
            })}
          </Text>
        ) : null}
      </ScrollView>
    </BottomSheet>
  );
}
