import { fireEvent, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { RadioRow } from '@/components/shared/radio-row';

const renderRow = (props: React.ComponentProps<typeof RadioRow>) =>
  render(
    <GluestackUIProvider>
      <RadioRow {...props} />
    </GluestackUIProvider>,
  );

test('renders title, optional subtitle, tall row sizing, and calls onPress', async () => {
  const onPress = jest.fn();
  await renderRow({
    title: 'Summary',
    subtitle: 'Daily and per-device totals',
    selected: false,
    onPress,
  });

  const row = screen.getByRole('radio', { checked: false });
  expect(row.props.className.split(/\s+/)).toContain('min-h-16');
  expect(screen.getByText('Summary')).toBeOnTheScreen();
  expect(screen.getByText('Daily and per-device totals')).toBeOnTheScreen();

  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('marks selected state with checked radio role and filled indicator', async () => {
  await renderRow({
    title: 'Detailed',
    selected: true,
    onPress: jest.fn(),
  });

  expect(screen.getByRole('radio', { checked: true })).toBeOnTheScreen();
  const indicator = screen.getByTestId('radio-row-indicator', { includeHiddenElements: true });
  expect(indicator.props.className.split(/\s+/)).toContain('bg-primary-strong');
});

test('disabled RadioRow applies opacity-40, sets disabled state, and blocks press', async () => {
  const onPress = jest.fn();
  await renderRow({
    title: 'Detailed',
    selected: false,
    disabled: true,
    onPress,
  });

  const row = screen.getByRole('radio', { name: /Detailed/ });
  expect(row.props.accessibilityState).toMatchObject({ checked: false, disabled: true });
  expect(row.props.className.split(/\s+/)).toContain('opacity-40');
  await fireEvent.press(row);
  expect(onPress).not.toHaveBeenCalled();
});
