// Layout rules that lint cannot express (R6-R10 and R13 in docs/architecture.md). Each check is a pure
// function over `path under src -> source`, run on the real tree and on a violating sample.
import fs from 'fs';
import path from 'path';

import { scan, srcDir, walk } from './guard-utils';

type Tree = Record<string, string>;

const isTest = (file: string) => /\.test\.[jt]sx?$/.test(file);
const isShipping = (file: string) =>
  /\.tsx?$/.test(file) && !isTest(file) && !/(^|\/)__tests__\/|^test\//.test(file);
const stem = (file: string) => path.posix.basename(file).split('.')[0];

// R6: a .tsx directly in a screen area (other than screens/layout) is one screen: `*-screen.tsx` with a single `XxxScreen` export.
const screenFiles = (tree: Tree) =>
  Object.keys(tree).flatMap((file) => {
    if (
      !/^screens\/[^/]+\/[^/]+\.tsx$/.test(file) ||
      file.startsWith('screens/layout/') ||
      isTest(file)
    )
      return [];
    if (!file.endsWith('-screen.tsx'))
      return [`${file}: a screen area holds only *-screen.tsx files; move UI to components/`];
    const exported = scan(tree[file]).code.match(/^export\b.*$/gm) ?? [];
    return exported.length === 1 && /^export function [A-Z]\w*Screen\b/.test(exported[0])
      ? []
      : [`${file}: exactly one named export, \`export function XxxScreen\``];
  });

// R7: a route re-exports its screen, or is a `XxxRoute` wrapper that reads the route params.
const RE_EXPORT =
  /^\s*export \{ \w+Screen as default \} from '@\/screens\/[a-z-]+\/[a-z-]+-screen';\s*$/;
const routeShape = (tree: Tree) =>
  Object.keys(tree).flatMap((file) => {
    if (!/^app\/.*\.tsx$/.test(file) || /\/_layout[.]|\+native-intent/.test(file)) return [];
    const { code } = scan(tree[file]);
    const wrapper =
      /useLocalSearchParams/.test(code) &&
      /^export default function \w+Route\(/m.test(code) &&
      (code.match(/^export\b/gm) ?? []).length === 1;
    return RE_EXPORT.test(code) || wrapper
      ? []
      : [`${file}: use \`export { XScreen as default } from\`, or a XxxRoute that reads params`];
  });

// R8: screens/layout holds only what app layouts, or two screen areas, actually share.
const layoutShared = (tree: Tree) =>
  Object.keys(tree).flatMap((file) => {
    if (!/^screens\/layout\/[^/]+\.tsx?$/.test(file) || !isShipping(file)) return [];
    const specifier = `'@/${file.replace(/\.tsx?$/, '')}'`;
    const importers = Object.keys(tree).filter((f) => isShipping(f) && tree[f].includes(specifier));
    const areas = new Set(
      importers.flatMap((f) => {
        const area = /^screens\/([^/]+)\//.exec(f)?.[1];
        return area && area !== 'layout' ? [area] : [];
      }),
    );
    return importers.some((f) => f.startsWith('app/') || f.startsWith('screens/layout/')) ||
      areas.size >= 2
      ? []
      : [`${file}: imported by neither app nor two screen areas; move it next to its one user`];
  });

// R9: one feature owns each endpoint. The privacy export also reads the first four.
const EXPORTED_BY_PRIVACY = [
  '/homes/current',
  '/homes/current/members',
  '/users/me',
  '/users/me/preferences',
];
const endpoints = (source: string) => {
  const consts = Object.fromEntries(
    [...source.matchAll(/const (\w+) = '(\/[^']*)'/g)].map((m) => [m[1], m[2]]),
  );
  return scan(source)
    .literals.map((literal) =>
      literal
        .replace(/\$\{(\w+)\}/g, (all, name: string) => consts[name] ?? all)
        .replace(/\$\{[^}]*\}/g, ':')
        .replace(/(\?|\$\{).*$/s, ''),
    )
    .filter((literal) => /^\/[a-z]/.test(literal));
};
const endpointOwners = (tree: Tree) => {
  const owners = new Map<string, Set<string>>();
  for (const [file, source] of Object.entries(tree)) {
    const feature = /^features\/([^/]+)\/api\.ts$/.exec(file)?.[1];
    if (!feature) continue;
    for (const endpoint of endpoints(source)) {
      if (feature === 'privacy' && EXPORTED_BY_PRIVACY.includes(endpoint)) continue;
      owners.set(endpoint, (owners.get(endpoint) ?? new Set()).add(feature));
    }
  }
  return [...owners]
    .filter(([, features]) => features.size > 1)
    .map(([endpoint, features]) => `${endpoint}: called by ${[...features].sort().join(' and ')}`);
};

// R10: kebab-case paths; tests sit in `__tests__/` next to what they test and are named after it.
const SEGMENT = /^(\([a-z-]+\)|\[[a-z]+\](\.tsx)?|__tests__|[_+]?[a-z0-9]+([-.][a-z0-9]+)*)$/;
const fileNames = (tree: Tree) =>
  Object.keys(tree).flatMap((file) =>
    file.split('/').every((segment) => SEGMENT.test(segment)) ? [] : [`${file}: not kebab-case`],
  );

const testPlacement = (tree: Tree) =>
  Object.keys(tree).flatMap((file) => {
    const inTests = /(^|\/)__tests__\//.test(file);
    if (!isTest(file))
      return inTests ? [`${file}: __tests__ holds only *.test files (Jest runs them all)`] : [];
    const match = /^(?:(.*)\/)?__tests__\/[^/]+$/.exec(file);
    if (!match) return [`${file}: tests live in a __tests__/ folder next to the code`];
    const dir = match[1] ?? '';
    const name = stem(file);
    const hasSource = Object.keys(tree).some(
      (f) => (!dir || f.startsWith(`${dir}/`)) && isShipping(f) && stem(f) === name,
    );
    // A test may cover a subfolder, or, outside screens, its whole folder (`skin.test`).
    const folder =
      (!dir.startsWith('screens/') && path.posix.basename(dir) === name) ||
      Object.keys(tree).some((f) => f.startsWith(`${dir}/${name}/`) && !isTest(f));
    return hasSource || folder ? [] : [`${file}: no source named ${name} beside it`];
  });

// R13: every store says whose data it holds; the signed-in user's is reset on sign-out.
const STORES: Record<string, 'session' | 'device' | 'transient' | { reset: string }> = {
  'auth-store': 'session',
  'copilot-thread-store': { reset: 'useCopilotThreadStore.getState().reset()' },
  'preferences-store': 'device',
  'push-prompt-store': { reset: 'usePushPromptStore.getState().reset()' },
  'settled-actions-store': { reset: 'useSettledStore.getState().clear()' },
  'snackbar-store': 'transient',
};
const storeScopes = (tree: Tree) => {
  const session = tree['lib/auth/session.ts'] ?? '';
  const cleared = /function clearUserScope\(\)[^{]*\{([\s\S]*?)^\}/m.exec(session)?.[1] ?? '';
  return Object.keys(tree).flatMap((file) => {
    const name = /^stores\/([^/]+-store)\.ts$/.exec(file)?.[1];
    if (!name) return [];
    const scope = STORES[name];
    if (!scope) return [`${file}: classify it in STORES (structure.test.ts)`];
    return typeof scope === 'string' || cleared.includes(scope.reset)
      ? []
      : [`${file}: user data, so clearUserScope() must call ${scope.reset}`];
  });
};

// R14: shipping files in src/ never import test libraries or src/test/ helpers.
const TEST_IMPORT = /from\s+['"](?:@testing-library\/|@\/test\/)/;
const noTestImportsInShipping = (tree: Tree) =>
  Object.keys(tree).flatMap((file) =>
    isShipping(file) && TEST_IMPORT.test(scan(tree[file]).code)
      ? [
          `${file}: shipping code must not import @testing-library/* or @/test/* (move to src/test/)`,
        ]
      : [],
  );

const tree: Tree = Object.fromEntries(
  walk(srcDir).map((full) => [
    path.relative(srcDir, full).split(path.sep).join('/'),
    /\.(tsx?|json)$/.test(full) ? fs.readFileSync(full, 'utf8') : '',
  ]),
);

const screen = 'export function HomeScreen() {}';
const api = (endpoint: string) => `apiClient.request('${endpoint}', {});`;
const session = 'export function clearUserScope(): void {\n  queryClient.clear();\n}\n';

test.each<[string, (t: Tree) => string[], Tree[]]>([
  [
    'R6 screen files',
    screenFiles,
    [
      { 'screens/home/header.tsx': screen },
      { 'screens/home/home-screen.tsx': `${screen}\nexport const extra = 1;` },
      { 'screens/home/home-screen.tsx': `export default function HomeScreen() {}` },
    ],
  ],
  [
    'R7 route shape',
    routeShape,
    [
      {
        'app/(app)/home.tsx': 'export default function HomeRoute() {\n  return <HomeScreen />;\n}',
      },
      {
        'app/plan.tsx': `import { X } from '@/screens/plan/x-screen';\nexport default X;`,
      },
    ],
  ],
  [
    'R8 layout sharing',
    layoutShared,
    [
      {
        'screens/layout/card.tsx': '',
        'screens/now/now-screen.tsx': `import x from '@/screens/layout/card';`,
      },
    ],
  ],
  [
    'R9 endpoint ownership',
    endpointOwners,
    [
      {
        'features/a/api.ts': api('/billing/current'),
        'features/b/api.ts': "const BASE = '/billing';\napiClient.request(`${BASE}/current`, {});",
      },
    ],
  ],
  ['R10 file names', fileNames, [{ 'features/a/myThing.ts': '' }, { 'i18n/en_US.json': '' }]],
  [
    'R10 test placement',
    testPlacement,
    [
      { 'lib/time.ts': '', 'lib/time.test.ts': '' },
      { 'lib/__tests__/helpers.ts': '' },
      { 'lib/time.ts': '', 'lib/__tests__/clock.test.ts': '' },
      { 'screens/plan/__tests__/plan.test.tsx': '' },
    ],
  ],
  [
    'R13 store scopes',
    storeScopes,
    [
      { 'stores/cart-store.ts': '', 'lib/auth/session.ts': session },
      { 'stores/push-prompt-store.ts': '', 'lib/auth/session.ts': session },
    ],
  ],
  [
    'R14 no test imports in shipping src',
    noTestImportsInShipping,
    [
      {
        'screens/home/components/fx.tsx': "import { render } from '@testing-library/react-native';",
      },
      { 'screens/home/components/fx.tsx': "import { renderWithProviders } from '@/test/render';" },
    ],
  ],
])('%s: the tree passes and each violation is reported', (_rule, check, violations) => {
  expect(check(tree)).toEqual([]);
  for (const violation of violations) expect(check(violation)).toHaveLength(1);
});
