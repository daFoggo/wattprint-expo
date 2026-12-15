import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { InfoIcon } from '@/components/ui/icon';

const renderInProvider = (ui: React.ReactElement) =>
  render(<GluestackUIProvider>{ui}</GluestackUIProvider>);

test('ListGroup renders card container with 24 radius and dividers between rows', async () => {
  await renderInProvider(
    <ListGroup testID="list-group">
      <InfoRow title="First" />
      {false}
      <InfoRow title="Second" />
      <InfoRow title="Third" />
    </ListGroup>,
  );

  const group = screen.getByTestId('list-group');
  expect(group.props.className).toContain('bg-card');
  expect(group.props.className).toContain('rounded-3xl');
  expect(screen.getAllByTestId('list-group-divider')).toHaveLength(2);
});

test('ActionRow has button role, label from title+value, pressed accent class, and default chevron', async () => {
  const onPress = jest.fn();
  await renderInProvider(
    <ListGroup>
      <ActionRow
        testID="row-ac"
        icon={InfoIcon}
        title="Air conditioner"
        subtitle="Running"
        value="1.2 kW"
        onPress={onPress}
      />
    </ListGroup>,
  );

  const row = screen.getByRole('button', { name: 'Air conditioner, 1.2 kW' });
  expect(row.props.className).toContain('min-h-14');
  expect(row.props.className).toContain('data-[active=true]:bg-accent');
  expect(screen.getByText('Running')).toBeOnTheScreen();
  expect(screen.getByTestId('list-row-chevron')).toBeOnTheScreen();

  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('InfoRow has no button role, no default chevron, supports tall size, danger tone, and ReactNode title', async () => {
  await renderInProvider(
    <ListGroup>
      <InfoRow
        testID="row-danger"
        title="Delete account"
        size="tall"
        tone="danger"
        leading={<Text>Lead</Text>}
        trailing={<Text>Trail</Text>}
        value={<Text testID="custom-value">48%</Text>}
      />
      <InfoRow title={<Text testID="rich-title">Custom title</Text>} />
    </ListGroup>,
  );

  expect(screen.queryByRole('button')).toBeNull();
  const row = screen.getByTestId('row-danger');
  expect(row.props.className).toContain('min-h-16');
  expect(screen.getByText('Delete account').props.className).toContain('text-destructive');
  expect(screen.getByText('Lead')).toBeOnTheScreen();
  expect(screen.getByText('Trail')).toBeOnTheScreen();
  expect(screen.getByTestId('custom-value')).toHaveTextContent('48%');
  expect(screen.getByTestId('rich-title')).toHaveTextContent('Custom title');
  expect(screen.queryByTestId('list-row-chevron')).toBeNull();
});

test('ActionRow with trailing="none" hides chevron', async () => {
  await renderInProvider(
    <ListGroup>
      <ActionRow title="Sign out" trailing="none" onPress={jest.fn()} />
    </ListGroup>,
  );

  expect(screen.getByRole('button', { name: 'Sign out' })).toBeOnTheScreen();
  expect(screen.queryByTestId('list-row-chevron')).toBeNull();
});

test('disabled ActionRow keeps button role without needing noop onPress, applies opacity-40, and blocks press', async () => {
  const onPress = jest.fn();
  await renderInProvider(
    <ListGroup>
      <ActionRow testID="row-disabled" title="Notifications" disabled onPress={onPress} />
      <ActionRow testID="row-disabled-no-handler" title="Guest locked" disabled />
      <InfoRow testID="row-static-disabled" title="Static" disabled />
    </ListGroup>,
  );

  const row = screen.getByTestId('row-disabled');
  expect(row.props.className.split(/\s+/)).toContain('opacity-40');
  expect(row.props.accessibilityState?.disabled).toBe(true);
  await fireEvent.press(row);
  expect(onPress).not.toHaveBeenCalled();

  const locked = screen.getByRole('button', { name: 'Guest locked' });
  expect(locked.props.accessibilityState?.disabled).toBe(true);
  expect(locked.props.className.split(/\s+/)).toContain('opacity-40');

  const staticRow = screen.getByTestId('row-static-disabled');
  expect(staticRow.props.className.split(/\s+/)).toContain('opacity-40');
});

test('an ActionRow without a handler is a static row: no button role, no chevron', async () => {
  await render(<ActionRow testID="row-static" title="Device" value="Fridge" />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByTestId('list-row-chevron')).toBeNull();
  expect(screen.getByText('Fridge')).toBeTruthy();
});
