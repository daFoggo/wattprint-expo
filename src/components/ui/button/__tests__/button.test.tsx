import { render, screen } from '@testing-library/react-native';

import { Button, ButtonSpinner } from '@/components/ui/button';

// Uniwind does not resolve classNames to props under Jest, so assert the binding reaches the host.
test('ButtonSpinner binds the spinner colour to the button variant', async () => {
  await render(
    <Button>
      <ButtonSpinner testID="spinner" />
    </Button>,
  );
  expect(screen.getByTestId('spinner').props.colorClassName).toBe('accent-primary-foreground');
});

test('destructive spinner uses the destructive foreground token', async () => {
  await render(
    <Button variant="destructive">
      <ButtonSpinner testID="spinner" />
    </Button>,
  );
  expect(screen.getByTestId('spinner').props.colorClassName).toBe('accent-destructive-foreground');
});

// Android guideline: touch targets are at least 48dp. Default and sm buttons are 40dp visible
// (`min-h-10`) with 4dp vertical hitSlop; `lg` and `icon` are 48dp visible (`min-h-12`).
const classTokens = () => (screen.getByTestId('button').props.className as string).split(' ');

describe('Button touch target', () => {
  test.each([
    ['default', 'min-h-10', { top: 4, bottom: 4, left: 0, right: 0 }],
    ['sm', 'min-h-10', { top: 4, bottom: 4, left: 0, right: 0 }],
    ['lg', 'min-h-12', undefined],
    ['icon', 'min-h-12', undefined],
  ] as const)('size %s has %s and expected hitSlop', async (size, minHeight, expectedHitSlop) => {
    await render(<Button testID="button" size={size} />);
    expect(classTokens()).toContain(minHeight);
    expect(screen.getByTestId('button').props.hitSlop).toEqual(expectedHitSlop);
  });

  test('caller hitSlop overrides the skin default', async () => {
    await render(<Button testID="button" hitSlop={8} />);
    expect(screen.getByTestId('button').props.hitSlop).toBe(8);
  });

  test('icon buttons are at least 48dp wide', async () => {
    await render(<Button testID="button" size="icon" />);
    expect(classTokens()).toContain('min-w-12');
  });
});
