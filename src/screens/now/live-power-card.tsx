import { useTranslation } from 'react-i18next';

import { EyebrowCard } from '@/components/eyebrow-card';
import { Legend, StackBar } from '@/components/stack-bar';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import { formatNumber } from '@/lib/format';

export function LivePowerCard({ devices }: { devices: Device[] }) {
  const { t, i18n } = useTranslation();
  const formatWatts = (value: number) =>
    t('now.watts', {
      value: formatNumber(value, i18n.resolvedLanguage ?? i18n.language, {
        maximumFractionDigits: 0,
      }),
    });
  const running = devices
    .flatMap(({ id, name, on, watts }) =>
      on === true && watts !== null ? [{ id, name, watts }] : [],
    )
    .sort((a, b) => b.watts - a.watts);
  const [largest, ...others] = running;
  if (!largest) return null;

  const otherWatts = others.reduce((sum, device) => sum + device.watts, 0);
  const total = formatWatts(largest.watts + otherWatts);
  return (
    <EyebrowCard eyebrow={t('now.running')} href="/devices">
      <Text size="2xl" bold className="tabular-nums">
        {total}
      </Text>
      <StackBar
        segments={running.map(({ id, watts }, index) => ({
          key: id,
          value: watts,
          tone: index === 0 ? 'primary-strong' : 'neutral',
        }))}
        accessibilityLabel={t('now.powerChart')}
      />
      <Legend
        items={[
          {
            key: `device-${largest.id}`,
            label: largest.name,
            value: formatWatts(largest.watts),
            tone: 'primary-strong',
          },
          ...(others.length > 0
            ? [
                {
                  key: 'others',
                  label: t('now.otherDevices', { count: others.length }),
                  value: formatWatts(otherWatts),
                  tone: 'neutral' as const,
                },
              ]
            : []),
        ]}
      />
    </EyebrowCard>
  );
}
