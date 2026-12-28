## ADDED Requirements

### Requirement: Affected runs select tasks by their inputs

`nx affected -t` SHALL select a task only when a changed file matches that task's inputs, and `nx.json` SHALL NOT set `affected.legacy`. A target whose inputs miss a file it reads is therefore a selection bug as well as a cache bug: a change to that file neither runs the task nor invalidates its cache.

#### Scenario: No legacy selection

- **WHEN** `nx.json` is read
- **THEN** it has no `affected` key

#### Scenario: Source change in a shared package

- **WHEN** `NX_DAEMON=false pnpm nx affected -t lint:eslint typecheck test:coverage --files=<a source file of packages/investlab-core>` runs
- **THEN** it selects those targets of `@m0n0lab/investlab-core` and of every project that depends on it

#### Scenario: Change outside a target's inputs

- **WHEN** only `eslint.config.ts` changes
- **THEN** `nx affected` selects the `lint:eslint` task of every project that has one
- **AND** it selects no `test:coverage` task
- **AND** the only `typecheck` tasks it selects are the root project's, whose `tsconfig.node.json` includes `eslint.config.ts`, and those that `lint:eslint` needs through `dependsOn`

#### Scenario: Lockfile change

- **WHEN** only `pnpm-lock.yaml` changes
- **THEN** `nx affected` selects every task of the requested targets

### Requirement: Targets that read their dependencies list them as inputs

Every target run through `nx affected` whose command reads the source or types of the workspace packages its project depends on, such as type-aware ESLint, Vitest, Stryker or TypeScript, SHALL include those dependencies' production files in its inputs.

#### Scenario: Type-aware lint of a dependent project

- **WHEN** `NX_DAEMON=false pnpm nx show target inputs @m0n0lab/investlab:lint:eslint` runs
- **THEN** its files include the source files of `packages/investlab-core`

#### Scenario: Lint fix in the pre-commit hook

- **WHEN** a staged file belongs to `packages/investlab-core` and lint-staged runs `nx affected --files=<staged files> -t lint:eslint:fix`
- **THEN** the `lint:eslint:fix` task of every project that depends on `@m0n0lab/investlab-core` runs
