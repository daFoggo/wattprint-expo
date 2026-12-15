import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { ChoiceGroup, ChoiceItem } from '@/components/shared/choice';

const renderChoices = (selected: 'apt' | 'house', onSelect: (v: 'apt' | 'house') => void) =>
  render(
    <GluestackUIProvider>
      <ChoiceGroup accessibilityLabel="Home type">
        <ChoiceItem
          icon={<Text testID="apt-icon">A</Text>}
          label="Apartment"
          selected={selected === 'apt'}
          onPress={() => onSelect('apt')}
        />
        <ChoiceItem
          label="Townhouse"
          selected={selected === 'house'}
          onPress={() => onSelect('house')}
        />
      </ChoiceGroup>
    </GluestackUIProvider>,
  );

test('exposes radiogroup and radio roles, checked state, and calls onPress', async () => {
  const onSelect = jest.fn();
  await renderChoices('apt', onSelect);

  expect(screen.getByLabelText('Home type').props.accessibilityRole).toBe('radiogroup');
  expect(screen.getByTestId('apt-icon', { includeHiddenElements: true })).toBeTruthy();

  const apt = screen.getByRole('radio', { name: 'Apartment', checked: true });
  const house = screen.getByRole('radio', { name: 'Townhouse', checked: false });
  expect(apt).toBeOnTheScreen();
  expect(house).toBeOnTheScreen();

  await fireEvent.press(house);
  expect(onSelect).toHaveBeenCalledWith('house');
});

test('uses primary tint fill and check badge when selected, never a border', async () => {
  await renderChoices('apt', jest.fn());

  const apt = screen.getByRole('radio', { name: 'Apartment', checked: true });
  const house = screen.getByRole('radio', { name: 'Townhouse', checked: false });

  const aptTokens = (apt.props.className as string).split(/\s+/);
  const houseTokens = (house.props.className as string).split(/\s+/);

  expect(aptTokens).toContain('bg-primary/15');
  expect(aptTokens.some((t) => t.startsWith('border'))).toBe(false);
  expect(houseTokens).toContain('bg-muted');
  expect(houseTokens.some((t) => t.startsWith('border'))).toBe(false);

  expect(screen.getAllByTestId('choice-item-check', { includeHiddenElements: true })).toHaveLength(
    1,
  );
});

test('supports controlled ChoiceGroup value and onChange via context', async () => {
  const onChange = jest.fn();
  await render(
    <GluestackUIProvider>
      <ChoiceGroup value="apt" onChange={onChange} accessibilityLabel="Home type">
        <ChoiceItem value="apt" label="Apartment" />
        <ChoiceItem value="house" label="Townhouse" />
      </ChoiceGroup>
    </GluestackUIProvider>,
  );

  expect(screen.getByRole('radio', { name: 'Apartment', checked: true })).toBeOnTheScreen();
  const house = screen.getByRole('radio', { name: 'Townhouse', checked: false });
  await fireEvent.press(house);
  expect(onChange).toHaveBeenCalledWith('house');
});
