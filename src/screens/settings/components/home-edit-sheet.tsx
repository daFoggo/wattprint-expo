import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { ChoiceGroup, ChoiceItem } from '@/components/shared/choice';
import { FormField } from '@/components/shared/form-field';
import { ListRow } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Divider } from '@/components/ui/divider';
import { CalendarDaysIcon, GlobeIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import type { HomePatch } from '@/features/household/api';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useUpdateHome } from '@/features/household/hooks/use-household-actions';
import { provincesQuery } from '@/features/household/queries';
import { homePatchSchema, type Home, type HomeProfile } from '@/features/household/schemas';
import { weatherKeys } from '@/features/weather/queries';
import { showSnackbar } from '@/stores/snackbar-store';

const BILLING_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);
const HOME_TYPES: readonly NonNullable<HomeProfile['type']>[] = ['apartment', 'house', 'other'];

export type HomeEditSheetProps = {
  open: boolean;
  home: Home;
  onClose: () => void;
};

export function HomeEditSheet({ open, home, onClose }: HomeEditSheetProps) {
  if (!open) return null;
  return <HomeEditSheetBody home={home} onClose={onClose} />;
}

function HomeEditSheetBody({ home, onClose }: { home: Home; onClose: () => void }) {
  const { t } = useTranslation();
  const homeErrorText = useHomeErrorText();
  const provinces = useQuery(provincesQuery());
  const update = useUpdateHome();

  const client = useQueryClient();
  const [name, setName] = useState(home.name);
  const [homeType, setHomeType] = useState<HomeProfile['type']>(home.profile.type);
  const [occupants, setOccupants] = useState(home.profile.occupants?.toString() ?? '');
  const [area, setArea] = useState(home.profile.area?.toString() ?? '');
  const [billingDay, setBillingDay] = useState(home.profile.billingDay);
  const [provinceCode, setProvinceCode] = useState<string | null>(home.province);
  const [picker, setPicker] = useState<'day' | 'province' | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const nameValid = trimmedName.length >= 1 && trimmedName.length <= 255;

  const occupantsText = occupants.trim();
  const occupantCount =
    occupantsText === '' ? null : /^\d+$/.test(occupantsText) ? Number(occupantsText) : NaN;
  const areaDecimal = area.trim().replace(',', '.') || null;
  const occupantsValid = homePatchSchema.shape.occupants.safeParse(occupantCount).success;
  const areaValid = homePatchSchema.shape.floor_area_m2.safeParse(areaDecimal).success;

  const patch: HomePatch = {};
  if (trimmedName !== home.name) patch.name = trimmedName;
  if (homeType !== home.profile.type) patch.home_type = homeType;
  if (occupantCount !== home.profile.occupants) patch.occupants = occupantCount;
  if ((areaDecimal === null ? null : Number(areaDecimal)) !== home.profile.area)
    patch.floor_area_m2 = areaDecimal;
  if (billingDay !== home.profile.billingDay) patch.billing_cycle_day = billingDay;
  if (provinceCode !== home.province) patch.province_code = provinceCode;
  const canSave =
    Object.keys(patch).length > 0 && nameValid && occupantsValid && areaValid && !update.isPending;

  const provinceName = useMemo(() => {
    if (!provinceCode) return t('home.edit.provinceUnset');
    const found = provinces.data?.find((p) => p.code === provinceCode);
    return found?.name ?? provinceCode;
  }, [provinceCode, provinces.data, t]);

  const handleSave = async () => {
    if (!canSave) return;
    setSaveError(null);
    try {
      await update.mutateAsync(patch);
      if (patch.province_code !== undefined) {
        void client.invalidateQueries({ queryKey: weatherKeys.home(home.id) });
      }
      showSnackbar(t('home.edit.saved'));
      onClose();
    } catch (error) {
      setSaveError(homeErrorText(error));
    }
  };

  return (
    <>
      <Actionsheet isOpen={picker === null} onClose={onClose}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <SheetHeader
            title={t('home.edit.title')}
            onClose={onClose}
            closeLabel={t('home.close')}
            onConfirm={canSave ? () => void handleSave() : undefined}
            confirmLabel={t('home.edit.saveLabel')}
          />
          <ScrollView className="w-full" contentContainerClassName="gap-4 pb-6">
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
                <ChoiceGroup accessibilityLabel={t('home.edit.homeType')}>
                  {HOME_TYPES.map((type) => (
                    <ChoiceItem
                      key={type}
                      label={t(`home.edit.types.${type}`)}
                      selected={homeType === type}
                      onPress={() => setHomeType(type)}
                    />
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
              <ListRow
                icon={CalendarDaysIcon}
                title={t('home.edit.billingDay')}
                value={t('home.edit.billingDayValue', { day: billingDay })}
                onPress={() => setPicker('day')}
              />
              <Divider />
              <ListRow
                icon={GlobeIcon}
                title={t('home.edit.province')}
                value={provinceName}
                onPress={() => setPicker('province')}
              />
            </View>
          </ScrollView>
        </ActionsheetContent>
      </Actionsheet>

      <Actionsheet isOpen={picker === 'day'} onClose={() => setPicker(null)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <SheetHeader
            title={t('home.edit.billingDayTitle')}
            onClose={() => setPicker(null)}
            closeLabel={t('home.close')}
          />
          <ScrollView className="max-h-96 w-full" contentContainerClassName="pb-6">
            {BILLING_DAYS.map((day) => (
              <RadioRow
                key={day}
                title={t('home.edit.billingDayValue', { day })}
                selected={billingDay === day}
                onPress={() => {
                  setBillingDay(day);
                  setPicker(null);
                }}
              />
            ))}
          </ScrollView>
        </ActionsheetContent>
      </Actionsheet>

      <Actionsheet isOpen={picker === 'province'} onClose={() => setPicker(null)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <SheetHeader
            title={t('home.edit.provinceTitle')}
            onClose={() => setPicker(null)}
            closeLabel={t('home.close')}
          />
          <ScrollView className="max-h-96 w-full" contentContainerClassName="pb-6">
            <RadioRow
              title={t('home.edit.provinceUnset')}
              selected={provinceCode === null}
              onPress={() => {
                setProvinceCode(null);
                setPicker(null);
              }}
            />
            {(provinces.data ?? []).map((p) => (
              <RadioRow
                key={p.code}
                title={p.name}
                selected={provinceCode === p.code}
                onPress={() => {
                  setProvinceCode(p.code);
                  setPicker(null);
                }}
              />
            ))}
          </ScrollView>
        </ActionsheetContent>
      </Actionsheet>
    </>
  );
}
