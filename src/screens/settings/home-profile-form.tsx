import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { updateHome } from '@/features/household/api';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useSetActiveHome } from '@/features/household/hooks/use-set-active-home';
import { provincesQuery } from '@/features/household/queries';
import { homeProfileSchema, type Home } from '@/features/household/schemas';

import { SettingsError, SettingsRow, SettingsStatus } from './settings-controls';
import { SettingsSheet } from './settings-sheet';
import { ActionsheetItem, ActionsheetItemText } from '@/components/ui/actionsheet';

type Field = 'name' | 'area' | 'occupants' | 'billingDay';
const fields = ['name', 'area', 'occupants', 'billingDay'] as const;
const homeTypes = ['apartment', 'house', 'other'] as const;

function optionalNumber(value: string) {
  return value.trim() === '' ? null : Number(value.trim().replace(',', '.'));
}

export function HomeProfileForm({ home, openProvince }: { home: Home; openProvince: () => void }) {
  const { profile } = home;
  const { t } = useTranslation();
  const provinces = useQuery(provincesQuery()).data;
  const setHome = useSetActiveHome();
  const errorText = useHomeErrorText();
  const update = useMutation({ mutationFn: updateHome });
  const [draft, setDraft] = useState({
    name: home.name,
    area: profile.area?.toString() ?? '',
    occupants: profile.occupants?.toString() ?? '',
    billingDay: profile.billingDay.toString(),
  });
  const [type, setType] = useState(profile.type);
  const [pickingType, setPickingType] = useState(false);
  const [invalid, setInvalid] = useState<Field[]>([]);
  const [saved, setSaved] = useState(false);

  function save() {
    const name = draft.name.trim();
    const result = homeProfileSchema.safeParse({
      type,
      area: optionalNumber(draft.area),
      occupants: optionalNumber(draft.occupants),
      billingDay: optionalNumber(draft.billingDay),
    });
    const errors = fields.filter((field) =>
      field === 'name'
        ? name.length === 0
        : !result.success && result.error.issues.some((issue) => issue.path[0] === field),
    );
    setInvalid(errors);
    if (errors.length || !result.success) return;
    setSaved(false);
    update.mutate(
      {
        name,
        home_type: result.data.type,
        floor_area_m2: result.data.area?.toString() ?? null,
        occupants: result.data.occupants,
        billing_cycle_day: result.data.billingDay,
      },
      {
        onSuccess: (updated) => {
          setHome(updated);
          setDraft({ ...draft, name: updated.name });
          setSaved(true);
        },
      },
    );
  }

  return (
    <Card>
      <Text size="xs" className="text-primary-strong uppercase">
        {t('household.profile')}
      </Text>
      {fields.map((field) => (
        <View key={field} className="gap-1">
          <Text size="sm">{t(`household.${field}`)}</Text>
          <Input isInvalid={invalid.includes(field)}>
            <InputField
              aria-label={t(`household.${field}`)}
              value={draft[field]}
              inputMode={field === 'name' ? 'text' : field === 'area' ? 'decimal' : 'numeric'}
              maxLength={field === 'name' ? 255 : 8}
              onChangeText={(value) => {
                setInvalid(invalid.filter((item) => item !== field));
                setDraft({ ...draft, [field]: value });
                setSaved(false);
              }}
            />
          </Input>
          {invalid.includes(field) && (
            <SettingsError>{t(`household.invalid.${field}`)}</SettingsError>
          )}
        </View>
      ))}
      <SettingsRow label={t('household.type')} onPress={() => setPickingType(true)}>
        <Text size="sm" className="text-muted-foreground">
          {t(`household.${type ?? 'unset'}`)}
        </Text>
      </SettingsRow>
      <SettingsRow label={t('household.province')} onPress={openProvince}>
        <Text size="sm" className="text-muted-foreground">
          {provinces?.find((p) => p.code === home.province)?.name ?? t('household.unset')}
        </Text>
      </SettingsRow>
      {saved && <SettingsStatus>{t('household.saved')}</SettingsStatus>}
      {update.isError && <SettingsError>{errorText(update.error)}</SettingsError>}
      <Button onPress={save} isDisabled={update.isPending}>
        <ButtonText>{t('settingsHub.save')}</ButtonText>
      </Button>
      {pickingType && (
        <SettingsSheet title={t('household.type')} onClose={() => setPickingType(false)}>
          {[null, ...homeTypes].map((option) => (
            <ActionsheetItem
              key={option ?? 'unset'}
              onPress={() => {
                setType(option);
                setPickingType(false);
                setSaved(false);
              }}
            >
              <ActionsheetItemText>{t(`household.${option ?? 'unset'}`)}</ActionsheetItemText>
            </ActionsheetItem>
          ))}
        </SettingsSheet>
      )}
    </Card>
  );
}
