# Proposal

## Why

The pre-commit hook can replace a linked worktree's git index with the files of `nrwl/nx-ai-agents-config`. The commit then fails with `fatal: unable to read <sha>`, `git status` fails the same way, and the user's unstaged edits stay hidden in lint-staged's backup stash (beads:agentic-task-vy49, first reported on pabloimrik17/monolab#485).

The cause is now reproduced. In a linked worktree, git exports an absolute `GIT_INDEX_FILE` and `GIT_DIR` to the hook. The hook's `nx affected` gives its environment to the Nx daemon, either at spawn or by sending it to a running daemon. When the daemon finds its AI-config cache stale, it runs `git clone`, and the clone writes its own index over the path in `GIT_INDEX_FILE`.

## What Changes

- The pre-commit hook runs its Nx calls (`nx affected … -t lint:eslint:fix` and `-t lint:stylelint:fix`) without git's repository-local environment variables (the list `git rev-parse --local-env-vars` prints, which includes `GIT_INDEX_FILE` and `GIT_DIR`).
- Every other hook step keeps git's environment unchanged. lint-staged and `gitleaks --staged` need `GIT_INDEX_FILE` for `git commit -a` and `git commit <paths>`.
- No Nx setting changes and no dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-config`: adds a requirement that the Nx calls in the pre-commit hook run without git's repository-local environment, so no git subprocess Nx starts can write the commit's index.

## Impact

- Code: `lint-staged.config.ts` (the `affected()` helper).
- Developers: the first commit after the merge cleans the environment of a daemon that an older hook started. `nx daemon --stop` does the same at once.
- Other repositories: only monolab and its own extra checkouts run Nx from a pre-commit hook, so no other repository needs this fix.
