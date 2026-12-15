import { useTranslation } from 'react-i18next';

import { RadioRow } from '@/components/shared/radio-row';
import { SheetHeader } from '@/components/shared/sheet-header';
import { ActionsheetScrollView } from '@/components/ui/actionsheet';
import { BottomSheet } from '@/components/shared/bottom-sheet';

export function StartDateSheet({
  open,
  onClose,
  dates,
  selected,
  dateLabel,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  dates: string[];
  selected: string;
  dateLabel: (date: string) => string;
  onSelect: (date: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <BottomSheet open={open} onClose={onClose} handle="hidden">
      <SheetHeader title={t('plan.startDate')} closeLabel={t('plan.close')} onClose={onClose} />
      <ActionsheetScrollView className="w-full">
        {dates.map((date) => (
          <RadioRow
            key={date}
            title={dateLabel(date)}
            selected={selected === date}
            onPress={() => {
              onSelect(date);
              onClose();
            }}
          />
        ))}
      </ActionsheetScrollView>
    </BottomSheet>
  );
}
