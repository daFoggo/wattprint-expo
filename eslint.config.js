// https://docs.expo.dev/guides/using-eslint/
/* global __dirname */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

const { boundaryConfigs, listFeatures } = require('./eslint.boundaries');

const tests = ['**/__tests__/**', '**/*.test.{ts,tsx}', 'src/test/**'];

const noForwardRef = {
  selector: "ImportDeclaration[source.value='react'] ImportSpecifier[imported.name='forwardRef']",
  message:
    'Take `ref` as a prop (docs/components.md); forwardRef is only for vendored src/components/ui.',
};

const noDynamicImport = [
  'ImportExpression[source.value=/^@\\x2F/]',
  "CallExpression[callee.name='require'][arguments.0.value=/^@\\x2F/]",
].map((selector) => ({
  selector,
  message: 'Use a static import: import() and require() of @/ paths bypass the boundaries.',
}));

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  ...boundaryConfigs(listFeatures()),
  {
    // Type-aware rule: fails on use of anything marked @deprecated in the installed typings.
    files: ['src/**/*.{ts,tsx}'],
    // Vendored gluestack code keeps its upstream API (forwardRef, ElementRef, ...).
    ignores: ['src/components/ui/**', '!src/components/ui/skin/**'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: __dirname } },
    rules: { '@typescript-eslint/no-deprecated': 'error' },
  },
  {
    // docs/components.md: own components take `ref` as a prop; vendored gluestack keeps upstream forwardRef.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/**', '!src/components/ui/skin/**'],
    rules: { 'no-restricted-syntax': ['error', noForwardRef] },
  },
  {
    // A dynamic import would bypass the boundaries above, which only see import declarations.
    // Replaces the rule options of the block above, so it repeats the forwardRef ban.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/**', '!src/components/ui/skin/**', ...tests],
    rules: { 'no-restricted-syntax': ['error', noForwardRef, ...noDynamicImport] },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['src/components/ui/**', ...tests],
    rules: { 'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }] },
  },
  {
    // Packages, then `@/`, then relative; `import` is the plugin eslint-config-expo registers.
    files: ['**/*.{js,ts,tsx}'],
    ignores: ['src/components/ui/**', '!src/components/ui/skin/**'],
    rules: {
      'import/order': [
        'error',
        {
          groups: [['builtin', 'external'], 'internal', ['parent', 'sibling', 'index']],
          pathGroups: [{ pattern: '@/**', group: 'internal' }],
          pathGroupsExcludedImportTypes: ['builtin'],
          'newlines-between': 'always',
        },
      ],
    },
  },
  {
    ignores: [
      'dist/*',
      'android/*',
      'ios/*',
      '.expo/*',
      '.github/modernize/**', // written by an IDE extension, git-ignored
      '.claude/worktrees/**',
      'expo-env.d.ts',
      'src/uniwind-types.d.ts',
      // Browser scripts of the static design mock, not app code.
      'docs/design-system/**',
    ],
  },
]);
