import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { BottomSheet } from '@/components/shared/bottom-sheet';

test('renders header, children, and wires close and confirm handlers', async () => {
  const onClose = jest.fn();
  const onConfirm = jest.fn();
  await render(
    <GluestackUIProvider>
      <BottomSheet
        open
        onClose={onClose}
        title="Options"
        closeLabel="Close"
        onConfirm={onConfirm}
        confirmLabel="Save"
      >
        <Text>Sheet body</Text>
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

test('supports separate onHeaderClose for multi-step sheets', async () => {
  const onClose = jest.fn();
  const onHeaderClose = jest.fn();
  await render(
    <GluestackUIProvider>
      <BottomSheet
        open
        onClose={onClose}
        onHeaderClose={onHeaderClose}
        title="Step 2"
        closeLabel="Back"
      >
        <Text>Details</Text>
      </BottomSheet>
    </GluestackUIProvider>,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(onHeaderClose).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
});
