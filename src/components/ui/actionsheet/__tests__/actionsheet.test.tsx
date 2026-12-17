import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetItem,
  ActionsheetItemText,
} from '@/components/ui/actionsheet';

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  const builder = (name: string, calls: [string, unknown[]][] = []) => ({
    name,
    calls,
    duration: (ms: number) => builder(name, [...calls, ['duration', [ms]]]),
    easing: (curve: unknown) => builder(name, [...calls, ['easing', [curve]]]),
    reduceMotion: (mode: unknown) => builder(name, [...calls, ['reduceMotion', [mode]]]),
  });
  return {
    __esModule: true,
    default: {
      createAnimatedComponent: (component: unknown) => component,
      View,
    },
    Easing: {
      linear: 'linear',
      bezier: (...args: number[]) => ({ bezier: args }),
    },
    FadeIn: builder('FadeIn'),
    FadeOut: builder('FadeOut'),
    SlideInDown: builder('SlideInDown'),
    SlideOutDown: builder('SlideOutDown'),
    LinearTransition: builder('LinearTransition'),
    ReduceMotion: { System: 'system' },
  };
});

test('renders a 56 dp action and dismisses through the backdrop', async () => {
  const onClose = jest.fn();
  const onPick = jest.fn();
  await render(
    <OverlayProvider>
      <Actionsheet isOpen onClose={onClose}>
        <ActionsheetBackdrop testID="backdrop" />
        <ActionsheetContent testID="sheet-content">
          <ActionsheetItem onPress={onPick}>
            <ActionsheetItemText>Pick a date</ActionsheetItemText>
          </ActionsheetItem>
        </ActionsheetContent>
      </Actionsheet>
    </OverlayProvider>,
  );

  const expectedEase = { bezier: [0.32, 0.72, 0, 1] };
  const content = await screen.findByTestId('sheet-content');
  expect(content.props.entering).toMatchObject({
    name: 'SlideInDown',
    calls: [
      ['duration', [280]],
      ['easing', [expectedEase]],
      ['reduceMotion', ['system']],
    ],
  });
  expect(content.props.exiting).toMatchObject({
    name: 'SlideOutDown',
    calls: [
      ['duration', [220]],
      ['easing', [expectedEase]],
      ['reduceMotion', ['system']],
    ],
  });
  expect(content.props.layout).toMatchObject({
    name: 'LinearTransition',
    calls: [
      ['duration', [220]],
      ['easing', [expectedEase]],
      ['reduceMotion', ['system']],
    ],
  });

  const backdrop = screen.getByTestId('backdrop', { includeHiddenElements: true });
  expect(backdrop.props.entering).toMatchObject({
    name: 'FadeIn',
    calls: [
      ['duration', [200]],
      ['reduceMotion', ['system']],
    ],
  });
  expect(backdrop.props.exiting).toMatchObject({
    name: 'FadeOut',
    calls: [
      ['duration', [200]],
      ['reduceMotion', ['system']],
    ],
  });

  const item = await screen.findByRole('button', { name: 'Pick a date' });
  expect(item.props.className.split(' ')).toContain('min-h-14');
  await fireEvent.press(item);
  expect(onPick).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
