import { useTranslation } from 'react-i18next';

import { SegmentedControl } from '@/components/shared/segmented-control';
import { NumberStepper } from '@/components/shared/number-stepper';
import { alwaysOnPresets, alwaysOnSteps, stepperToCut } from '@/features/plan/math';
import { formatNumber } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

export function StandbyCutPicker({
  watts,
  load,
  steps,
  onChange,
}: {
  watts: number;
  load: number;
  steps: NonNullable<ReturnType<typeof alwaysOnSteps>>;
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  return (
    <>
      <NumberStepper
        value={watts - steps.min}
        label={t('now.watts', { value: number(watts) })}
        step={5}
        decreaseLabel={t('alerts.add.decrease')}
        increaseLabel={t('alerts.add.increase')}
        onChange={(value) => onChange(stepperToCut(steps, value))}
      />
      <SegmentedControl
        value={String(watts)}
        onChange={(value) => onChange(Number(value))}
        options={[...new Set([steps.value, ...alwaysOnPresets(load).map((p) => p.watts)])]
          .sort((a, b) => a - b)
          .map((value) => ({
            value: String(value),
            label: t('now.watts', { value: number(value) }),
          }))}
      />
    </>
  );
}
