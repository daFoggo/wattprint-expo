import { render, screen } from '@testing-library/react-native';

import { StackBar } from '@/components/charts/stack-bar';

test('uses segment values as flex weights and omits zero segments', async () => {
  await render(
    <StackBar
      accessibilityLabel="Usage by device"
      segments={[
        { key: 'ac', value: 70, tone: 'primary-strong' },
        { key: 'fridge', value: 30, tone: 'grid' },
        { key: 'washer', value: 0, tone: 'neutral' },
      ]}
    />,
  );
  expect(screen.getByRole('image', { name: 'Usage by device' })).toBeOnTheScreen();
  expect(screen.getByTestId('stack-segment-ac')).toHaveStyle({ flexGrow: 70 });
  expect(screen.getByTestId('stack-segment-fridge')).toHaveStyle({ flexGrow: 30 });
  expect(screen.queryByTestId('stack-segment-washer')).toBeNull();
});
