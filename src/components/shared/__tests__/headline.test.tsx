import { render, screen } from '@testing-library/react-native';

import { Headline, HeadlineEm } from '@/components/shared/headline';

test('exposes a header with inline emphasis', async () => {
  await render(
    <Headline>
      Cuối kỳ <HeadlineEm>1,3tr đ</HeadlineEm>
    </Headline>,
  );

  expect(screen.getByRole('header')).toHaveTextContent('Cuối kỳ 1,3tr đ');
  expect(screen.getByText('1,3tr đ').props.className).toContain('text-primary-strong');
});

test('supports the large hero emphasis size', async () => {
  await render(
    <Headline>
      <HeadlineEm size="lg">24.000 ₫</HeadlineEm>
    </Headline>,
  );
  expect(screen.getByText('24.000 ₫').props.className).toContain('text-4xl');
});
