import { render, screen } from '@testing-library/react-native';

import { ConfidenceBadge } from '@/components/shared/confidence-badge';

test.each([
  ['high', 'High confidence'],
  ['medium', 'Medium confidence'],
  ['low', 'Low confidence'],
] as const)('renders %s confidence badge with its label', async (level, label) => {
  await render(<ConfidenceBadge level={level} label={label} />);
  expect(screen.getByText(label)).toBeOnTheScreen();
});
