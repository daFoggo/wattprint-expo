import fs from 'node:fs';
import path from 'node:path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const makeConfig = require('../../app.config').default;

const appJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../app.json'), 'utf8'));

describe('app.config.ts', () => {
  const original = process.env.EXPO_PUBLIC_APP_ENV;
  afterEach(() => {
    if (original === undefined) delete process.env.EXPO_PUBLIC_APP_ENV;
    else process.env.EXPO_PUBLIC_APP_ENV = original;
    jest.restoreAllMocks();
  });

  it.each([
    ['development', 'com.dafoggo.wattprint.dev', 'Wattprint (development)'],
    ['preview', 'com.dafoggo.wattprint.preview', 'Wattprint (preview)'],
    ['production', 'com.dafoggo.wattprint', 'Wattprint'],
  ])('resolves identity for %s', (env, id, name) => {
    process.env.EXPO_PUBLIC_APP_ENV = env;
    const cfg = makeConfig({ config: appJson.expo });
    expect(cfg.android.package).toBe(id);
    expect(cfg.ios.bundleIdentifier).toBe(id);
    expect(cfg.name).toBe(name);
    expect(cfg.scheme).toBe(
      env === 'production' ? 'wattprint' : `wattprint-${env === 'development' ? 'dev' : env}`,
    );
  });

  it('throws on an invalid env', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'staging';
    expect(() => makeConfig({ config: appJson.expo })).toThrow(/Invalid EXPO_PUBLIC_APP_ENV/);
  });

  it('evaluates cleanly and omits android.googleServicesFile when google-services.json is absent', () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);
    const cfg = makeConfig({ config: appJson.expo });
    expect(cfg.android.googleServicesFile).toBeUndefined();
  });

  it('points android.googleServicesFile at ./google-services.json when present', () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(true);
    const cfg = makeConfig({ config: appJson.expo });
    expect(cfg.android.googleServicesFile).toBe('./google-services.json');
  });

  it('uses the EAS file env var GOOGLE_SERVICES_JSON when the gitignored file is not uploaded', () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);
    process.env.GOOGLE_SERVICES_JSON = '/home/expo/workingdir/google-services.json';
    try {
      const cfg = makeConfig({ config: appJson.expo });
      expect(cfg.android.googleServicesFile).toBe('/home/expo/workingdir/google-services.json');
    } finally {
      delete process.env.GOOGLE_SERVICES_JSON;
    }
  });
});
