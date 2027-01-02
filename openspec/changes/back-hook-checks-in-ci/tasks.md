# Tasks

No task changes a package's exports, so no `attw` validation applies. Read design.md (Decisions) before each group.

## 1. Whole-repository formatting and knip

- [x] 1.1 Remove `lint:oxfmt` and `lint:oxfmt:fix` from the 7 packages that define them, and both the `lint:oxfmt` target default and `^lint:oxfmt` from `nx.json`. Add both scripts to the root `includedScripts`. Verify `pnpm nx show projects --withTarget lint:oxfmt` lists only `@m0n0lab/source`, and that `pnpm nx run @m0n0lab/source:lint:oxfmt` fails after a package file is badly formatted, twice in a row (no cache).
- [x] 1.2 In the `lint` job, run `pnpm run lint:oxfmt` and `pnpm run lint:knip` on every event, and drop them from the affected step and `lint:oxfmt` from the push step. Verify `mise x -- actionlint -pyflakes=` and `mise x -- zizmor --offline .` report nothing.

## 2. Naming checks

- [x] 2.1 Add `backmerge` to `validate-branch-name.config.cjs`. Verify `validate-branch-name --test` accepts `backmerge/main-e4cf938`, `renovate/pg-8.x`, `release-please--branches--main` and `develop`, and rejects `my-change`.
- [x] 2.2 Add the branch, commit and title steps to the `lint` job (design D2). Verify by running each command locally against real history: the head of a `renovate/*` branch, #471 and this branch pass; a scratch commit `fixed stuff` fails; `Fix the hooks (#1)` fails.

## 3. Renovate validator

- [x] 3.1 Add the step to the `lint` job (design D4) and delete `.github/workflows/renovate-config-validator.yml`. Verify the step's script locally: a diff without the listed files exits 0 without calling `pnpx`; an unknown option in `renovate.json` exits non-zero.
- [x] 3.2 In `openspec/changes/align-renovate-validator-pnpx-managers/tasks.md`, point task 1.2 at `.github/workflows/ci.yml`. Verify `git grep renovate-config-validator.yml` finds it only in the records of changes under `openspec/changes/`.

## 4. Plugin manifests

- [x] 4.1 Add the root script `lint:claude-plugins` (design D5), pinned to a version older than the repository's release age, and a step that runs it on every event. Verify it passes, that an unknown field in one `plugin.json` makes it exit non-zero, and that the `matchStrings` for `package.json` in `renovate.json` match the pin.

## 5. Hooks

- [x] 5.1 Remove knip from `lint-staged.config.ts`. Verify a commit no longer runs it.
- [x] 5.2 Add knip and the Nx command to `.husky/pre-push` (design D6). Verify, pushing scratch branches to a local bare repository:
    - A type error, a failing unit test and a knip failure each block the push.
    - From a linked worktree, a push that affects `@m0n0lab/plugin-experiments` leaves `git reflog`, `git status` and the branch unchanged.
    - A change to `apps/investlab` passes with 1Password locked and Docker stopped. If the machine's state cannot be set, run with an `op` stub that exits 1 and `DOCKER_HOST` set to a closed port, and record it.
- [x] 5.3 Describe in `README.md` what each hook runs, what CI repeats, and that browser unit tests need `pnpm run setup:browsers`. Verify `pnpm nx run @m0n0lab/source:lint:markdownlint` passes.

## 6. Releases

- [x] 6.1 Set `bump-minor-pre-major` at the top level of `release-please-config.json`. Verify with release-please's own versioning strategy, at the version the action bundles, that a breaking commit takes 0.2.0 to 0.3.0 and 2.0.1 to 3.0.0.
- [x] 6.2 State the 0.x rule and `Release-As: 1.0.0` in `RELEASE.md` (bump table) and in the breaking-change example of `README.md`. Verify the markdownlint target passes.
- [x] 6.3 Set `HUSKY: 0` in the `env` of the `prettify-pr` job, with a comment saying why. Verify that a commit and a push with `HUSKY=0` run no hook, and that `oxfmt` on the head of #471 leaves `oxfmt --check` green.

## 7. Integration

- [x] 7.1 Verify on this pull request that every new step runs and `main` is green.
- [x] 7.2 Record a negative test for each case, with a draft pull request whose branch and commits are created through the GitHub API, one violation at a time, and link each red `main` run in this pull request: branch name, commit, title, `nx.json` badly formatted, invalid `renovate.json`, invalid plugin manifest. Then correct the title without a commit, re-run and verify the title step passes. Close the drafts and delete their branches.
- [x] 7.3 Record the positive cases: a pull request that touches none of the Renovate files skips the validator with `main` green; the naming and formatting commands pass on the head of a current Renovate branch, of #471 after 6.3, of #472 (commits exempt; formatting after `oxfmt`) and of the open `develop` → `main` pull request (commits and title exempt).

## 8. Beads

Comparisons between repositories go only to Beads, never to this repository or its pull request.

- [x] 8.1 Append to the notes of agentic-task-v0if, without replacing them, the monolab table (group, hook, pull request, push, blocks, evidence, verdict), the general table (one row per repository, one column per group) and the rollout verdicts of the task's definition. Include OpenSpec validation as it runs since #527, and the new lessons: back-merge exemption, live title, git environment in pre-push, uncached root checks. Verify with `bd show agentic-task-v0if` that the earlier notes are intact.
- [x] 8.2 In the pre-push verdict, carry the comment of agentic-task-6f5k1: security checks are the clear content of that hook, and unit tests enter only where they are real unit tests; agentic-task-ijamb reviews one of them. Verify the verdict names both tasks.
- [x] 8.3 Update agentic-task-v0if.2 to agentic-task-v0if.13 with the verdicts that apply to each. Verify each one with `bd show`.
- [x] 8.4 Create one task: tell agents to use the `:since-last-run` scripts while they iterate. Create none for strict OpenSpec validation, and note on agentic-task-v0if.1 that agentic-task-lkolf.4 did it. Verify with `bd search` that no duplicate exists.

## Workflow follow-up

- At merge, close agentic-task-bl7q, agentic-task-bffb, agentic-task-3fld, agentic-task-ahyd, agentic-task-6c2p.19 and agentic-task-6c2p.29 with a link to the pull request. Leave agentic-task-i2bn.2 open with only the formatting of files Renovate rewrites.
- On the next release, check that `prettify-pr` pushes its commit and that the release pull request is green.
- Archive this change after the merge.
- With the archive, correct the Purpose of the `codebase-intelligence` spec: knip is no longer "unchanged". A delta cannot change a Purpose.
