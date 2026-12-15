import { render, screen } from '@testing-library/react-native';

import { Banner } from '@/components/shared/banner';

test('renders info banner with muted surface and polite live region', async () => {
  await render(
    <Banner testID="banner-info" tone="info">
      Viewing demo home.
    </Banner>,
  );

  const banner = screen.getByTestId('banner-info');
  expect(banner.props.className).toContain('bg-muted');
  expect(banner.props.className).toContain('rounded-2xl');
  expect(banner.props.accessibilityLiveRegion).toBe('polite');
  expect(banner.props.role).toBeUndefined();
  expect(screen.getByText('Viewing demo home.').props.className).toContain('text-foreground');
});

test('renders success and warning tones with their respective tokens and polite live region', async () => {
  await render(
    <>
      <Banner testID="banner-success" tone="success" icon="success">
        Saved.
      </Banner>
      <Banner testID="banner-warning" tone="warning">
        Approaching tier 5.
      </Banner>
    </>,
  );

  const success = screen.getByTestId('banner-success');
  expect(success.props.className).toContain('bg-primary/15');
  expect(success.props.accessibilityLiveRegion).toBe('polite');
  expect(screen.getByText('Saved.').props.className).toContain('text-primary-strong');

  const warning = screen.getByTestId('banner-warning');
  expect(warning.props.className).toContain('bg-warning/15');
  expect(warning.props.accessibilityLiveRegion).toBe('polite');
  expect(screen.getByText('Approaching tier 5.').props.className).toContain('text-warning-strong');
});

test('renders error banner with solid destructive fill, alert role, and selectable text', async () => {
  await render(
    <Banner testID="banner-error" tone="error">
      Cannot connect to meter.
    </Banner>,
  );

  const banner = screen.getByRole('alert');
  expect(banner.props.className).toContain('bg-destructive');
  const msg = screen.getByText('Cannot connect to meter.');
  expect(msg.props.className).toContain('text-destructive-foreground');
  expect(msg.props.selectable).toBe(true);
});
