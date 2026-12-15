import { FlashList } from '@shopify/flash-list';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet, BottomSheetHeader } from '@/components/shared/bottom-sheet';
import { RadioRow } from '@/components/shared/radio-row';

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
  const renderItem = useCallback(
    ({ item }: { item: Option<Value> }) => (
      <RadioRow
        title={item.title}
        selected={item.value === value}
        onPress={() => {
          onChange(item.value);
          onClose();
        }}
      />
    ),
    [onChange, onClose, value],
  );
  return (
    <BottomSheet open={open} onClose={onClose}>
      <BottomSheetHeader title={title} onClose={onClose} closeLabel={t('home.close')} />
      <View className="h-96 w-full">
        <FlashList
          contentContainerStyle={{ paddingBottom: 24 }}
          data={options}
          keyExtractor={optionKey}
          renderItem={renderItem}
        />
      </View>
    </BottomSheet>
  );
}
