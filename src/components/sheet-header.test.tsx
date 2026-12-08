import { fireEvent, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';

import { SheetHeader } from './sheet-header';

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
