import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import en from '@/i18n/locales/en.json';

import { Settings } from '.';

// The Modal animates with Reanimated, whose native worklets runtime does not exist under Jest.
jest.mock('react-native-reanimated', () => {
  const chain: object = new Proxy(() => chain, { get: () => () => chain });
  return {
    __esModule: true,
    default: { createAnimatedComponent: <T,>(component: T) => component },
    Easing: { linear: 'linear' },
    FadeIn: chain,
    FadeOut: chain,
    ZoomIn: chain,
  };
});

jest.mock('@/features/profile/components/profile-card', () => ({ ProfileCard: () => null }));

const mockSignOut = jest.fn();
jest.mock('@/features/auth/hooks/use-sign-out', () => ({
  useSignOut: () => ({ mutate: mockSignOut, isPending: false }),
}));

describe('Settings sign-out', () => {
  it('signs the user out from the sign-out button', async () => {
    await render(
      <GluestackUIProvider>
        <Settings />
      </GluestackUIProvider>,
    );
    await fireEvent.press(screen.getByText(en.settings.signOut));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});

test('the theme selector exposes one checked option and updates when pressed', async () => {
  await render(
    <GluestackUIProvider>
      <Settings />
    </GluestackUIProvider>,
  );
  expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
  await fireEvent.press(screen.getByRole('radio', { name: en.settings.themes.dark }));
  expect(screen.getByRole('radio', { name: en.settings.themes.dark, checked: true })).toBeTruthy();
  expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
});

describe('Settings modal', () => {
  async function openModal() {
    await render(
      <GluestackUIProvider>
        <Settings />
      </GluestackUIProvider>,
    );
    await fireEvent.press(screen.getByText(en.settings.openModal));
    await screen.findByText(en.settings.modalBody);
  }

  it('marks the modal title as a header', async () => {
    await openModal();
    expect(screen.getAllByRole('header', { name: en.settings.modalTitle })).toHaveLength(1);
  });

  it('closes from the labelled icon close button, which renders an icon instead of an X', async () => {
    await openModal();
    expect(screen.queryByText('X')).toBeNull();
    expect(screen.queryByText(en.common.close)).toBeNull();
    await fireEvent.press(screen.getByLabelText(en.common.close));
    expect(screen.queryByText(en.settings.modalBody)).toBeNull();
  });
});
