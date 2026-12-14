import fs from 'node:fs';
import path from 'node:path';

import { root, srcDir, walk } from './guard-utils';

// Data waits are skeletons shaped like their section (.claude/rules/ui.md). A spinner is only for a pressed button.
const files = walk(srcDir).filter(
  (file) =>
    /\.tsx$/.test(file) &&
    !file.includes('.test.') &&
    !file.includes(path.join('components', 'ui')),
);

test('no screen waits for data behind a spinner or a generic loading block', () => {
  const found = files.filter((file) =>
    /ActivityIndicator|LoadingState/.test(fs.readFileSync(file, 'utf8')),
  );
  expect(found.map((file) => path.relative(root, file))).toEqual([]);
});
