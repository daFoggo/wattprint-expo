import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetConfirmAction,
  BottomSheetHeader,
  BottomSheetScrollBody,
} from '@/components/shared/bottom-sheet';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';

test('renders compound header, body, and wires close via context and confirm action', async () => {
  const onClose = jest.fn();
  const onConfirm = jest.fn();
  await render(
    <GluestackUIProvider>
      <BottomSheet open onClose={onClose}>
        <BottomSheetHeader
          title="Options"
          closeLabel="Close"
          trailing={<BottomSheetConfirmAction onPress={onConfirm} label="Save" />}
        />
        <BottomSheetBody>
          <Text>Sheet body</Text>
        </BottomSheetBody>
      </BottomSheet>
    </GluestackUIProvider>,
  );

  expect(screen.getByRole('header', { name: 'Options' })).toBeOnTheScreen();
  expect(screen.getByText('Sheet body')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('supports explicit onClose override and back icon on BottomSheetHeader for multi-step sheets', async () => {
  const onClose = jest.fn();
  const onStepBack = jest.fn();
  const view = (leadingIcon?: 'close' | 'back') => (
    <GluestackUIProvider>
      <BottomSheet open onClose={onClose}>
        <BottomSheetHeader
          title="Step 2"
          closeLabel="Back"
          leadingIcon={leadingIcon}
          onClose={onStepBack}
        />
        <BottomSheetScrollBody>
          <Text>Details</Text>
        </BottomSheetScrollBody>
      </BottomSheet>
    </GluestackUIProvider>
  );
  const { rerender } = await render(view());
  const closeTree = JSON.stringify(screen.toJSON());
  expect(closeTree).toContain('M18 6L6 18');
  expect(closeTree).not.toContain('M15 18L9 12L15 6');

  await rerender(view('back'));
  const backTree = JSON.stringify(screen.toJSON());
  expect(backTree).toContain('M15 18L9 12L15 6');
  expect(backTree).not.toContain('M18 6L6 18');

  expect(screen.getByTestId('sheet-header-spacer')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(onStepBack).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
});

test('renders disabled busy button on BottomSheetConfirmAction when busy', async () => {
  await render(
    <GluestackUIProvider>
      <BottomSheet open onClose={jest.fn()}>
        <BottomSheetHeader
          title="Edit"
          closeLabel="Close"
          trailing={<BottomSheetConfirmAction onPress={jest.fn()} label="Saving" busy />}
        />
      </BottomSheet>
    </GluestackUIProvider>,
  );

  const busyBtn = screen.getByRole('button', { name: 'Saving' });
  expect(busyBtn.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
});

test('throws when BottomSheetHeader is rendered outside BottomSheet', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(
      <GluestackUIProvider>
        <BottomSheetHeader title="Orphan" closeLabel="Close" />
      </GluestackUIProvider>,
    ),
  ).rejects.toThrow(/BottomSheet/);
  spy.mockRestore();
});
