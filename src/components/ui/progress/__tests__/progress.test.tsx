import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Progress, ProgressFilledTrack } from '@/components/ui/progress';

// The creator writes the fill as `width: '<value>%'` in the FilledTrack style (verified:
// node_modules/@gluestack-ui/core/lib/esm/progress/creator/ProgressFilledTrack.jsx).
test('ProgressFilledTrack fills to the value', async () => {
  await render(
    <Progress value={40}>
      <ProgressFilledTrack testID="fill" />
    </Progress>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('fill').props.style).width).toBe('40%');
});

test.each([
  [undefined, 'horizontal', 'h-2'],
  ['lg', 'horizontal', 'h-3'],
  ['lg', 'vertical', 'w-3'],
] as const)('applies the %s size to the %s track', async (size, orientation, thickness) => {
  await render(
    <Progress value={50} size={size} orientation={orientation} testID="progress">
      <ProgressFilledTrack />
    </Progress>,
  );
  expect(screen.getByTestId('progress').props.className.split(' ')).toContain(thickness);
});
