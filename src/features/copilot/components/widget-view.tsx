import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { Headline, HeadlineEm } from '@/components/headline';
import { Button, ButtonText } from '@/components/ui/button';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import type { Widget } from '@/features/copilot/schemas';
import { formatMoneyShort, formatNumber } from '@/lib/format';

import { Donut, UsagePlot } from './widget-charts';

function AmountBar({
  value,
  estimated,
  label,
}: {
  value: number;
  estimated: boolean;
  label: string;
}) {
  return estimated ? (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      className="bg-muted h-2 rounded-full"
    >
      <View
        className="border-primary-strong h-full border-2 border-dashed"
        style={{ width: `${value}%` }}
      />
    </View>
  ) : (
    <Progress value={value} accessibilityLabel={label}>
      <ProgressFilledTrack />
    </Progress>
  );
}

export function WidgetView({ widget }: { widget: Widget }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const title = t(`wappi.reply.${widget.kind}`);
  const money = (value: number) => formatMoneyShort(value, locale);
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const percent = (value: number) => formatNumber(value, locale, { style: 'percent' });
  const kwh = (value: number) => t('wappi.widget.kwh', { value: number(value) });
  const amount = (cost: number, estimated: boolean) => `${estimated ? '≈' : ''}${money(cost)}`;
  let content: ReactNode;

  switch (widget.kind) {
    case 'kpi':
      content = (
        <Headline>
          <HeadlineEm>
            {widget.metric === 'money' ? money(widget.value) : kwh(widget.value)}
          </HeadlineEm>
        </Headline>
      );
      break;
    case 'donut':
      content = (
        <Donut
          label={title}
          items={widget.rows.map(({ id, name, cost, estimated }) => ({
            key: id,
            label: id === 'other' ? t('wappi.widget.other') : name,
            value: amount(cost, estimated),
            amount: cost,
          }))}
        />
      );
      break;
    case 'area':
    case 'combo':
      content = (
        <UsagePlot
          points={widget.points}
          previous={widget.kind === 'combo' ? widget.previous : undefined}
          label={title}
        />
      );
      break;
    case 'devices':
    case 'table': {
      const [top] = widget.rows;
      const max = Math.max(1, ...widget.rows.map(({ cost }) => cost));
      content = (
        <>
          {widget.kind === 'devices' ? (
            <>
              <Headline>
                {top.name}: <HeadlineEm>{amount(top.cost, top.estimated)}</HeadlineEm>
              </Headline>
              <Text size="sm" className="text-muted-foreground">
                {t('wappi.widget.share', { value: percent(top.cost / widget.total) })}
              </Text>
            </>
          ) : null}
          <View className="gap-2">
            {widget.rows.map(({ id, name, cost, estimated }) => (
              <View key={id} className="gap-1">
                <View className="flex-row justify-between gap-2">
                  <Text size="sm" className="flex-1">
                    {name}
                  </Text>
                  <Text size="sm" bold>
                    {amount(cost, estimated)}
                  </Text>
                </View>
                {widget.kind === 'devices' ? (
                  <AmountBar
                    value={(100 * cost) / max}
                    estimated={estimated}
                    label={`${name}: ${amount(cost, estimated)}`}
                  />
                ) : null}
              </View>
            ))}
          </View>
        </>
      );
      break;
    }
    case 'forecast': {
      const date = new Intl.DateTimeFormat(locale, {
        month: 'numeric',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(widget.date));
      content = (
        <>
          <Headline>
            <HeadlineEm>≈ {money(widget.cost)}</HeadlineEm>
          </Headline>
          <Text>{t('wappi.widget.tier', { tier: widget.tier, date })}</Text>
        </>
      );
      break;
    }
    case 'compare': {
      const delta = (widget.current - widget.previous) / widget.previous;
      content = (
        <>
          <Headline>
            <HeadlineEm>{percent(delta)}</HeadlineEm> {t('wappi.widget.vsPrevious')}
          </Headline>
          <BarChart
            accessibilityLabel={`${kwh(widget.current)} / ${kwh(widget.previous)}`}
            bars={[
              { key: 'previous', value: widget.previous, label: t('wappi.widget.previous') },
              {
                key: 'current',
                value: widget.current,
                label: t('wappi.widget.current'),
                current: true,
              },
            ]}
          />
        </>
      );
      break;
    }
    case 'peers':
      content = (
        <>
          <Headline>
            <HeadlineEm>{percent(widget.deltaPct / 100)}</HeadlineEm>
          </Headline>
          <Text>{t('wappi.widget.group', { count: widget.groupSize })}</Text>
        </>
      );
      break;
    case 'plan':
      content = (
        <>
          <Headline>
            <HeadlineEm>{money(widget.saved)}</HeadlineEm> / {money(widget.target)}
          </Headline>
          <AmountBar
            value={Math.min(100, (100 * widget.saved) / widget.target)}
            estimated={false}
            label={title}
          />
        </>
      );
      break;
    case 'standby':
      content = (
        <Headline>
          <HeadlineEm>{kwh(widget.dailyKwh)}</HeadlineEm> {t('wappi.widget.perDay')}
        </Headline>
      );
      break;
    case 'watch':
      content = widget.items.map(({ id, label }) => <Text key={id}>{label}</Text>);
      break;
    case 'weather':
      content = (
        <>
          <Headline>
            <HeadlineEm>{number(widget.temp)}°C</HeadlineEm>
          </Headline>
          <Text>{t('wappi.widget.feels', { value: number(widget.feels) })}</Text>
        </>
      );
      break;
    case 'links': {
      // Deleted v1 detail routes point to their parent tab until the v2 screens are rebuilt.
      const linkHref: Record<(typeof widget.routes)[number], Href> = {
        '/bill': '/money',
        '/money': '/money',
        '/plan': '/money',
        '/alerts': '/money',
        '/stats': '/stats',
        '/stats/peers': '/stats',
        '/stats/standby': '/stats',
      };
      content = widget.routes.map((route) => (
        <Link key={route} href={linkHref[route]} asChild>
          <Button variant="outline">
            <ButtonText>{t(`wappi.links.${route.slice(1).replaceAll('/', '_')}`)}</ButtonText>
          </Button>
        </Link>
      ));
      break;
    }
  }

  return (
    <View testID={`widget-${widget.kind}`} className="gap-2">
      {widget.kind !== 'devices' ? (
        <Text size="sm" className="text-muted-foreground">
          {title}
        </Text>
      ) : null}
      {content}
    </View>
  );
}
