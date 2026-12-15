import { render, screen } from '@testing-library/react-native';

import { CloseIcon } from '@/components/ui/icon';
import { Badge, BadgeIcon, BadgeText } from '@/components/ui/badge';

const classTokens = () => (screen.getByTestId('text').props.className as string).split(' ');

test('destructive BadgeText uses the destructive foreground token', async () => {
  await render(
    <Badge variant="destructive">
      <BadgeText testID="text">Offline</BadgeText>
    </Badge>,
  );
  expect(classTokens()).toContain('text-destructive-foreground');
  expect(classTokens()).not.toContain('text-white');
});

test('destructive BadgeIcon uses the destructive foreground token', async () => {
  await render(
    <Badge variant="destructive">
      <BadgeIcon as={CloseIcon} {...{ testID: 'icon' }} />
    </Badge>,
  );
  const tokens = (screen.getByTestId('icon').props.className as string).split(' ');
  expect(tokens).toContain('text-destructive-foreground');
  expect(tokens).not.toContain('text-white');
});

test('success Badge uses tinted primary surface and primary-strong text and icon', async () => {
  await render(
    <Badge testID="badge" variant="success">
      <BadgeIcon as={CloseIcon} {...{ testID: 'icon' }} />
      <BadgeText testID="text">On track</BadgeText>
    </Badge>,
  );
  expect((screen.getByTestId('badge').props.className as string).split(' ')).toContain(
    'bg-primary/15',
  );
  expect(classTokens()).toContain('text-primary-strong');
  expect((screen.getByTestId('icon').props.className as string).split(' ')).toContain(
    'text-primary-strong',
  );
});

test('warning Badge uses tinted warning surface and warning text and icon', async () => {
  await render(
    <Badge testID="badge" variant="warning">
      <BadgeIcon as={CloseIcon} {...{ testID: 'icon' }} />
      <BadgeText testID="text">Broken</BadgeText>
    </Badge>,
  );
  expect((screen.getByTestId('badge').props.className as string).split(' ')).toContain(
    'bg-warning/15',
  );
  expect(classTokens()).toContain('text-warning-strong');
  expect((screen.getByTestId('icon').props.className as string).split(' ')).toContain(
    'text-warning-strong',
  );
});
