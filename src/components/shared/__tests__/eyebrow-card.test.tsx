import { fireEvent, render, screen } from '@testing-library/react-native';

import { EyebrowCard } from '@/components/shared/eyebrow-card';

test('labels the navigation action with the eyebrow and invokes onPress', async () => {
  const onPress = jest.fn();
  await render(<EyebrowCard eyebrow="Các kỳ" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Các kỳ' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('renders a card without a navigation action when there is no onPress', async () => {
  await render(<EyebrowCard eyebrow="Các kỳ" />);
  expect(screen.getByText('Các kỳ')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});
