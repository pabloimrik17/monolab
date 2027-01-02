# Spec Delta

## ADDED Requirements

### Requirement: Pre-push SHALL check types and unit tests of affected projects

The pre-push hook SHALL run the `typecheck` and `test:unit` targets of the projects affected between `origin/develop` and `HEAD`, and SHALL block the push when one fails. The other test categories SHALL run only in CI.

#### Scenario: Failing unit test

- **WHEN** a pushed commit breaks a unit test of a project it affects
- **THEN** the push is blocked and the hook prints the failure

#### Scenario: Failing integration test

- **WHEN** a pushed commit breaks only an integration test
- **THEN** the push goes through and CI fails

#### Scenario: Only planning files changed

- **WHEN** a push changes only files under `openspec/`
- **THEN** no test task runs, and at most the root project is type-checked

### Requirement: Pre-push SHALL need no secret manager and no containers

The hook's Nx command SHALL run with `APP_ENV=ci`, so the environment schemas read their placeholders instead of 1Password, and SHALL run no target that starts a container.

#### Scenario: 1Password locked and Docker stopped

- **WHEN** a developer pushes a change to `apps/investlab` with 1Password locked and Docker stopped
- **THEN** typecheck and unit tests run, and the push goes through

### Requirement: Pre-push SHALL run Nx without git's repository-local environment

In a linked worktree, git exports `GIT_DIR` to the pre-push hook. The hook's Nx command SHALL start without the variables `git rev-parse --local-env-vars` lists, so a test that runs git in a temporary directory can never write to the repository being pushed.

#### Scenario: Test that commits in a temporary repository

- **WHEN** a push from a linked worktree runs the unit tests of `@m0n0lab/plugin-experiments`, which run `git init` and `git commit` in a temporary directory
- **THEN** the tests pass
- **AND** the pushed branch, its index and its reflog are the same as before the push
