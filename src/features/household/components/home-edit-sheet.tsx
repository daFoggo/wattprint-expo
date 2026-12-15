import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import {
  BottomSheet,
  BottomSheetConfirmAction,
  BottomSheetHeader,
  BottomSheetScrollBody,
} from '@/components/shared/bottom-sheet';
import { ChoiceGroup, ChoiceItem } from '@/components/shared/choice';
import { FormField } from '@/components/shared/form-field';
import { ActionRow } from '@/components/shared/list-group';
import { Divider } from '@/components/ui/divider';
import { CalendarDaysIcon, GlobeIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { type Home, type HomeProfile } from '@/features/household/schemas';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useUpdateHome } from '@/features/household/hooks/use-household-actions';
import { provincesQuery } from '@/features/household/queries';
import { showSnackbar } from '@/stores/snackbar-store';
import { buildHomePatch } from '@/features/household/home-patch';

import { HomeOptionPicker } from './home-option-picker';

const BILLING_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);
const HOME_TYPES: readonly NonNullable<HomeProfile['type']>[] = ['apartment', 'house', 'other'];

type HomeEditSheetProps = {
  open: boolean;
  home: Home;
  onClose: () => void;
  onProvinceChanged?: () => void;
};

export function HomeEditSheet({ open, ...props }: HomeEditSheetProps) {
  if (!open) return null;
  return <HomeEditSheetBody {...props} />;
}

function HomeEditSheetBody({ home, onClose, onProvinceChanged }: Omit<HomeEditSheetProps, 'open'>) {
  const { t } = useTranslation();
  const homeErrorText = useHomeErrorText();

  const update = useUpdateHome();

  const [name, setName] = useState(home.name);
  const [homeType, setHomeType] = useState<HomeProfile['type']>(home.profile.type);
  const [occupants, setOccupants] = useState(home.profile.occupants?.toString() ?? '');
  const [area, setArea] = useState(home.profile.area?.toString() ?? '');
  const [billingDay, setBillingDay] = useState(home.profile.billingDay);
  const [provinceCode, setProvinceCode] = useState<string | null>(home.province);
  const [picker, setPicker] = useState<'day' | 'province' | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const provinces = useQuery({
    ...provincesQuery(),
    enabled: Boolean(provinceCode) || picker === 'province',
  });
  const { patch, nameValid, occupantsValid, areaValid } = buildHomePatch(home, {
    name,
    homeType,
    occupants,
    area,
    billingDay,
    provinceCode,
  });
  const canSave =
    Object.keys(patch).length > 0 && nameValid && occupantsValid && areaValid && !update.isPending;
  const provinceName = provinceCode
    ? (provinces.data?.find((p) => p.code === provinceCode)?.name ?? provinceCode)
    : t('home.edit.provinceUnset');
  const handleSave = async () => {
    if (!canSave) return;
    setSaveError(null);
    try {
      await update.mutateAsync(patch);
      if (patch.province_code !== undefined) {
        onProvinceChanged?.();
      }
      showSnackbar(t('home.edit.saved'));
      onClose();
    } catch (error) {
      setSaveError(homeErrorText(error));
    }
  };

  return (
    <>
      <BottomSheet open={picker === null} onClose={onClose}>
        <BottomSheetHeader
          title={t('home.edit.title')}
          closeLabel={t('home.close')}
          trailing={
            canSave ? (
              <BottomSheetConfirmAction
                onPress={() => void handleSave()}
                label={t('home.edit.saveLabel')}
              />
            ) : undefined
          }
        />
        <BottomSheetScrollBody contentClassName="gap-4 pb-6">
          <View className="gap-4 px-4">
            {saveError ? <Banner tone="error">{saveError}</Banner> : null}
            <FormField error={!nameValid ? t('home.edit.nameRequired') : undefined}>
              <Input isInvalid={!nameValid}>
                <InputField
                  value={name}
                  onChangeText={setName}
                  placeholder={t('home.edit.namePlaceholder')}
                  accessibilityLabel={t('home.edit.namePlaceholder')}
                  maxLength={255}
                />
              </Input>
            </FormField>

            <View className="gap-2">
              <Text size="sm" className="text-foreground font-semibold">
                {t('home.edit.homeType')}
              </Text>
              <ChoiceGroup
                value={homeType}
                onChange={setHomeType}
                accessibilityLabel={t('home.edit.homeType')}
              >
                {HOME_TYPES.map((type) => (
                  <ChoiceItem key={type} value={type} label={t(`home.edit.types.${type}`)} />
                ))}
              </ChoiceGroup>
            </View>

            <FormField
              label={t('home.edit.occupants')}
              error={occupantsValid ? undefined : t('home.edit.occupantsInvalid')}
            >
              <Input isInvalid={!occupantsValid}>
                <InputField
                  accessibilityLabel={t('home.edit.occupants')}
                  inputMode="numeric"
                  value={occupants}
                  onChangeText={setOccupants}
                />
              </Input>
            </FormField>
            <FormField
              label={t('home.edit.area')}
              error={areaValid ? undefined : t('home.edit.areaInvalid')}
            >
              <Input isInvalid={!areaValid}>
                <InputField
                  accessibilityLabel={t('home.edit.area')}
                  inputMode="decimal"
                  value={area}
                  onChangeText={setArea}
                />
              </Input>
            </FormField>
          </View>

          <Divider />

          <View>
            <ActionRow
              icon={CalendarDaysIcon}
              title={t('home.edit.billingDay')}
              value={t('home.edit.billingDayValue', { day: billingDay })}
              onPress={() => setPicker('day')}
            />
            <Divider />
            <ActionRow
              icon={GlobeIcon}
              title={t('home.edit.province')}
              value={provinceName}
              onPress={() => setPicker('province')}
            />
          </View>
        </BottomSheetScrollBody>
      </BottomSheet>

      <HomeOptionPicker
        open={picker === 'day'}
        title={t('home.edit.billingDayTitle')}
        value={billingDay}
        onChange={setBillingDay}
        onClose={() => setPicker(null)}
        options={BILLING_DAYS.map((day) => ({
          value: day,
          title: t('home.edit.billingDayValue', { day }),
        }))}
      />
      <HomeOptionPicker
        open={picker === 'province'}
        title={t('home.edit.provinceTitle')}
        value={provinceCode}
        onChange={setProvinceCode}
        onClose={() => setPicker(null)}
        options={[
          { value: null, title: t('home.edit.provinceUnset') },
          ...(provinces.data ?? []).map(({ code, name }) => ({ value: code, title: name })),
        ]}
      />
    </>
  );
}
