import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetItem,
  ActionsheetItemText,
} from '@/components/ui/actionsheet';

test('renders a 56 dp action and dismisses through the backdrop', async () => {
  const onClose = jest.fn();
  const onPick = jest.fn();
  await render(
    <OverlayProvider>
      <Actionsheet isOpen onClose={onClose}>
        <ActionsheetBackdrop testID="backdrop" />
        <ActionsheetContent>
          <ActionsheetItem onPress={onPick}>
            <ActionsheetItemText>Pick a date</ActionsheetItemText>
          </ActionsheetItem>
        </ActionsheetContent>
      </Actionsheet>
    </OverlayProvider>,
  );

  const item = await screen.findByRole('button', { name: 'Pick a date' });
  expect(item.props.className.split(' ')).toContain('min-h-14');
  await fireEvent.press(item);
  expect(onPick).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
