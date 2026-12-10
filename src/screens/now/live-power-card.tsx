import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ListGroup, ListRow } from '@/components/list-group';
import { Legend, StackBar, type Tone } from '@/components/stack-bar';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import { formatNumber } from '@/lib/format';

const TONES = ['primary-strong', 'primary', 'grid'] as const;

export function LivePowerCard({ devices, daily }: { devices: Device[]; daily: boolean }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const kwh = (value: number) =>
    t('plan.kwh', { kwh: formatNumber(value, locale, { maximumFractionDigits: 1 }) });
  const watts = (value: number) =>
    t('now.watts', { value: formatNumber(value, locale, { maximumFractionDigits: 0 }) });
  const goTo = (id: string) => router.push({ pathname: '/devices/[id]', params: { id } });
  const ranked = devices
    .filter(({ todayKwh }) => todayKwh > 0)
    .sort((a, b) => b.todayKwh - a.todayKwh);
  const rest = ranked.slice(3);
  const slices = ranked.slice(0, 3).map((device, index) => ({
    key: device.id,
    label: device.name,
    kwh: device.todayKwh,
    tone: TONES[index] as Tone,
    onPress: () => goTo(device.id),
  }));
  const segments = rest.length
    ? [
        ...slices,
        {
          key: 'other-devices',
          label: t('now.otherDevices', { count: rest.length }),
          kwh: rest.reduce((sum, device) => sum + device.todayKwh, 0),
          tone: 'neutral' as const,
          onPress: () => router.push('/devices'),
        },
      ]
    : slices;
  const visible = segments.filter(({ kwh }) => Math.round(kwh * 10) > 0);
  const running = daily
    ? []
    : devices
        .filter((device) => device.on === true && device.watts !== null)
        .sort((a, b) => (b.watts ?? 0) - (a.watts ?? 0));
  return (
    <Card>
      <Text size="lg" bold accessibilityRole="header">
        {t('now.share')}
      </Text>
      {visible.length ? (
        <>
          <StackBar
            accessibilityLabel={t('now.share')}
            segments={visible.map(({ kwh, ...slice }) => ({ ...slice, value: kwh }))}
          />
          <Legend
            items={visible.map(({ kwh: value, ...slice }) => ({ ...slice, value: kwh(value) }))}
          />
        </>
      ) : (
        <Text size="sm" className="text-muted-foreground">
          {t('now.noDevices')}
        </Text>
      )}
      {running.length ? (
        <ListGroup>
          <ListRow
            title={t('now.running')}
            value={watts(running.reduce((sum, device) => sum + (device.watts ?? 0), 0))}
            onPress={() => router.push('/devices')}
          />
        </ListGroup>
      ) : null}
    </Card>
  );
}
