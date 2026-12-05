import { render, screen } from '@testing-library/react-native';

import { Headline, HeadlineEm } from './headline';

test('exposes a header with inline emphasis', async () => {
  await render(
    <Headline>
      Cuối kỳ <HeadlineEm>1,3tr đ</HeadlineEm>
    </Headline>,
  );

  expect(screen.getByRole('header')).toHaveTextContent('Cuối kỳ 1,3tr đ');
  expect(screen.getByText('1,3tr đ').props.className).toContain('text-primary-strong');
});
