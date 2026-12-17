import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { Widget } from '@/features/copilot/schemas';
import { useLocale } from '@/i18n/use-locale';

import { QueryChart } from './widget-charts';
import { CompareWidget } from './compare-widget';
import { DevicesWidget } from './devices-widget';
import { ForecastWidget } from './forecast-widget';
import { LinksWidget } from './links-widget';
import { PeersWidget } from './peers-widget';
import { PlanProgressWidget } from './plan-progress-widget';
import { PlanWidget } from './plan-widget';
import { StandbyWidget } from './standby-widget';
import { WatchWidget } from './watch-widget';
import { WeatherWidget } from './weather-widget';

export function WidgetView({
  widget,
  ended = false,
  daily = false,
}: {
  widget: Widget;
  ended?: boolean;
  daily?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const label = t(`wappi.reply.${widget.kind}`);
  let content: ReactNode;

  switch (widget.kind) {
    case 'devices':
      content = <DevicesWidget widget={widget} label={label} />;
      break;
    case 'compare':
      content = <CompareWidget widget={widget} label={label} />;
      break;
    case 'forecast':
      content = <ForecastWidget widget={widget} />;
      break;
    case 'weather':
      content = <WeatherWidget widget={widget} />;
      break;
    case 'plan':
      content = <PlanWidget widget={widget} />;
      break;
    case 'plan_progress':
      content = <PlanProgressWidget widget={widget} />;
      break;
    case 'peers':
      content = <PeersWidget widget={widget} label={label} />;
      break;
    case 'standby':
      content = <StandbyWidget widget={widget} label={label} daily={daily} />;
      break;
    case 'watch':
      content = <WatchWidget widget={widget} daily={daily} ended={ended} />;
      break;
    case 'chart':
      content = <QueryChart widget={widget} label={label} locale={locale} />;
      break;
    case 'links':
      content = <LinksWidget widget={widget} />;
      break;
  }

  return (
    <View className="bg-muted gap-2 rounded-2xl p-3" testID={`widget-${widget.kind}`}>
      <Text bold>{label}</Text>
      {content}
    </View>
  );
}
