import fs from 'node:fs';
import path from 'node:path';

import { i18n } from '@/i18n';
import en from '@/i18n/locales/en.json';
import vi from '@/i18n/locales/vi.json';

const areaDir = path.join(__dirname, '..', 'areas');
const keys = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([key, value]) => {
    const fullKey = `${prefix}${key}`;
    return value !== null && typeof value === 'object'
      ? [fullKey, ...keys(value, `${fullKey}.`)]
      : [fullKey];
  });

test('keeps the five Vietnamese tab labels readable', () => {
  expect(i18n.getResource('vi', 'translation', 'tabs')).toEqual({
    now: 'Đang dùng',
    money: 'Tiền điện',
    wappi: 'Wappi',
    stats: 'Thống kê',
    devices: 'Thiết bị',
  });
});

test('bundles every area in both languages with matching keys and no root collisions', () => {
  const files = fs.readdirSync(areaDir);
  const enAreas = files
    .filter((file) => file.endsWith('.en.json'))
    .map((file) => file.slice(0, -8));
  const viAreas = files
    .filter((file) => file.endsWith('.vi.json'))
    .map((file) => file.slice(0, -8));
  expect(enAreas).not.toHaveLength(0);
  expect(enAreas.sort()).toEqual(viAreas.sort());

  for (const area of enAreas) {
    const namespace = area.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    expect(en).not.toHaveProperty(namespace);
    expect(vi).not.toHaveProperty(namespace);
    const english = JSON.parse(fs.readFileSync(path.join(areaDir, `${area}.en.json`), 'utf8'));
    const vietnamese = JSON.parse(fs.readFileSync(path.join(areaDir, `${area}.vi.json`), 'utf8'));
    expect(keys(english).sort()).toEqual(keys(vietnamese).sort());
    expect(i18n.getResource('en', 'translation', namespace)).toEqual(english);
    expect(i18n.getResource('vi', 'translation', namespace)).toEqual(vietnamese);
  }
});
