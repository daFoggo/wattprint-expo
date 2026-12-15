import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { InfoIcon } from '@/components/ui/icon';
import { ListGroup, ListRow } from '@/components/shared/list-group';

const renderInProvider = (ui: React.ReactElement) =>
  render(<GluestackUIProvider>{ui}</GluestackUIProvider>);

test('ListGroup renders card container with 24 radius and dividers between rows', async () => {
  await renderInProvider(
    <ListGroup testID="list-group">
      <ListRow title="First" />
      {false}
      <ListRow title="Second" />
      <ListRow title="Third" />
    </ListGroup>,
  );

  const group = screen.getByTestId('list-group');
  expect(group.props.className).toContain('bg-card');
  expect(group.props.className).toContain('rounded-3xl');
  expect(screen.getAllByTestId('list-group-divider')).toHaveLength(2);
});

test('pressable ListRow has button role, label from title+value, pressed accent class, and default chevron', async () => {
  const onPress = jest.fn();
  await renderInProvider(
    <ListGroup>
      <ListRow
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

test('non-pressable ListRow has no button role, no default chevron, supports tall size and danger tone', async () => {
  await renderInProvider(
    <ListGroup>
      <ListRow
        testID="row-danger"
        title="Delete account"
        size="tall"
        tone="danger"
        leading={<Text>Lead</Text>}
        trailing={<Text>Trail</Text>}
        value={<Text testID="custom-value">48%</Text>}
      />
    </ListGroup>,
  );

  expect(screen.queryByRole('button')).toBeNull();
  const row = screen.getByTestId('row-danger');
  expect(row.props.className).toContain('min-h-16');
  expect(screen.getByText('Delete account').props.className).toContain('text-destructive');
  expect(screen.getByText('Lead')).toBeOnTheScreen();
  expect(screen.getByText('Trail')).toBeOnTheScreen();
  expect(screen.getByTestId('custom-value')).toHaveTextContent('48%');
  expect(screen.queryByTestId('list-row-chevron')).toBeNull();
});

test('pressable ListRow with trailing="none" hides chevron', async () => {
  await renderInProvider(
    <ListGroup>
      <ListRow title="Sign out" trailing="none" onPress={jest.fn()} />
    </ListGroup>,
  );

  expect(screen.getByRole('button', { name: 'Sign out' })).toBeOnTheScreen();
  expect(screen.queryByTestId('list-row-chevron')).toBeNull();
});

test('disabled ListRow applies opacity-40 via the disabled prop and blocks press', async () => {
  const onPress = jest.fn();
  await renderInProvider(
    <ListGroup>
      <ListRow testID="row-disabled" title="Notifications" disabled onPress={onPress} />
      <ListRow testID="row-static-disabled" title="Static" disabled />
    </ListGroup>,
  );

  const row = screen.getByTestId('row-disabled');
  expect(row.props.className.split(/\s+/)).toContain('opacity-40');
  expect(row.props.accessibilityState?.disabled).toBe(true);
  await fireEvent.press(row);
  expect(onPress).not.toHaveBeenCalled();

  const staticRow = screen.getByTestId('row-static-disabled');
  expect(staticRow.props.className.split(/\s+/)).toContain('opacity-40');
});

test('ListRow subtitleTone highlights the subtitle with primary-strong when primary', async () => {
  await renderInProvider(
    <ListGroup>
      <ListRow title="Fridge" subtitle="Kitchen" />
      <ListRow title="Air conditioner" subtitle="820 W · on" subtitleTone="primary" />
    </ListGroup>,
  );

  expect(screen.getByText('Kitchen').props.className.split(/\s+/)).toContain(
    'text-muted-foreground',
  );
  const activeSubtitleClasses = screen.getByText('820 W · on').props.className.split(/\s+/);
  expect(activeSubtitleClasses).toContain('text-primary-strong');
  expect(activeSubtitleClasses).toContain('font-medium');
});

test('ListRow supports titleWeight variants and subtitleLines clamping', async () => {
  await renderInProvider(
    <ListGroup>
      <ListRow title="Unread item" subtitle="Long body" titleWeight="bold" subtitleLines={1} />
      <ListRow title="Read item" subtitle="Normal body" titleWeight="regular" />
    </ListGroup>,
  );

  expect(screen.getByText('Unread item').props.className.split(/\s+/)).toContain('font-bold');
  expect(screen.getByText('Long body').props.numberOfLines).toBe(1);
  expect(screen.getByText('Read item').props.className.split(/\s+/)).toContain('font-normal');
  expect(screen.getByText('Normal body').props.numberOfLines).toBeUndefined();
});
