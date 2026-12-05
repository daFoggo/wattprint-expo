// Android 15+ (target SDK 35+) lays a TextView out by glyph bounds, wider than the advances React Native
// measures, so the last word of a content-sized <Text> wraps out of sight ("Theo giờ" showed "Theo").
// shortcut: theme opt-out, delete this plugin on React Native 0.89 (facebook/react-native#58280).
const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

function optOutOfBoundsWidth(styles) {
  return AndroidConfig.Styles.assignStylesValue(styles, {
    add: true,
    parent: AndroidConfig.Styles.getAppThemeGroup(),
    name: 'android:useBoundsForWidth',
    value: 'false',
    targetApi: '35',
  });
}

module.exports = function withAndroidTextBounds(config) {
  return withAndroidStyles(config, (cfg) => {
    cfg.modResults = optOutOfBoundsWidth(cfg.modResults);
    return cfg;
  });
};
module.exports.optOutOfBoundsWidth = optOutOfBoundsWidth;
