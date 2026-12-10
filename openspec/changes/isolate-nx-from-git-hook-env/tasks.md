# Tasks

## 1. Reproduce with the real hook

- [x] 1.1 In a throwaway linked worktree of this repo: stop its daemon (`pnpm nx daemon --stop`), delete `/tmp/nx-ai-agents-config`, then commit a staged `.ts` change. Verify that `git ls-files | wc -l` drops and `git status` fails with `unable to read`. If the clone does not trigger, record that and confirm the mechanism by checking `GIT_INDEX_FILE` in the daemon's environment (`ps eww <daemon-pid>`). Recover with `git read-tree` from the backup stash's second parent.
      Observed: bug reproduced on the first try. Commit failed at lint-staged with "Failed to stage changes from tasks". `git ls-files` listed 172 entries against 1860 in HEAD. `git status` failed with `unable to read <sha>`. The daemon's environment held the worktree's absolute `GIT_INDEX_FILE`. `git read-tree` from the backup stash's second parent recovered the index.

## 2. Scrub git's environment for the Nx calls

- [x] 2.1 In `lint-staged.config.ts`, read `git rev-parse --local-env-vars` once and make `affected()` prefix its command with `env -u <VAR>` for each name. Add a one-line comment on why. Verify `pnpm exec lint-staged --config lint-staged.config.ts --debug` (or a dry commit) shows the prefixed command, with `nx` resolved from lint-staged's PATH.
- [x] 2.2 Repeat 1.1 with the fix. Verify that the commit succeeds, that `git ls-files | wc -l` equals `git ls-tree -r HEAD | wc -l` plus the files the commit added, and that `ps eww <daemon-pid>` shows no `GIT_INDEX_FILE`.
      Observed: commit succeeded, with `ls-files` and `ls-tree` both at 1860. The AI-config clone ran again during the commit. The daemon's environment had no `GIT_INDEX_FILE` and no `GIT_DIR`.
- [x] 2.3 Run a partial commit (`git commit <path>` with another file also staged) on a file that eslint's `--fix` rewrites. Verify that the committed blob has the fix and that the other staged file stays staged.
      Observed: `git commit <path>` with another file staged. The `prefer-const` fix from `eslint --fix` landed in the committed blob, and the other file stayed staged.
- [x] 2.4 Verify that the hook's Nx steps select the same projects as before. Compare the `nx affected` output for one staged file, with and without the fix.
      Observed: `nx show projects --affected` selected the same projects with and without the scrub, for two different files.

## 3. Rollout

- [x] 3.1 In the PR description, note that a daemon an older hook started is cleaned on the first commit after the merge, or at once with `pnpm nx daemon --stop`. Verify that the note is present.

## Workflow follow-up

- Archive the change after review, syncing the delta into `openspec/specs/project-config/spec.md`.
