import { render, screen } from '@testing-library/react-native';

import { Heading } from '@/components/ui/heading';

test('Heading is announced as a header', async () => {
  await render(<Heading>Title</Heading>);
  expect(screen.getByRole('header', { name: 'Title' })).toBeTruthy();
});
