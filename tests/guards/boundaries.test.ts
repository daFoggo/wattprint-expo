import { ESLint } from 'eslint';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { boundaryConfigs } = require('../../eslint.boundaries.js') as {
  boundaryConfigs: (features: string[], areas?: string[]) => object[];
};

// Lints plain `import` statements as the given file; the feature names exist only in memory.
async function lint(features: string[], filePath: string, source: string): Promise<string[]> {
  const eslint = new ESLint({
    overrideConfigFile: true,
    // The catch-all keeps files outside every boundary scope from being reported as "ignored".
    overrideConfig: [{ files: ['**/*.{ts,tsx}'] }, ...boundaryConfigs(features)] as never,
    cwd: process.cwd(),
  });
  const [result] = await eslint.lintText(source, { filePath });
  return result.messages.map((m) => `${m.ruleId}: ${m.message}`);
}

const imp = (source: string) => `import x from '${source}';\nexport { x };\n`;

describe('feature boundaries', () => {
  const file = 'src/features/alpha/api.ts';
  const features = ['alpha', 'beta'];

  test.each([
    '@/app/(home)/index',
    '@/screens/home',
    '@/features/beta/api',
    '@/features/beta',
    '../schemas',
    '../../beta/api',
  ])('forbids %s', async (source) => {
    const messages = await lint(features, file, imp(source));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/^no-restricted-imports/);
  });

  test.each([
    './schemas',
    './hooks/use-thing',
    '@/features/alpha/schemas',
    '@/features/alpha',
    '@/lib/http',
    '@/components/states/error-state',
    '@/i18n',
    '@tanstack/react-query',
    'react-native',
  ])('allows %s', async (source) => {
    expect(await lint(features, file, imp(source))).toEqual([]);
  });

  test('a feature whose name prefixes another is not that other feature', async () => {
    const messages = await lint(
      ['alpha', 'alpha2'],
      'src/features/alpha/api.ts',
      imp('@/features/alpha2/x'),
    );
    expect(messages).toHaveLength(1);
  });

  test('applies to files nested in the feature and to tests', async () => {
    expect(
      await lint(features, 'src/features/alpha/screens/a-screen.tsx', imp('@/features/beta/x')),
    ).toHaveLength(1);
    expect(
      await lint(features, 'src/features/alpha/api.test.ts', imp('@/screens/home')),
    ).toHaveLength(1);
  });
});

describe('shared layers', () => {
  const features = ['alpha'];

  test.each([
    ['src/lib/http.ts', '@/components/ui/button'],
    ['src/lib/http.ts', '@/features/alpha/api'],
    ['src/stores/preferences-store.ts', '@/screens/home'],
    ['src/hooks/use-thing.ts', '@/app/_layout'],
    ['src/i18n/index.ts', '@/components/states/error-state'],
    ['src/env.ts', '@/features/alpha/api'],
    ['src/lib/http.ts', '../components/ui/button'],
    ['src/components/states/error-state.tsx', '@/features/alpha/api'],
    ['src/components/ui/button/index.tsx', '@/screens/home'],
    ['src/components/states/error-state.tsx', '@/app/_layout'],
    ['src/screens/home/index.tsx', '@/app/_layout'],
    ['src/screens/home/index.tsx', '../../app/_layout'],
    ['src/lib/http.ts', '@/components/ui/skin/button'],
    ['src/components/ui/skin/button.ts', '@/components/ui/button'],
    ['src/components/ui/skin/button.ts', '@/lib/http'],
    ['src/components/ui/skin/button.ts', '@/stores/preferences-store'],
    ['src/components/ui/skin/button.ts', '@/features/alpha/api'],
    ['src/components/ui/skin/button.ts', '@/screens/home'],
    ['src/components/ui/skin/button.ts', '@/app/_layout'],
    ['src/components/ui/skin/button.ts', '@/env'],
    ['src/components/shared/card.tsx', '@/components/ui/skin/button'],
  ])('%s must not import %s', async (file, source) => {
    const messages = await lint(features, file, imp(source));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/^no-restricted-imports/);
  });

  test.each([
    ['src/lib/http.ts', '@/lib/errors'],
    ['src/lib/http.ts', './errors'],
    ['src/stores/preferences-store.ts', '@/lib/storage'],
    ['src/hooks/use-thing.ts', '@/stores/preferences-store'],
    ['src/components/states/error-state.tsx', '@/components/ui/button'],
    ['src/components/ui/button/index.tsx', '@/components/ui/skin/button'],
    ['src/components/ui/skin/button.ts', '@gluestack-ui/utils/nativewind-utils'],
    ['src/components/states/error-state.tsx', '@/lib/errors'],
    ['src/screens/home/index.tsx', '@/features/alpha/screens/a-screen'],
    ['src/app/(app)/(home)/index.tsx', '@/screens/home'],
    ['src/features/alpha/api.ts', '@/stores/preferences-store'],
  ])('%s may import %s', async (file, source) => {
    expect(await lint(features, file, imp(source))).toEqual([]);
  });

  test('without features only the shared scopes are restricted', async () => {
    expect(await lint([], 'src/lib/http.ts', imp('@/components/ui/button'))).toHaveLength(1);
    expect(await lint([], 'src/screens/home/index.tsx', imp('@/features/x/api'))).toEqual([]);
  });
});

test('the real eslint.config.js enforces the boundaries', async () => {
  // ESLint loads config files with a dynamic import, which Jest cannot run; load the real config
  // here and hand it over as an override instead.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const realConfig = require('../../eslint.config.js') as object[];
  const eslint = new ESLint({
    cwd: path.resolve(__dirname, '../..'),
    overrideConfigFile: true,
    overrideConfig: realConfig as never,
  });
  const [result] = await eslint.lintText(imp('@/components/ui/button'), {
    // Type-aware rules need a file the TS project knows, so use a real one.
    filePath: 'src/lib/errors.ts',
  });
  const messages = result.messages.filter((m) => m.ruleId === 'no-restricted-imports');
  expect(messages).toHaveLength(1);
});

describe('layer rules (docs/architecture.md)', () => {
  const features = ['alpha'];
  const areas = ['home', 'other'];
  const apiClient = "import { apiClient } from '@/lib/auth/session';\nexport { apiClient };\n";
  const check = async (file: string, source: string) => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: [{ files: ['**/*.{ts,tsx}'] }, ...boundaryConfigs(features, areas)] as never,
      cwd: process.cwd(),
    });
    const [result] = await eslint.lintText(source, { filePath: file });
    return result.messages.map((m) => m.ruleId);
  };

  test.each([
    ['R1', 'src/screens/home/home-screen.tsx', imp('@/screens/other/other-screen')],
    ['R1', 'src/screens/home/components/card.tsx', imp('../../other/use-thing')],
    ['R1', 'src/screens/home/components/card.tsx', imp('../use-thing')],
    ['R1', 'src/screens/layout/app-header.tsx', imp('@/screens/home/home-screen')],
    ['R1', 'src/features/alpha/api.ts', imp('@/screens/layout/app-header')],
    ['R1', 'src/components/shared/card.tsx', imp('@/screens/layout/app-header')],
    ['R2', 'src/app/(app)/home.tsx', imp('@/features/alpha/queries')],
    ['R2', 'src/app/(app)/home.tsx', imp('@/screens/home/components/card')],
    ['R3', 'src/screens/home/home-screen.tsx', imp('@/features/alpha/api')],
    ['R3', 'src/screens/layout/app-header.tsx', imp('@/features/alpha/api')],
    ['R4', 'src/features/alpha/queries.ts', apiClient],
    ['R4', 'src/screens/home/home-screen.tsx', apiClient],
    ['R4', 'src/lib/http.ts', apiClient],
    ['R5', 'src/components/shared/card.tsx', imp('@/lib/auth/session')],
    ['R5', 'src/components/shared/card.tsx', imp('@/lib/http')],
    ['R5', 'src/components/layout/detail-header.tsx', imp('@/stores/snackbar-store')],
  ])('%s: %s rejects it', async (_rule, file, source) => {
    expect(await check(file, source)).toEqual(['no-restricted-imports']);
  });

  test.each([
    ['src/screens/home/home-screen.tsx', imp('@/screens/layout/app-header')],
    ['src/app/(app)/_layout.tsx', imp('@/screens/layout/home-gate')],
    ['src/screens/home/__tests__/home-screen.test.tsx', imp('@/features/alpha/api')],
    ['src/app/(app)/home.tsx', imp('@/screens/home/home-screen')],
    ['src/features/alpha/api.ts', apiClient],
    ['src/features/alpha/__tests__/api.test.ts', apiClient],
  ])('%s is allowed it', async (file, source) => {
    expect(await check(file, source)).toEqual([]);
  });
});

test.each([
  [
    'R5 dynamic import',
    'no-restricted-syntax',
    "export const load = () => import('@/lib/errors');\n",
  ],
  ['R5 require', 'no-restricted-syntax', "export const load = () => require('@/lib/errors');\n"],
  ['R11 max-lines', 'max-lines', 'export const a = 1;\n'.repeat(301)],
  [
    'R12 import order',
    'import/order',
    "import { errorMessage } from '@/lib/errors';\nimport React from 'react';\nexport { React, errorMessage };\n",
  ],
])('the real eslint.config.js enforces %s', async (_rule, ruleId, source) => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const realConfig = require('../../eslint.config.js') as object[];
  const eslint = new ESLint({
    cwd: path.resolve(__dirname, '../..'),
    overrideConfigFile: true,
    overrideConfig: [
      ...realConfig,
      // The type-aware rule needs a file the TS project knows; these samples are not on disk.
      {
        files: ['**/*.{ts,tsx}'],
        languageOptions: { parserOptions: { projectService: false } },
        rules: { '@typescript-eslint/no-deprecated': 'off' },
      },
    ] as never,
  });
  const [result] = await eslint.lintText(source, { filePath: 'src/components/shared/sample.tsx' });
  expect(result.messages.map((m) => m.ruleId)).toContain(ruleId);
});
