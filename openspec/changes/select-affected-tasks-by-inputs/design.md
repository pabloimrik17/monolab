# Design

## Context

See `proposal.md` (Why). Current state on develop (89acc125), measured in the grill with `NX_DAEMON=false NX_NO_CLOUD=true NX_LEGACY_AFFECTED=<true|false> pnpm exec nx affected -t lint:eslint lint:stylelint lint:oxfmt test:coverage typecheck test:mutation --files=<file> --graph=<out>.json`:

| Probe | Legacy | Task | Dropped by task mode |
| --- | --- | --- | --- |
| `packages/investlab-core/src/data/shared/dto/api-error.dto.ts` | 44 | 34 | 9 dependents' `lint:eslint` (gap), `investlab:lint:stylelint` (fine) |
| `eslint.config.ts` | 101 | 49 | tests, typecheck, oxfmt, stylelint, build (fine) |
| `pnpm-lock.yaml` | 101 | 101 | none |

What the inputs look like today:

- `lint:eslint` and `lint:eslint:fix`: `["default", "{workspaceRoot}/eslint.config.ts"]`, no `^` input. Explicit inputs drop Nx's implicit dependency hashing, and `dependsOn: ["^build"]` does not add it.
- Every `test*` target and `test:mutation` already list `^production`; `test:mutation` also lists `stryker.config.base.mjs`, which every `stryker.config.mjs` imports.
- The plugin-inferred `typecheck` lists dependency `.d.ts` outputs and `tsconfig` files; `apps/investlab` overrides it with `^production`; `apps/green-beard` overrides it with `["default"]` only.
- `sharedGlobals` lists `packages/ts-configs/tsconfig.node.*.json`, which does not match `tsconfig.node24.json`. Five projects extend that preset by relative path and `tsconfig.node.tooling.json` extends it.
- `nx show projects --affected`, which builds the Codecov matrix, returns the same projects in both modes.

## Goals / Non-Goals

**Goals:**

- Every task that legacy mode selects and task mode drops is justified: nothing it reads changed.
- Fix gaps in the inputs of the target that misses them, so selection and cache agree.

**Non-Goals:**

- Narrowing what a `pnpm-lock.yaml` change selects: it stays in `sharedGlobals`.
- Changing the Codecov matrix or the upload steps in `ci.yml`.
- smile, picossi-front and iot-platform-frontend (agentic-task-647o, agentic-task-ep3j, agentic-task-q681).

## Decisions

**D1. `^production` in `lint:eslint` and `lint:eslint:fix` (human).** It is the input the test targets already use. `production` equals `default` here, so test files of a dependency also select dependents' lint. That is wider than needed, but stays consistent with the test targets. Alternatives: `dependentTasksOutputFiles` on `.d.ts` only. Rejected because ESLint resolves workspace packages through their `exports`, and those point at source in some packages, not only at built types.

**D2. Audit by resolved inputs, prove by comparison (human).** For each target in scope, `NX_DAEMON=false pnpm nx show target inputs <project>:<target>`, written to a file, gives the files Nx hashes. The comparison of both modes on the sampled PRs and probes is the proof. A dropped task is justified only when none of the files its command reads changed. A PR is compared with base `<merge commit>^1` and head `<merge commit>`.

**D3. Known candidate gaps, found while writing this proposal (mine).** Each is confirmed or cleared by the comparison, not fixed on suspicion:
- `apps/green-beard` `typecheck` has inputs `["default"]`, but its `vitest.config.ts` imports `@m0n0lab/vitest-config`. Probe a `packages/vitest-config` source file. If its typecheck is dropped, add `^production` in `apps/green-beard/project.json`.
- `packages/ts-configs/tsconfig.node24.json` is outside `sharedGlobals`. Use it as the ts-configs preset probe. If a dependent's task reading it is dropped, add the file to `sharedGlobals`, next to the other presets.

**D4. An unfixable gap keeps legacy mode (human).** A gap is fixed in inputs, never by keeping legacy mode. If a gap cannot be fixed in inputs, the pull request keeps `affected.legacy` and the task returns to the human.

**D5. Remove the `affected` key last (human),** in the same pull request, once the comparison is clean.

**D6. Reword `coverage-reporting` (mine, a deviation).** The definition named only `ci-task-caching`. But `coverage-reporting` requires the Codecov matrix to be identical to the packages `nx affected -t test:coverage` tested, and task mode breaks that. In the `eslint.config.ts` probe, every project is affected and no test runs. CI already tolerates a package without a report: the download continues on error and the upload does not fail CI. So the matrix stays unchanged, a non-goal, and the requirement is reworded to "includes" instead of left false. The "Nx base SHA is consistent" scenario also drops its line "both commands return identical affected package lists": in task mode `nx show projects --affected` and `nx affected -t test:coverage` no longer give identical lists (an `eslint.config.ts`-only change affects every project but runs no test), so the line would be false.

**D7. Evidence lives in the pull request (mine).** The comparison table and the audit findings go in the PR body. The comparison script and graph files stay out of the repository: they serve this migration once.

**D8. Nothing to change in lint-staged, `ci.yml` or root scripts (mine).** They call `nx affected`, and their selection follows the inputs once `nx.json` changes.

**D9. "Change outside a target's inputs" scenario reworded (mine, a deviation found while implementing).** The proposal's scenario said an `eslint.config.ts`-only change selects no `typecheck` task. Measured task mode selects 15: the root `typecheck`, whose `tsconfig.node.json` includes `eslint.config.ts`, and the ones `lint:eslint` pulls in through `dependsOn: ["^build"]` → `build` → `typecheck`. It selects no `test:coverage` task. The scenario now says that instead.

## Risks / Trade-offs

- [The samples miss a gap that a future change hits.] → The new `ci-task-caching` requirement makes any missing input a bug. Sibling tasks get the lessons.
- [This PR's own CI proves little: `nx.json` is in `sharedGlobals`, so every task runs.] → The local comparison is the evidence. CI green shows that nothing else broke.
- [More `lint:eslint` cache misses when a dependency changes.] → That is the correct result; today those hits are stale.
- [Codecov upload with no report: the upload step does not set `disable_search`, so the CLI may pick up other packages' reports.] → This happens with or without this change. It is tracked by the open coverage REPORT_EMPTY task (agentic-task-asmq), not fixed here.

## Migration Plan

One pull request. Rollback: restore `"affected": { "legacy": true }` in `nx.json`; the input fixes stay, as they also fix the cache.

## Assumptions

- PRs #448, #464, #460, #465, #463 and #449 were squash-merged, so `<sha>^1` is the develop commit before them. A PR with a real merge commit uses its first parent.
- "Every task legacy selects" counts the tasks of the requested targets only, not their `dependsOn` tasks, which run in both modes.
- The comparison runs on this branch with the input fixes and `affected.legacy` still present, toggled by `NX_LEGACY_AFFECTED`; the key is removed only after.
- Implementation: both D3 candidates were confirmed by probe and fixed. `tsconfig.node24.json` is listed in `sharedGlobals` by name instead of widening the glob. Its probe row shows the counts after the fix; the counts before it are in the pull request.
- Implementation: counts include upstream tasks of a requested target that `dependsOn` pulls in (such as `^lint:eslint`), because they are tasks of requested targets too.
- Implementation: the root `vitest.config.ts` stays in the `test*` inputs although only a root `vitest` run reads it. That selects too much, never too little, so narrowing it is left out of scope.
- Implementation: `nx.json` is in `sharedGlobals`, so this pull request's CI runs every task; that run is the repository check. Locally, the pre-commit hook, `nx run-many -t lint:eslint` and `nx run-many -t typecheck test:unit` pass.
