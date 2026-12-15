import { render, screen } from '@testing-library/react-native';

import { Avatar } from '@/components/shared/avatar';

test('renders default 40 dp circle avatar with initials and image role', async () => {
  await render(<Avatar testID="avatar" initials="AN" />);

  const avatar = screen.getByRole('image', { name: 'AN' });
  expect(avatar.props.className).toContain('size-10');
  expect(avatar.props.className).toContain('rounded-full');
  expect(avatar.props.className).toContain('bg-muted');
  expect(screen.getByText('AN').props.className).toContain('text-foreground');
});

test('renders me tone with tinted primary surface and primary-strong text', async () => {
  await render(
    <Avatar testID="avatar-me" initials="TĐ" tone="me" accessibilityLabel="My profile" />,
  );

  const avatar = screen.getByRole('image', { name: 'My profile' });
  expect(avatar.props.className).toContain('bg-primary/15');
  expect(screen.getByText('TĐ').props.className).toContain('text-primary-strong');
});

test('lays a photo over the initials, which stay underneath', async () => {
  await render(<Avatar initials="AN" uri="https://example.test/a.jpg" />);

  expect(screen.getByTestId('avatar-photo', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('AN')).toBeTruthy();
});
