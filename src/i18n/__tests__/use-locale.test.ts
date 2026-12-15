import { act, renderHook } from '@testing-library/react-native';

import { i18n } from '@/i18n';
import { useLocale } from '@/i18n/use-locale';

describe('useLocale', () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });

  it('returns the current supported language and updates on language switch', async () => {
    await act(async () => {
      await i18n.changeLanguage('vi');
    });
    const { result } = await renderHook(() => useLocale());
    expect(result.current).toBe('vi');

    await act(async () => {
      await i18n.changeLanguage('en');
    });
    expect(result.current).toBe('en');
  });
});
