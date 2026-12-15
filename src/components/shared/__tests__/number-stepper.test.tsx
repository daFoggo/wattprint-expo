import { fireEvent, render, screen } from '@testing-library/react-native';

import { NumberStepper } from '@/components/shared/number-stepper';

test('steps up and down with caller-supplied accessibility labels and clamps at zero', async () => {
  const onChange = jest.fn();
  const { rerender } = await render(
    <NumberStepper
      value={10}
      label="10 W"
      step={5}
      decreaseLabel="Decrease"
      increaseLabel="Increase"
      onChange={onChange}
    />,
  );

  expect(screen.getByText('10 W')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Decrease' }));
  expect(onChange).toHaveBeenCalledWith(5);

  await fireEvent.press(screen.getByRole('button', { name: 'Increase' }));
  expect(onChange).toHaveBeenCalledWith(15);

  onChange.mockClear();
  await rerender(
    <NumberStepper
      value={0}
      label="0 W"
      step={5}
      decreaseLabel="Decrease"
      increaseLabel="Increase"
      onChange={onChange}
    />,
  );
  const dec = screen.getByRole('button', { name: 'Decrease' });
  expect(dec).toBeDisabled();
});
