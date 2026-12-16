import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { setDeviceEvent } from '@/features/alerts/api';
import type { Device } from '@/features/devices/schemas';
import type { Home } from '@/features/household/schemas';
import { i18n } from '@/i18n';
import { DeviceAlertOptions } from '@/screens/devices/components/device-alert-options';
import { renderWithProviders } from '@/test/render';

jest.mock('@/features/alerts/api', () => ({ setDeviceEvent: jest.fn() }));

const saveMock = jest.mocked(setDeviceEvent);

test('a tap shows at once and the other switch stays usable while it saves', async () => {
  let finish!: () => void;
  saveMock.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)));
  saveMock.mockImplementation(() => new Promise(() => {}));
  await renderWithProviders(
    <DeviceAlertOptions
      home={{ id: 'home', detail: 'hourly' } as Home}
      device={{ id: 'ac', name: 'AC' } as Device}
      watches={[]}
      onClose={jest.fn()}
      onAdd={jest.fn()}
    />,
  );
  const on = () => screen.getByRole('switch', { name: i18n.t('alerts.device.on') });
  const off = () => screen.getByRole('switch', { name: i18n.t('alerts.device.off') });

  await fireEvent.press(on());
  await waitFor(() => expect(on().props.accessibilityState.checked).toBe(true));
  expect(off().props.accessibilityState.disabled).toBe(false);
  await fireEvent.press(off());
  await fireEvent.press(on());
  await waitFor(() => expect(on().props.accessibilityState.checked).toBe(false));
  await act(async () => finish());
  await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(2));
  expect(off().props.accessibilityState.checked).toBe(true);
});
