import { fireEvent, render, screen } from '@testing-library/react-native';

import { SegmentedControl } from '@/components/shared/segmented-control';

test('marks the controlled value as selected and reports the pressed tab', async () => {
  const onChange = jest.fn();
  await render(
    <SegmentedControl
      value="day"
      options={[
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
      ]}
      onChange={onChange}
    />,
  );
  expect(screen.getByTestId('segmented-control').props.accessibilityRole).toBe('tablist');
  expect(screen.getByRole('tab', { name: 'Day', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('tab', { name: 'Week', selected: false }));
  expect(onChange).toHaveBeenCalledWith('week');
});
