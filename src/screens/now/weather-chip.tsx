import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ListGroup, ListRow } from '@/components/list-group';
import { SheetHeader } from '@/components/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import type { Weather } from '@/features/weather/schemas';
import { formatNumber, formatVnDayLabel } from '@/lib/format';

export function WeatherChip({ weather }: { weather: Weather }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [open, setOpen] = useState(false);
  const temp = (temperature: number) =>
    formatNumber(temperature, locale, { maximumFractionDigits: 0 });
  const next = weather.next.filter(({ at }) => at <= weather.observedAt + 12 * 3_600_000);
  return (
    <>
      <Button variant="secondary" onPress={() => setOpen(true)}>
        <ButtonText>
          {t('now.weatherNow', {
            temp: temp(weather.temperature),
            description: weather.description,
          })}
        </ButtonText>
      </Button>
      <Actionsheet isOpen={open} onClose={() => setOpen(false)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <SheetHeader
            title={t('now.weather')}
            closeLabel={t('plan.close')}
            onClose={() => setOpen(false)}
          />
          <ActionsheetScrollView className="w-full" contentContainerClassName="px-4 pb-6">
            {next.length ? (
              <ListGroup>
                {next.map((slot) => (
                  <ListRow
                    key={slot.at}
                    title={formatVnDayLabel(slot.at, locale, {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                    subtitle={t('now.rain', {
                      percent: formatNumber(slot.rainChance, locale, { style: 'percent' }),
                    })}
                    value={t('now.temperature', { temp: temp(slot.temperature) })}
                  />
                ))}
              </ListGroup>
            ) : (
              <EmptyState title={t('now.noWeatherAhead')} />
            )}
          </ActionsheetScrollView>
        </ActionsheetContent>
      </Actionsheet>
    </>
  );
}
