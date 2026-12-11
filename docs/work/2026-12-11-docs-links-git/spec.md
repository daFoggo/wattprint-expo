# Spec: docs link check reads the file list from git

Lane M. Problem: `scripts/docs-links.test.ts` passed locally and failed in CI twice (a web file name on
2026-12-09, the Firebase config file on 2026-12-11) because it walked the disk, so a git-ignored local file
satisfied a doc path that a fresh checkout lacks.

Requirements:
1. The set of existing repo paths comes from git: tracked plus untracked-not-ignored files and their
   directories. A git-ignored file never satisfies a doc path.
2. Paths under `node_modules/` still check the disk (CI installs them).
3. The Firebase config file (google-services.json) is a documented, per-machine, git-ignored file: listed with the other generated paths.
4. The checker's self-tests keep passing; the fixture file list has the same shape as the real one.

Areas of concern: relative code paths (dot-slash and dot-dot-slash) and markdown links still check the disk; a git-ignored file
named only by a relative markdown link would still pass locally.
