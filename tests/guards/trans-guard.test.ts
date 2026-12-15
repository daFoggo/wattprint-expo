import fs from 'node:fs';
import path from 'node:path';

const src = path.resolve(__dirname, '../../src');
const files = fs
  .readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.tsx') && !file.includes('__tests__'));

// React Compiler caches a <Trans> whose props did not change, so it keeps the old language after a
// switch. `t` is a new function per language; Jest runs without the compiler, hence a source check.
test('every <Trans> gets t from useTranslation', () => {
  const stale = files.filter((file) => {
    const source = fs.readFileSync(path.join(src, file), 'utf8');
    return (source.match(/<Trans\b[\s\S]*?\/>\s*\n\s*<\//g) ?? []).some(
      (tag) => !/\bt=\{t\}/.test(tag),
    );
  });
  expect(stale).toEqual([]);
});
