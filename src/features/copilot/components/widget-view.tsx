import { useMappingHelper } from '@shopify/flash-list';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/charts/bar-chart';
import { LineChart } from '@/components/charts/line-chart';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';

import { formatWatchUntil } from '@/features/copilot/chart';
import type { Widget } from '@/features/copilot/schemas';
import { widgetHref } from '@/features/copilot/widget-links';

import { Donut, QueryChart, type DonutItem } from './widget-charts';

const ends = (labels: string[]) =>
  labels.length > 1 ? [labels[0], labels[labels.length - 1]] : labels;

const isUnassigned = (label: string) => label === 'Khác' || label === 'Other';

export function WidgetView({
  widget,
  ended,
  daily,
}: {
  widget: Widget;
  ended?: boolean;
  daily?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { getMappingKey } = useMappingHelper();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const label = t(`wappi.reply.${widget.kind}`);
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const energy = (value: number) => t('wappi.widget.kwh', { value: number(value) });
  const money = (value: number) => formatCurrency(value, locale, 'VND');
  const [showRest, setShowRest] = useState(false);
  let content: ReactNode;

  switch (widget.kind) {
    case 'devices': {
      const ranked = widget.slices
        .filter((slice) => slice.value > 0 && !isUnassigned(slice.label))
        .sort((a, b) => b.value - a.value);
      const rest = ranked.slice(3);
      const items: DonutItem[] = ranked.slice(0, 3).map((slice) => ({
        key: slice.id,
        label: slice.label,
        value: energy(slice.value),
        amount: slice.value,
      }));
      if (rest.length > 0) {
        const amount = rest.reduce((sum, slice) => sum + slice.value, 0);
        items.push({
          key: 'other-devices',
          label: t('wappi.widget.otherDevices', { count: rest.length }),
          value: energy(amount),
          amount,
          tone: 'neutral',
        });
      }
      for (const slice of widget.slices.filter(
        (slice) => slice.value > 0 && isUnassigned(slice.label),
      )) {
        items.push({
          key: slice.id,
          label: slice.label,
          value: energy(slice.value),
          amount: slice.value,
          tone: 'warning',
        });
      }
      content = (
        <>
          <Donut label={label} items={items} />
          {rest.length > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              className="self-start"
              accessibilityState={{ expanded: showRest }}
              onPress={() => setShowRest((open) => !open)}
            >
              <ButtonText>
                {showRest
                  ? t('wappi.widget.hideOtherDevices')
                  : t('wappi.widget.showOtherDevices', { count: rest.length })}
              </ButtonText>
            </Button>
          ) : null}
          {showRest
            ? rest.map((slice, index) => (
                <View
                  key={getMappingKey(slice.id, index)}
                  className="flex-row justify-between gap-2"
                >
                  <Text size="sm">{slice.label}</Text>
                  <Text size="sm">{energy(slice.value)}</Text>
                </View>
              ))
            : null}
        </>
      );
      break;
    }
    case 'compare':
      content = (
        <>
          <Text size="sm">{t(`wappi.widget.comparison.${widget.period}`)}</Text>
          <LineChart
            accessibilityLabel={label}
            series={widget.data.map((row) => row.current)}
            comparison={{ values: widget.data.map((row) => row.previous), style: 'dashed' }}
            xLabels={ends(widget.data.map((row) => row.key)).map((key) =>
              Number.isNaN(Date.parse(key)) ? key : formatVnDayLabel(key, locale),
            )}
            formatY={energy}
          />
        </>
      );
      break;
    case 'forecast':
      content = (
        <>
          <Text size="lg" bold>
            ≈{money(widget.vnd)}
          </Text>
          <Text>≈{energy(widget.kwh)}</Text>
          {widget.limit !== null ? (
            <>
              <BarChart
                accessibilityLabel={t('wappi.widget.tierLimit', { value: energy(widget.limit) })}
                bars={[
                  { key: 'used', value: widget.used },
                  { key: 'forecast', value: widget.kwh, projected: true },
                ]}
                target={widget.limit}
                variant="actual"
              />
              <Text size="sm">{t('wappi.widget.tierLimit', { value: energy(widget.limit) })}</Text>
            </>
          ) : null}
        </>
      );
      break;
    case 'weather':
      content = (
        <>
          <Text size="lg" bold>
            {number(widget.temp)} °C
          </Text>
          <Text>{t('wappi.widget.feels', { value: number(widget.feels) })}</Text>
          <Text>{t('wappi.widget.humidity', { value: number(widget.humidity) })}</Text>
        </>
      );
      break;
    case 'plan':
      content = (
        <>
          <Text size="lg" bold>
            ≈{energy(widget.kwh)} · {money(widget.vnd)}
          </Text>
          {widget.actions.map(({ id, key, device, params, kwh }, index) => (
            <Text key={getMappingKey(id, index)}>
              {t('wappi.widget.planAction', { device, saving: energy(kwh) })}
              {i18n.exists(`wappi.advice.${key}`) ? ` · ${t(`wappi.advice.${key}`, params)}` : ''}
            </Text>
          ))}
          <Text size="sm" className="text-muted-foreground">
            {t('wappi.widget.planNote')}
          </Text>
          <Button
            size="sm"
            variant="outline"
            onPress={() =>
              router.push({
                pathname: '/plan/new',
                params: { add: widget.actions.map((action) => action.id) },
              })
            }
          >
            <ButtonText>{t('wappi.links.plan')}</ButtonText>
          </Button>
        </>
      );
      break;
    case 'peers':
      content = (
        <>
          <Text size="sm">
            {t('wappi.widget.peerGroup', {
              homes: number(widget.homes),
              days: number(widget.days),
            })}
          </Text>
          <Text>{t('wappi.widget.you', { value: energy(widget.you) })}</Text>
          <Text>{t('wappi.widget.median', { value: energy(widget.median) })}</Text>
          <BarChart
            accessibilityLabel={label}
            variant="actual"
            bars={[
              { key: 'you', value: widget.you, label: t('wappi.widget.home') },
              { key: 'median', value: widget.median, label: t('wappi.widget.typical') },
            ]}
          />
          <Button size="sm" variant="outline" onPress={() => router.push('/stats/peers')}>
            <ButtonText>{t('wappi.links.peers')}</ButtonText>
          </Button>
        </>
      );
      break;
    case 'standby':
      content = (
        <>
          <Text size="lg" bold>
            ≈{energy(widget.kwh)}
          </Text>
          {widget.vnd !== null ? <Text>≈{money(widget.vnd)}</Text> : null}
          {!daily && widget.watts.length > 0 ? (
            <LineChart
              accessibilityLabel={label}
              series={widget.watts}
              formatY={(value) => `${number(value)} W`}
            />
          ) : null}
          <Button size="sm" variant="outline" onPress={() => router.push('/stats/standby')}>
            <ButtonText>{t('wappi.links.standby')}</ButtonText>
          </Button>
        </>
      );
      break;
    case 'watch': {
      const live = !ended;
      const unit = widget.unit.toLowerCase();
      const figure = (value: number) =>
        unit === 'vnd'
          ? money(value)
          : unit === 'kwh'
            ? energy(value)
            : `${number(value)} ${unit === 'w' ? 'W' : widget.unit}`;
      // Daily-detail homes have no live power reading to compare a W threshold against.
      const showValue = !daily || unit !== 'w';
      const until = formatWatchUntil(widget.ends_at, locale);
      content = (
        <>
          <View className="flex-row flex-wrap items-center gap-2">
            <Text bold>{widget.label}</Text>
            <Badge variant={live ? 'success' : 'warning'}>
              <BadgeText>{t(live ? 'wappi.widget.active' : 'wappi.widget.ended')}</BadgeText>
            </Badge>
          </View>
          {showValue ? (
            <Text>{t(`wappi.widget.${widget.op}`, { value: figure(widget.threshold) })}</Text>
          ) : null}
          {showValue && widget.value !== null ? (
            <Text>{t('wappi.widget.watchValue', { value: figure(widget.value) })}</Text>
          ) : null}
          {live ? <Text size="sm">{t('wappi.widget.until', { date: until })}</Text> : null}
          {live ? (
            <Button
              size="sm"
              variant="outline"
              onPress={() => router.push({ pathname: '/alerts', params: { watch: widget.id } })}
            >
              <ButtonText>{t('wappi.links.alerts')}</ButtonText>
            </Button>
          ) : null}
        </>
      );
      break;
    }
    case 'chart':
      content = <QueryChart widget={widget} label={label} locale={locale} />;
      break;
    case 'links':
      content = (
        <View className="flex-row flex-wrap gap-2">
          {widget.links.map(({ key, href }, index) => {
            const path = widgetHref(href);
            if (!path) return null;
            return (
              <Button
                key={getMappingKey(href, index)}
                size="sm"
                variant="outline"
                onPress={() => router.push(path)}
              >
                <ButtonText>{t(`wappi.links.${key}`)}</ButtonText>
              </Button>
            );
          })}
        </View>
      );
      break;
  }

  return (
    <View className="bg-muted gap-2 rounded-2xl p-3" testID={`widget-${widget.kind}`}>
      <Text bold>{label}</Text>
      {content}
    </View>
  );
}
