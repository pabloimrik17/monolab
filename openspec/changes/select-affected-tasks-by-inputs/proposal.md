# Proposal

## Why

Nx 24 `nx affected -t` selects only the tasks whose inputs a change reaches. `nx.json` still sets `"affected": { "legacy": true }` (added by `nx migrate` in #480), so CI and lint-staged run every task of each affected project. Task selection is where Nx is going, but a target whose inputs miss a file it reads is then silently skipped. On develop (89acc125) a source change in `packages/investlab-core` drops the `lint:eslint` of 9 dependent projects in task mode, although ESLint is type-aware and reads dependency types; the same missing input already gives stale `lint:eslint` cache hits today.

Task: beads:agentic-task-cyu7.

## What Changes

- Audit the inputs of every target run through `nx affected`: CI (`lint:eslint`, `lint:stylelint`, `lint:oxfmt`, `test:coverage`, `typecheck`, `test:mutation`), lint-staged (`lint:eslint:fix`, `lint:stylelint:fix`) and the root `*:affected` scripts (`test`, `test:unit`, `test:types`, `test:integration`, `test:integration-platform`, `test:mutation`).
- Add `^production` to the inputs of `lint:eslint` and `lint:eslint:fix`; fix every other gap the audit finds in the target's inputs.
- Compare legacy and task selection on merged PRs #448, #464, #460, #465, #463, #449, #480 and on config and shared-source probes; justify every task task mode drops. The table goes in the pull request.
- Remove the `affected` key from `nx.json`, as the last step.
- Reword the `coverage-reporting` requirement that the Codecov matrix equal the packages tested: under task selection the matrix stays a superset of them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ci-task-caching`: adds that `nx affected` selects by task inputs, so a missing input is a selection bug as well as a cache bug, and that targets reading their dependencies list them as inputs.
- `coverage-reporting`: the packages detected for upload include every package `nx affected -t test:coverage` tested, instead of being identical to them.

## Impact

- `nx.json`: `targetDefaults` inputs and the `affected` key. Possibly a `project.json` whose target overrides inputs (`apps/green-beard` `typecheck`).
- CI (`.github/workflows/ci.yml`), the pre-commit hook (`lint-staged.config.ts`) and the root `*:affected` scripts select fewer tasks; no file of theirs changes.
- `lint:eslint` cache misses when a dependency changes, which is the correct result.
- No package export, peer dependency or published artifact changes.
