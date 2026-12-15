import { render } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useWappiActions, useWappiState } from '@/screens/wappi/components/wappi-context';

function OrphanState() {
  useWappiState();
  return null;
}

function OrphanActions() {
  useWappiActions();
  return null;
}

test('useWappiState throws outside WappiProvider', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(
      <GluestackUIProvider>
        <OrphanState />
      </GluestackUIProvider>,
    ),
  ).rejects.toThrow(/WappiProvider/);
  spy.mockRestore();
});

test('useWappiActions throws outside WappiProvider', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(
    render(
      <GluestackUIProvider>
        <OrphanActions />
      </GluestackUIProvider>,
    ),
  ).rejects.toThrow(/WappiProvider/);
  spy.mockRestore();
});
