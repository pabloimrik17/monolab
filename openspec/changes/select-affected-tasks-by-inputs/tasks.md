# Tasks

## 1. Audit inputs

- [x] 1.1 For each target in scope (CI: `lint:eslint`, `lint:stylelint`, `lint:oxfmt`, `test:coverage`, `typecheck`, `test:mutation`; lint-staged: `lint:eslint:fix`, `lint:stylelint:fix`; root `*:affected`: `test`, `test:unit`, `test:types`, `test:integration`, `test:integration-platform`, `test:mutation`), write `NX_DAEMON=false pnpm nx show target inputs <project>:<target>` to a file for every project that has it. Verify: one audit row per target, listing what the command reads and which of those files the inputs miss.

## 2. Fix inputs

- [x] 2.1 Add `^production` to `targetDefaults` `lint:eslint` and `lint:eslint:fix` inputs in `nx.json`. Verify: `NX_DAEMON=false pnpm nx show target inputs @m0n0lab/investlab:lint:eslint` lists `packages/investlab-core/src` files, and `nx run-many -t lint:eslint` passes.
- [x] 2.2 Fix each other gap from 1.1 in that target's inputs. Candidates: `apps/green-beard` `typecheck` and `packages/ts-configs/tsconfig.node24.json` (design D3). Verify each fix with `nx show target inputs` on the affected project.

## 3. Compare legacy and task selection

- [x] 3.1 For PRs #448, #464, #460, #465, #463, #449 and #480, run `NX_DAEMON=false NX_NO_CLOUD=true NX_LEGACY_AFFECTED=<true|false> pnpm exec nx affected -t <targets of 1.1> --base=<merge>^1 --head=<merge> --graph=<file>.json` and diff the keys of `.tasks.tasks`. Verify: one table row per PR with legacy count, task count and the dropped tasks.
- [x] 3.2 Do the same with `--files` probes: a `packages/investlab-core` source file, a `packages/vitest-config` file, `eslint.config.ts`, `vitest.config.ts`, `packages/ts-configs/tsconfig.node24.json`, `pnpm-lock.yaml`. Verify: one table row per probe; the lockfile row drops nothing.
- [x] 3.3 Justify each dropped task: none of the files its command reads changed. A dropped task that reads a changed file goes back to 2.2. If a gap cannot be fixed in inputs, stop: keep `affected.legacy` and return the task to the human (design D4). Verify: every dropped task has a reason in the table.

## 4. Drop legacy selection

- [x] 4.1 Remove the `affected` key from `nx.json`. Verify: `nx affected` without `NX_LEGACY_AFFECTED` gives the task-mode counts of 3.1 for one sampled PR, and `pnpm nx run-many -t typecheck test:unit` run twice reads every task from cache the second time.

## 5. Deliver

- [x] 5.1 `openspec validate select-affected-tasks-by-inputs --strict` and `openspec validate --changes` pass.
- [x] 5.2 Put the audit findings and the comparison table in the body of PR #495, push, and verify that CI is green.
- [x] 5.3 Comment on agentic-task-647o, agentic-task-ep3j and agentic-task-q681 with the lessons learned and links to PR #495 and the `ci-task-caching` spec. Verify: `bd show <id>` shows the comment.

## Workflow follow-up

- Archive the change after the pull request merges, syncing the `ci-task-caching` and `coverage-reporting` deltas into `openspec/specs/`.
