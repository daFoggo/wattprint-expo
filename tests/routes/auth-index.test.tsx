import { Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

// A signed-out cold start resolves "/" to (app), which the guard then removes. expo-router 58.1.0
// mounts (auth)/index unfocused and sends no focus event, so <Redirect> there never ran (blank screen).
import AuthIndex from '@/app/(auth)';

jest.mock('@/screens/auth/sign-in-screen', () => {
  const { Text: T } = jest.requireActual('react-native');
  return { SignInScreen: () => <T>SIGN IN</T> };
});

let signOut = () => {};
let startSignedIn = false;

function Root() {
  const [signedIn, setSignedIn] = useState(startSignedIn);
  useEffect(() => {
    signOut = () => setSignedIn(false);
  }, []);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true));
    return () => clearTimeout(timer);
  }, []);
  return ready ? (
    <Stack>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  ) : null;
}

const open = () =>
  renderRouter(
    {
      _layout: Root,
      '(app)/_layout': () => <Stack />,
      '(app)/index': () => <Text>APP</Text>,
      '(auth)/_layout': () => <Stack />,
      '(auth)/index': AuthIndex,
      '(auth)/sign-in': () => <Text>SIGN IN</Text>,
    },
    { initialUrl: '/' },
  );

it('shows sign-in on a signed-out cold start at "/"', async () => {
  startSignedIn = false;
  await open();
  expect(await screen.findByText('SIGN IN')).toBeOnTheScreen();
});

it('shows sign-in after sign-out', async () => {
  startSignedIn = true;
  await open();
  expect(await screen.findByText('APP')).toBeOnTheScreen();
  await act(async () => signOut());
  expect(await screen.findByText('SIGN IN')).toBeOnTheScreen();
});
