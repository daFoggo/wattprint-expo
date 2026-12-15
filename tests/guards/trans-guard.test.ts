import fs from 'node:fs';
import path from 'node:path';

const src = path.resolve(__dirname, '../../src');
const files = fs
  .readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.tsx') && !file.includes('__tests__'));

// `t={t}` must be the first prop, so that any way of writing the tag is checked by counting.
const stale = (source: string) =>
  (source.match(/<Trans\b/g)?.length ?? 0) > (source.match(/<Trans\s+t=\{t\}/g)?.length ?? 0);

test.each([
  '<Text><Trans i18nKey="a" /></Text>',
  'return <Trans i18nKey="a" />;',
  '<Trans i18nKey="a">x</Trans>',
  '<Trans t={t} /> <Trans />',
])('flags %s', (source) => {
  expect(stale(source)).toBe(true);
});

// React Compiler caches a <Trans> whose props did not change, so it keeps the old language after a
// switch. `t` is a new function per language; Jest runs without the compiler, hence a source check.
test('every <Trans> gets t from useTranslation', () => {
  expect(files.filter((file) => stale(fs.readFileSync(path.join(src, file), 'utf8')))).toEqual([]);
});
