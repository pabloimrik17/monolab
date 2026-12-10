## MODIFIED Requirements

### Requirement: Deterministic targets are cacheable

Every Nx target whose result depends only on its declared inputs SHALL be cacheable, with inputs that include everything it reads and outputs that include everything it writes inside the workspace. A target whose only effect is outside the workspace, such as an Image in the Docker daemon, SHALL declare no outputs. The targets that depend on git state, run continuously, are interactive, rewrite source files, touch a database or analyse the whole repository SHALL stay uncached.

#### Scenario: Cached targets

- **WHEN** `NX_DAEMON=false pnpm nx show project <name> --json` is run for any project
- **THEN** its `build`, `build:check-exports`, `typecheck`, `docker:build` and `lint:*` targets, except `lint:fallow` and `*:fix`, have `cache: true`
- **AND** every `test` or `test:*` target has `cache: true`, except `*:changed`, `*:watch`, `test:ui` and `test:mutation:report`

#### Scenario: Deliberately uncached targets

- **WHEN** the same command is run
- **THEN** `*:changed`, `*:watch`, `*:fix`, `test:ui`, `db:*`, `dev`, `test:mutation:report` and `lint:fallow` targets have no `cache: true`

#### Scenario: Second run is served from cache

- **WHEN** `pnpm nx run-many -t typecheck test:unit` runs twice with no file changed between the runs
- **THEN** the second run reports every task as read from cache

#### Scenario: Cached Image build leaves no local Image

- **WHEN** `docker:build` is read from the Nx cache
- **THEN** no Image is built and none is added to the local Docker daemon
