import { render, screen } from '@testing-library/react-native';

import '@/i18n';

import { widgetSamples } from '@/features/copilot/mock-data';
import { WidgetView } from './widget-view';

jest.mock('expo-router', () => ({ Link: 'Link' }));

test.each(Object.values(widgetSamples))('renders the $kind widget', async (widget) => {
  await render(<WidgetView widget={widget} />);
  expect(screen.getByTestId(`widget-${widget.kind}`)).toBeTruthy();
});
