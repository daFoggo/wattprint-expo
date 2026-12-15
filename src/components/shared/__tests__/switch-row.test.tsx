import { fireEvent, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { SwitchRow } from '@/components/shared/switch-row';

const renderRow = (props: React.ComponentProps<typeof SwitchRow>) =>
  render(
    <GluestackUIProvider>
      <SwitchRow {...props} />
    </GluestackUIProvider>,
  );

test('renders tall row with linked label, switch role, and toggles value on press', async () => {
  const onValueChange = jest.fn();
  await renderRow({
    title: 'High usage alert',
    subtitle: 'Notify when approaching next tier',
    value: false,
    onValueChange,
  });

  const row = screen.getByRole('switch', {
    name: 'High usage alert, Notify when approaching next tier',
    checked: false,
  });
  expect(row.props.className.split(/\s+/)).toContain('min-h-16');

  await fireEvent.press(row);
  expect(onValueChange).toHaveBeenCalledWith(true);
});

test('exposes disabled state and does not invoke onValueChange when disabled', async () => {
  const onValueChange = jest.fn();
  await renderRow({
    title: 'Weekly digest',
    value: true,
    onValueChange,
    disabled: true,
  });

  const row = screen.getByRole('switch', {
    name: 'Weekly digest',
    checked: true,
    disabled: true,
  });
  expect(row.props.className.split(/\s+/)).toContain('opacity-40');

  await fireEvent.press(row);
  expect(onValueChange).not.toHaveBeenCalled();
});
