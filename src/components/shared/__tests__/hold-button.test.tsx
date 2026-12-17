import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { HoldButton } from '@/components/shared/hold-button';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const show = async (props: Partial<React.ComponentProps<typeof HoldButton>> = {}) => {
  const onConfirm = jest.fn();
  await render(
    <HoldButton
      label="Hold to stop"
      holdingLabel="Keep holding"
      onConfirm={onConfirm}
      {...props}
    />,
  );
  return { onConfirm, button: screen.getByRole('button', { name: 'Hold to stop' }) };
};

test('a tap does nothing', async () => {
  const { onConfirm, button } = await show();
  await fireEvent.press(button);
  await act(async () => jest.advanceTimersByTime(5000));
  expect(onConfirm).not.toHaveBeenCalled();
});

test('confirms once after the full hold, and says to keep holding meanwhile', async () => {
  const { onConfirm, button } = await show({ holdMs: 1000 });
  await fireEvent(button, 'pressIn');
  expect(screen.getByText('Keep holding')).toBeTruthy();
  await act(async () => jest.advanceTimersByTime(999));
  expect(onConfirm).not.toHaveBeenCalled();
  await act(async () => jest.advanceTimersByTime(1));
  await fireEvent(button, 'pressOut');
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('letting go early cancels the hold', async () => {
  const { onConfirm, button } = await show({ holdMs: 1000 });
  await fireEvent(button, 'pressIn');
  await act(async () => jest.advanceTimersByTime(600));
  await fireEvent(button, 'pressOut');
  await act(async () => jest.advanceTimersByTime(2000));
  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.getByText('Hold to stop')).toBeTruthy();
});

test('a disabled or busy button cannot be held', async () => {
  const { onConfirm, button } = await show({ isDisabled: true, holdMs: 100 });
  await fireEvent(button, 'pressIn');
  await act(async () => jest.advanceTimersByTime(500));
  expect(onConfirm).not.toHaveBeenCalled();
});

test('a screen reader can activate it by its accessibility action', async () => {
  const { onConfirm, button } = await show();
  await fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
