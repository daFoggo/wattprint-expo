import { fireEvent, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { SheetHeader } from '@/components/shared/sheet-header';

const renderHeader = (props: React.ComponentProps<typeof SheetHeader>) =>
  render(
    <GluestackUIProvider>
      <SheetHeader {...props} />
    </GluestackUIProvider>,
  );

test('renders title as header, close button, and confirm button when onConfirm is provided', async () => {
  const onClose = jest.fn();
  const onConfirm = jest.fn();
  await renderHeader({
    title: 'Edit home',
    onClose,
    closeLabel: 'Close',
    onConfirm,
    confirmLabel: 'Save',
  });

  expect(screen.getByRole('header')).toHaveTextContent('Edit home');

  const closeBtn = screen.getByRole('button', { name: 'Close' });
  const confirmBtn = screen.getByRole('button', { name: 'Save' });

  await fireEvent.press(closeBtn);
  expect(onClose).toHaveBeenCalledTimes(1);

  await fireEvent.press(confirmBtn);
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('renders an empty 40 dp spacer instead of confirm button when onConfirm is undefined', async () => {
  await renderHeader({
    title: 'Choose demo home',
    onClose: jest.fn(),
    closeLabel: 'Close',
    confirmLabel: 'Save',
  });

  expect(screen.getByRole('button', { name: 'Close' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  const spacer = screen.getByTestId('sheet-header-spacer');
  expect(spacer.props.className.split(' ')).toContain('w-10');
});

test('renders a custom trailing node when provided and exposes a disabled button when busy', async () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const { rerender } = await renderHeader({
    title: 'Details',
    onClose: jest.fn(),
    closeLabel: 'Close',
    trailing: <Text>Custom</Text>,
  });
  expect(screen.getByText('Custom')).toBeOnTheScreen();
  expect(screen.queryByTestId('sheet-header-spacer')).toBeNull();

  await rerender(
    <GluestackUIProvider>
      <SheetHeader
        title="Details"
        onClose={jest.fn()}
        closeLabel="Close"
        confirmLabel="Saving"
        busy
      />
    </GluestackUIProvider>,
  );
  const busyBtn = screen.getByRole('button', { name: 'Saving' });
  expect(busyBtn.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
});
