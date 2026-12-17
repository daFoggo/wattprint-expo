import { fireEvent, screen } from '@testing-library/react-native';

import { HomeOptionPicker } from '@/features/household/components/home-option-picker';
import { i18n } from '@/i18n';
import { renderWithProviders } from '@/test/render';

beforeEach(() => i18n.changeLanguage('en'));

function classTokens(node: unknown): string[] {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(classTokens);
  const item = node as { props?: { className?: unknown }; children?: unknown };
  const own = typeof item.props?.className === 'string' ? item.props.className.split(/\s+/) : [];
  return [...own, ...classTokens(item.children)];
}

test('sizes to its options up to max-h-96 and calls onChange and onClose on pick', async () => {
  const onChange = jest.fn();
  const onClose = jest.fn();
  await renderWithProviders(
    <HomeOptionPicker
      open
      title="Pick"
      value="a"
      options={[
        { value: 'a', title: 'Alpha' },
        { value: 'b', title: 'Beta' },
      ]}
      onChange={onChange}
      onClose={onClose}
    />,
  );

  const tokens = classTokens(screen.toJSON());
  expect(tokens).not.toContain('h-96');
  expect(tokens).toContain('max-h-96');

  expect(screen.getByRole('radio', { name: 'Alpha' }).props.accessibilityState.checked).toBe(true);
  expect(screen.getByRole('radio', { name: 'Beta' }).props.accessibilityState.checked).toBe(false);

  await fireEvent.press(screen.getByRole('radio', { name: 'Beta' }));
  expect(onChange).toHaveBeenCalledWith('b');
  expect(onClose).toHaveBeenCalledTimes(1);
});
