import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('./with-android-cmake-dir');

describe('with-android-cmake-dir findCmakeDir', () => {
  const prevHome = process.env.ANDROID_HOME;
  const prevRoot = process.env.ANDROID_SDK_ROOT;
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cmake-plugin-'));
    process.env.ANDROID_HOME = tmpDir;
    delete process.env.ANDROID_SDK_ROOT;
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (prevHome === undefined) delete process.env.ANDROID_HOME;
    else process.env.ANDROID_HOME = prevHome;
    if (prevRoot === undefined) delete process.env.ANDROID_SDK_ROOT;
    else process.env.ANDROID_SDK_ROOT = prevRoot;
  });

  it('picks the highest >= 4.x directory and ignores stray files', () => {
    const cmakeRoot = path.join(tmpDir, 'cmake');
    fs.mkdirSync(path.join(cmakeRoot, '3.22.1'), { recursive: true });
    fs.mkdirSync(path.join(cmakeRoot, '4.0.2'), { recursive: true });
    fs.mkdirSync(path.join(cmakeRoot, '4.1.0'), { recursive: true });
    fs.writeFileSync(path.join(cmakeRoot, '4.9.9.zip'), 'not a dir');

    expect(plugin.findCmakeDir()).toBe(path.join(cmakeRoot, '4.1.0').split(path.sep).join('/'));
  });

  it('returns null when only < 4.x versions exist', () => {
    const cmakeRoot = path.join(tmpDir, 'cmake');
    fs.mkdirSync(path.join(cmakeRoot, '3.22.1'), { recursive: true });

    expect(plugin.findCmakeDir()).toBeNull();
  });
});
