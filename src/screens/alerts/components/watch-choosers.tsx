import { useTranslation } from 'react-i18next';

import { ListGroup } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { formatFigure } from '@/features/alerts/presentation';
import { RUN_MINUTES } from '@/features/alerts/templates';

import { useAddWatchFlow } from './add-watch-provider';

const endChoices = ['default', 'cycle', 'week', 'month'] as const;

export function DeviceChooser() {
  const { state, actions } = useAddWatchFlow();
  return (
    <ListGroup>
      {state.choices.map((item) => (
        <RadioRow
          key={item.id}
          title={item.name}
          selected={item.id === state.selectedDevice?.id}
          onPress={() => {
            actions.setDeviceId(item.id);
            actions.setChooser(null);
          }}
        />
      ))}
    </ListGroup>
  );
}

export function MinutesChooser() {
  const { state, actions, meta } = useAddWatchFlow();
  return (
    <ListGroup>
      {RUN_MINUTES.map((minutes) => (
        <RadioRow
          key={minutes}
          title={formatFigure(minutes, 'min', meta.locale)}
          selected={minutes === state.value}
          onPress={() => {
            actions.setValue(minutes);
            actions.setChooser(null);
          }}
        />
      ))}
    </ListGroup>
  );
}

export function EndsChooser() {
  const { t } = useTranslation();
  const { state, actions } = useAddWatchFlow();
  return (
    <ListGroup>
      {endChoices.map((item) => (
        <RadioRow
          key={item}
          title={t(`alerts.add.${item}`)}
          selected={item === state.ends}
          onPress={() => {
            actions.setEnds(item);
            actions.setChooser(null);
          }}
        />
      ))}
    </ListGroup>
  );
}
