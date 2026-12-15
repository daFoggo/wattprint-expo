import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native';

import { BottomSheet } from '@/components/shared/bottom-sheet';
import { RadioRow } from '@/components/shared/radio-row';
import { SheetHeader } from '@/components/shared/sheet-header';

type Option<Value> = { value: Value; title: string };
const optionKey = ({ value }: Option<string | number | null>) =>
  value === null ? 'unset' : String(value);

export function HomeOptionPicker<Value extends string | number | null>({
  open,
  title,
  options,
  value,
  onChange,
  onClose,
}: {
  open: boolean;
  title: string;
  options: Option<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <BottomSheet open={open} onClose={onClose}>
      <SheetHeader title={title} onClose={onClose} closeLabel={t('home.close')} />
      <FlatList
        className="max-h-96 w-full"
        contentContainerClassName="pb-6"
        data={options}
        keyExtractor={optionKey}
        renderItem={({ item }) => (
          <RadioRow
            title={item.title}
            selected={item.value === value}
            onPress={() => {
              onChange(item.value);
              onClose();
            }}
          />
        )}
      />
    </BottomSheet>
  );
}
