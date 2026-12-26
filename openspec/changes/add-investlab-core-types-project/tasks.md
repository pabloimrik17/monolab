# Tasks

## 1. Type tests in `packages/investlab-core`

- [x] 1.1 Before editing, build (`nx run-many -t build --projects='packages/*'`) and run the audit script of the grill-me stage summary (comment on `WebstormProjects-curt.1`) from outside the repository; record files and gaps as the baseline, and the Vitest rule findings (suppressed included) by rule and severity from an ESLint run.
- [x] 1.2 In `vitest.config.ts`, add `unit` and `types` projects as in `packages/http-client`, thresholds untouched; verify `nx run @m0n0lab/investlab-core:test` runs both.
- [x] 1.3 In `package.json`, add `test:types`, `test:types:changed`, `test:types:watch` and `--project unit` to the four `test:unit*` scripts; verify `nx run @m0n0lab/investlab-core:test:types` runs only the two `*.test-d.ts` files and `test:unit` none of them.
- [x] 1.4 Plant a type error in one `*.test-d.ts`, verify `test:types` fails, remove it and verify `git diff` shows no trace.
- [x] 1.5 Verify `lint:eslint`, `test`, `test:coverage` and `typecheck` pass for `@m0n0lab/investlab-core`.

## 2. Audit evidence

- [x] 2.1 Re-run the audit: baseline plus the two type tests (151 if the suites have not changed), 0 gaps.
- [x] 2.2 Run it with an omission on purpose (`no-plugin` control) and verify it reports the gaps; leave nothing in the repository.

## 3. Tracker (no repository files)

- [ ] 3.1 On the epic `WebstormProjects-curt`, record: script, commands, baseline and findings by rule and severity, limits, adaptation to separate app and library configs, rollout rule, and that nothing warns when a new test family misses ESLint. Verify with `bd show`.
- [ ] 3.2 Update title, description and acceptance criteria of `WebstormProjects-curt.2`, `.3`, `.4`, `.5`, `.8`, `.9`, `.10` and `.11` with the rollout rule and each repository's differences; verify each keeps `grill-me`.
- [ ] 3.3 Remove the dependency of `WebstormProjects-curt.6` on the pilot and note it is coordinated with `.5`; verify it keeps `grill-me`.
- [ ] 3.4 State in `agentic-task-uy93.6` that it adds the lint scripts of the four packages without one, and in `agentic-task-uy93.10` that it keeps the layout, root files and `scripts/`; verify neither claims the other's work.
