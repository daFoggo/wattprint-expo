import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';

import { i18n } from '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import en from '@/i18n/locales/en.json';
import vi from '@/i18n/locales/vi.json';
import { ApiError } from '@/lib/errors';

import { SignInScreen } from './sign-in';

const mockMutate = jest.fn();
let mockState: { isPending: boolean; error: Error | null; variables?: 'google' } = {
  isPending: false,
  error: null,
};

jest.mock('@/features/auth/hooks/use-sign-in', () => ({
  useSignIn: () => ({ mutate: mockMutate, ...mockState }),
}));

jest.mock('@/features/auth/hooks/use-sign-in-guest', () => ({ useSignInGuest: jest.fn() }));
jest.mock('@/features/household/queries', () => ({ demoHomesQuery: jest.fn() }));

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));

async function renderScreen() {
  await render(
    <GluestackUIProvider>
      <SignInScreen />
    </GluestackUIProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  mockState = { isPending: false, error: null };
});

describe('SignInScreen', () => {
  it.each([
    [en.auth.signIn.google, 'google'],
    [en.auth.signIn.email, undefined],
  ])('starts the Keycloak sign-in from "%s"', async (name, provider) => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(mockMutate).toHaveBeenCalledWith(provider);
  });

  it('shows progress on the pressed button and blocks both while signing in', async () => {
    mockState = { isPending: true, error: null, variables: 'google' };
    await renderScreen();
    const google = screen.getByRole('button', { name: en.auth.signIn.google, busy: true });
    expect(google).toBeDisabled();
    expect(screen.getByRole('button', { name: en.auth.signIn.email })).toBeDisabled();
    expect(screen.getAllByTestId('sign-in-spinner', { includeHiddenElements: true })).toHaveLength(
      1,
    );
  });

  it.each([
    ['en', en.auth.signIn.terms, 'https://wattprint-web.vercel.app/en/terms'],
    ['en', en.auth.signIn.privacy, 'https://wattprint-web.vercel.app/en/privacy'],
    ['vi', vi.auth.signIn.terms, 'https://wattprint-web.vercel.app/terms'],
  ])('opens the legal page of the %s landing site (%s)', async (lng, name, url) => {
    await i18n.changeLanguage(lng);
    await renderScreen();
    await fireEvent.press(screen.getByRole('link', { name }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(url);
  });

  it('says so when the legal page cannot be opened', async () => {
    jest.mocked(WebBrowser.openBrowserAsync).mockRejectedValueOnce(new Error('no browser'));
    await renderScreen();
    await act(() => fireEvent.press(screen.getByRole('link', { name: en.auth.signIn.terms })));
    expect(screen.getByText(en.auth.errors.openPage).props.selectable).toBe(true);
  });

  it('switches the screen language', async () => {
    await renderScreen();
    await act(() => fireEvent.press(screen.getByRole('radio', { name: 'Tiếng Việt' })));
    expect(screen.getByRole('button', { name: vi.auth.signIn.google })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Tiếng Việt', checked: true })).toBeTruthy();
  });

  it('shows a readable, selectable message for an inactive account', async () => {
    mockState = { isPending: false, error: new ApiError(403, 'Inactive user', {}) };
    await renderScreen();
    expect(screen.getByText(en.auth.errors.inactiveUser).props.selectable).toBe(true);
  });

  it('shows the raw message of an unknown error', async () => {
    mockState = { isPending: false, error: new Error('boom') };
    await renderScreen();
    expect(screen.getByText('boom')).toBeOnTheScreen();
  });
});
