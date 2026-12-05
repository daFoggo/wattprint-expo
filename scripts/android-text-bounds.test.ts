// eslint-disable-next-line @typescript-eslint/no-require-imports
const { optOutOfBoundsWidth } = require('../plugins/with-android-text-bounds');

// Android 15+ lays text out by glyph bounds, wider than what React Native measures: the last word is lost.
test('turns useBoundsForWidth off in AppTheme, once', () => {
  const theme = {
    $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' },
    item: [],
  };
  const xml = { resources: { style: [theme] } };

  const result = optOutOfBoundsWidth(optOutOfBoundsWidth(xml));

  expect(result.resources.style[0].item).toEqual([
    { $: { name: 'android:useBoundsForWidth', 'tools:targetApi': '35' }, _: 'false' },
  ]);
});
