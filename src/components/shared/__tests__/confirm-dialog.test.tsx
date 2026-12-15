import { fireEvent, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';

const renderDialog = (props: React.ComponentProps<typeof ConfirmDialog>) =>
  render(
    <GluestackUIProvider>
      <ConfirmDialog {...props} />
    </GluestackUIProvider>,
  );

test('renders title, body, and invokes onConfirm and onCancel', async () => {
  const onConfirm = jest.fn();
  const onCancel = jest.fn();
  await renderDialog({
    open: true,
    title: 'Rotate invite code?',
    body: 'Old codes will stop working.',
    confirmLabel: 'Rotate',
    cancelLabel: 'Cancel',
    tone: 'default',
    onConfirm,
    onCancel,
  });

  expect(await screen.findByRole('header')).toHaveTextContent('Rotate invite code?');
  expect(screen.getByText('Old codes will stop working.')).toBeOnTheScreen();

  const confirmBtn = screen.getByRole('button', { name: 'Rotate' });
  expect(confirmBtn.props.className.split(/\s+/)).toContain('bg-primary-strong');

  await fireEvent.press(confirmBtn);
  expect(onConfirm).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(onCancel).toHaveBeenCalledTimes(1);
});

test('uses destructive confirm button when tone is danger', async () => {
  await renderDialog({
    open: true,
    title: 'Leave this home?',
    body: 'You will no longer see data for this home.',
    confirmLabel: 'Leave home',
    cancelLabel: 'Cancel',
    tone: 'danger',
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
  });

  const confirmBtn = await screen.findByRole('button', { name: 'Leave home' });
  expect(confirmBtn.props.className.split(/\s+/)).toContain('bg-destructive');
});

test('disables confirm button while busy', async () => {
  const onConfirm = jest.fn();
  await renderDialog({
    open: true,
    title: 'Delete account?',
    body: 'This cannot be undone.',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel',
    tone: 'danger',
    onConfirm,
    onCancel: jest.fn(),
    busy: true,
  });

  const confirmBtn = await screen.findByRole('button', { name: 'Delete', disabled: true });
  expect(confirmBtn.props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(confirmBtn);
  expect(onConfirm).not.toHaveBeenCalled();
});

test('renders nothing when open is false', async () => {
  await renderDialog({
    open: false,
    title: 'Hidden dialog',
    body: 'Should not appear.',
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
    tone: 'default',
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
  });

  expect(screen.queryByText('Hidden dialog')).toBeNull();
});
