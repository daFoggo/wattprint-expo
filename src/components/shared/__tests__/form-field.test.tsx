import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { Input, InputField } from '@/components/ui/input';
import { FormField } from '@/components/shared/form-field';

const renderInProvider = (ui: React.ReactElement) =>
  render(<GluestackUIProvider>{ui}</GluestackUIProvider>);

test('renders label above input and hint below when there is no error', async () => {
  await renderInProvider(
    <FormField testID="email-field" label="Email" hint="Use your work address">
      <Input>
        <InputField accessibilityLabel="Email" placeholder="name@example.com" />
      </Input>
    </FormField>,
  );

  expect(screen.getByText('Email')).toBeOnTheScreen();
  expect(screen.getByPlaceholderText('name@example.com')).toBeOnTheScreen();
  expect(screen.getByText('Use your work address').props.className).toContain(
    'text-muted-foreground',
  );
  expect(screen.getByTestId('email-field').props.accessibilityHint).toBe('Use your work address');
});

test('renders selectable destructive error text linked by nativeID via accessibilityHint', async () => {
  await renderInProvider(
    <FormField
      testID="email-field"
      label="Email"
      hint="Use your work address"
      error="Email is invalid."
    >
      <Input isInvalid>
        <InputField accessibilityLabel="Email" />
      </Input>
    </FormField>,
  );

  const errorText = screen.getByText('Email is invalid.');
  expect(errorText.props.className).toContain('text-destructive');
  expect(errorText.props.selectable).toBe(true);
  expect(errorText.props.accessibilityLiveRegion).toBe('polite');
  expect(errorText.props.nativeID).toBeTruthy();
  expect(screen.getByTestId('email-field').props.accessibilityHint).toBe(errorText.props.nativeID);
  expect(screen.queryByText('Use your work address')).toBeNull();
});
