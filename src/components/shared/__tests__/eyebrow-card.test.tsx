import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { EyebrowCard } from '@/components/shared/eyebrow-card';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

test('labels the navigation action with the eyebrow and opens its route', async () => {
  await render(<EyebrowCard eyebrow="Các kỳ" href="/money" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Các kỳ' }));
  expect(router.push).toHaveBeenCalledWith('/money');
});

test('renders a card without a navigation action when there is no href', async () => {
  await render(<EyebrowCard eyebrow="Các kỳ" />);
  expect(screen.getByText('Các kỳ')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});
