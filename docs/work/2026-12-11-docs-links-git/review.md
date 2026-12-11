# Review: docs link check reads the file list from git

Base `26b10ab`. R1 (full, sdlc:reviewer): must 0, should 1, minor 1. Verdict fix 1.

| # | Finding | Fix |
| --- | --- | --- |
| 1 | No self-test fails if the disk check comes back (Should) | self-test: a file on disk but not in the list is missing |
| 2 | `git ls-files` without `-z` drops non-ASCII paths (Minor) | `-z`, split on NUL |

The spec itself named paths the checker could not resolve; reworded. Single fix pass, no R2: both fixes are
test-only lines checked by the run (141/141).
