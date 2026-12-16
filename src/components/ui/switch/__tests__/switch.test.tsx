import { fireEvent, render, screen } from '@testing-library/react-native';

import { Switch } from '@/components/ui/switch';

test('Switch draws the design track and thumb, and reports the flipped value', async () => {
  const onValueChange = jest.fn();
  await render(<Switch testID="switch" value={false} onValueChange={onValueChange} />);
  const control = screen.getByTestId('switch');
  expect(control.props.className).toContain('bg-input');
  expect(control.props.className).toContain('w-[52px]');
  expect(control.props.accessibilityState.checked).toBe(false);
  expect(screen.getByTestId('switch-thumb').props.className).toContain('size-6');
  await fireEvent.press(control);
  expect(onValueChange).toHaveBeenCalledWith(true);
});
