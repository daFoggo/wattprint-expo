// Import boundaries (see docs/architecture.md): app -> screens -> shell -> features -> components
// -> lib, stores, hooks, i18n. Core `no-restricted-imports` with `regex` patterns (regex is tested
// against the import source).
// A later config object replaces the options of an earlier one for the same rule, so each block
// below lists everything it forbids; where two blocks match a file, the later one is a superset.

/* global __dirname */
const fs = require('fs');
const path = require('path');

// Shipping code only: tests mock the API layer and import it directly.
const TESTS = ['**/__tests__/**', '**/*.test.{ts,tsx}', 'src/test/**'];

const API_CLIENT = {
  name: '@/lib/auth/session',
  importNames: ['apiClient'],
  message: 'apiClient is used only in features/<name>/api.ts',
};

// `@/x` and `../x` (any depth) for the given top-level source folders. The relative form also
// catches `../../screens/x` from a nested file, and a sibling `../components` from src/lib; it can
// over-match a same-named nested folder (e.g. src/lib/app/), which is accepted to keep the rule simple.
const toFolders = (folders) => {
  const group = folders.join('|');
  return [`^@/(${group})(/|$)`, `^(\\.\\./)+(${group})(/|$)`];
};

const patterns = (list, message) => list.map((regex) => ({ regex, message }));

const rule = (options) => ({ 'no-restricted-imports': ['error', options] });

// One scope: `forbidden` binds every file; shipping code also gets `shipping` and the apiClient ban.
const scope = (files, forbidden, message, { shipping = [], ignores = [] } = {}) => [
  { files, rules: rule({ patterns: patterns(forbidden, message) }) },
  {
    files,
    ignores: [...TESTS, ...ignores],
    rules: rule({
      patterns: [...patterns(forbidden, message), ...shipping],
      paths: [API_CLIENT],
    }),
  },
];

function listFolders(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

const listFeatures = (srcDir = path.join(__dirname, 'src')) =>
  listFolders(path.join(srcDir, 'features'));

const listScreenAreas = (srcDir = path.join(__dirname, 'src')) =>
  listFolders(path.join(srcDir, 'screens'));

const files = (folder) => [`src/${folder}/**/*.{ts,tsx,js,jsx}`];

function boundaryConfigs(features, areas = listScreenAreas()) {
  // Screens and shell reach a feature's data through its queries and hooks.
  const noFeatureApi = features.length
    ? patterns(
        [`^@/features/(${features.join('|')})/api$`],
        "Use the feature's queries or hooks, not its api module",
      )
    : [];
  const lower = ['app', 'screens', 'shell'];

  return [
    ...features.flatMap((name) =>
      scope(
        files(`features/${name}`),
        [
          ...toFolders(lower),
          // Another feature: `@/features/<other>` (lookahead keeps the feature's own path allowed).
          `^@/features/(?!${name}(/|$))`,
          // Inside a feature use `./` or `@/features/${name}/...`, never `../`.
          '^\\.\\./',
        ],
        `A feature must not import app, screens, shell or another feature; inside ${name} use ./ or @/features/${name}/..., never ../`,
        { ignores: [`src/features/${name}/api.ts`] },
      ),
    ),
    ...scope(
      [...files('lib'), ...files('stores'), ...files('hooks'), ...files('i18n')],
      toFolders(['components', 'features', ...lower]),
      'lib, stores, hooks and i18n must not import UI, features, shell, screens or app',
    ),
    ...scope(
      ['src/env.ts'],
      [
        ...toFolders(['components', 'features', ...lower]),
        '^\\./(components|features|screens|shell|app)(/|$)',
      ],
      'env must not import UI, features, shell, screens or app',
    ),
    ...scope(
      files('components'),
      [
        ...toFolders(['features', ...lower, 'stores']),
        ...toFolders(['lib/auth', 'lib/http']),
        '^@/components/ui/skin(/|$)',
      ],
      'components must not import features, shell, screens, app, stores, lib/auth, lib/http or ui/skin',
      { ignores: ['src/components/ui/**'] },
    ),
    ...scope(
      ['src/components/ui/!(skin)/**/*.{ts,tsx,js,jsx}', 'src/components/ui/*.{ts,tsx,js,jsx}'],
      [...toFolders(['features', ...lower]), ...toFolders(['lib/auth', 'lib/http'])],
      'components/ui must not import features, shell, screens, app, lib/auth or lib/http',
    ),
    ...scope(
      files('components/ui/skin'),
      [
        '^@/components/(?!ui/skin(/|$))',
        '^(\\.\\./)+components(/|$)',
        ...toFolders(['features', ...lower, 'lib', 'stores', 'hooks', 'i18n']),
        '^@/env$',
      ],
      'components/ui/skin must not import from app layers (it defines pure style tokens only)',
    ),
    ...scope(
      files('shell'),
      [...toFolders(['app', 'screens']), '^\\.\\./'],
      'shell must not import app or screens; use @/ paths, never ../',
      { shipping: noFeatureApi },
    ),
    ...scope(
      files('screens'),
      toFolders(['app']),
      'screens must not import app (routes render screens, not the other way round)',
      { shipping: noFeatureApi },
    ),
    ...scope(
      files('screens/layout'),
      [...toFolders(['app']), '^@/screens/(?!layout(/|$))', '^\\.\\./'],
      'screens/layout must not import app or another screen area; use @/ paths, never ../',
      { shipping: noFeatureApi },
    ),
    ...areas
      .filter((area) => area !== 'layout')
      .flatMap((area) =>
        scope(
          files(`screens/${area}`),
          [...toFolders(['app']), `^@/screens/(?!layout(/|$)|${area}(/|$))`, '^\\.\\./'],
          `screens/${area} must not import app or another screen area (shared layout chrome lives in src/screens/layout); use @/ paths, never ../`,
          { shipping: noFeatureApi },
        ),
      ),
    ...scope(
      files('app'),
      [
        '^@/features(/|$)',
        '^(\\.\\./)+(features|screens)(/|$)',
        // Routes render a `*-screen`; layouts may also import app-wired chrome from `screens/layout`.
        '^@/screens/(?!layout/)[^/]+/(?![^/]+-screen$)',
      ],
      'app imports only *-screen modules (or screens/layout chrome), and no features',
    ),
  ];
}

module.exports = { boundaryConfigs, listFeatures, listScreenAreas };
