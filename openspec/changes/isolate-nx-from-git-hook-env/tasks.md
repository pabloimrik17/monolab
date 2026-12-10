# Tasks

## 1. Reproduce with the real hook

- [x] 1.1 In a throwaway linked worktree of this repo: stop its daemon (`pnpm nx daemon --stop`), delete `$TMPDIR/nx-ai-agents-config`, then commit a staged `.ts` change. Verify that `git ls-files | wc -l` drops and `git status` fails with `unable to read`. If the clone does not trigger, record that and confirm the mechanism by checking `GIT_INDEX_FILE` in the daemon's environment (`ps eww <daemon-pid>`). Recover with `git read-tree` from the backup stash's second parent.

## 2. Scrub git's environment for the Nx calls

- [x] 2.1 In `lint-staged.config.ts`, read `git rev-parse --local-env-vars` once and make `affected()` prefix its command with `env -u <VAR>` for each name. Add a one-line comment on why. Verify `pnpm exec lint-staged --config lint-staged.config.ts --debug` (or a dry commit) shows the prefixed command, with `nx` resolved from lint-staged's PATH.
- [ ] 2.2 Repeat 1.1 with the fix. Verify that the commit succeeds, that `git ls-files | wc -l` equals `git ls-tree -r HEAD | wc -l` plus the files the commit added, and that `ps eww <daemon-pid>` shows no `GIT_INDEX_FILE`.
- [ ] 2.3 Run a partial commit (`git commit <path>` with another file also staged) on a file that eslint's `--fix` rewrites. Verify that the committed blob has the fix and that the other staged file stays staged.
- [ ] 2.4 Verify that the hook's Nx steps select the same projects as before. Compare the `nx affected` output for one staged file, with and without the fix.

## 3. Rollout

- [ ] 3.1 In the PR description, note that a daemon an older hook started is cleaned on the first commit after the merge, or at once with `pnpm nx daemon --stop`. Verify that the note is present.

## Workflow follow-up

- Archive the change after review, syncing the delta into `openspec/specs/project-config/spec.md`.
