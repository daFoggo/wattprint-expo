import { useTranslation } from 'react-i18next';

import { ListGroup } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { formatFigure, type WatchEnd } from '@/features/alerts/presentation';
import { RUN_MINUTES } from '@/features/alerts/templates';
import type { Device } from '@/features/devices/schemas';
type Props = {
  chooser: 'device' | 'minutes' | 'ends';
  choices: readonly Device[];
  selectedDevice?: Device;
  value: number;
  ends: WatchEnd;
  locale: string;
  setDeviceId: (id: string) => void;
  setValue: (value: number) => void;
  setEnds: (ends: WatchEnd) => void;
  onClose: () => void;
};
const endChoices = ['default', 'cycle', 'week', 'month'] as const;

export function WatchChooser({
  chooser,
  choices,
  selectedDevice,
  value,
  ends,
  locale,
  setDeviceId,
  setValue,
  setEnds,
  onClose,
}: Props) {
  const { t } = useTranslation();
  return chooser === 'device' ? (
    <ListGroup>
      {choices.map((item) => (
        <RadioRow
          key={item.id}
          title={item.name}
          selected={item.id === selectedDevice?.id}
          onPress={() => {
            setDeviceId(item.id);
            onClose();
          }}
        />
      ))}
    </ListGroup>
  ) : chooser === 'minutes' ? (
    <ListGroup>
      {RUN_MINUTES.map((minutes) => (
        <RadioRow
          key={minutes}
          title={formatFigure(minutes, 'min', locale)}
          selected={minutes === value}
          onPress={() => {
            setValue(minutes);
            onClose();
          }}
        />
      ))}
    </ListGroup>
  ) : (
    <ListGroup>
      {endChoices.map((item) => (
        <RadioRow
          key={item}
          title={t(`alerts.add.${item}`)}
          selected={item === ends}
          onPress={() => {
            setEnds(item);
            onClose();
          }}
        />
      ))}
    </ListGroup>
  );
}
