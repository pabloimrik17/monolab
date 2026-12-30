# Spec Delta

## ADDED Requirements

### Requirement: knip SHALL run in pre-push and in every CI run

fallow and knip SHALL coexist. The root `lint:knip` script SHALL run over the whole repository in the pre-push hook, where it blocks the push, and in a CI job `main` depends on, on every pull request and every push. lint-staged SHALL NOT run it.

#### Scenario: Commit

- **WHEN** a developer commits
- **THEN** the pre-commit hook does not run knip

#### Scenario: Push over the issue limit

- **WHEN** a developer pushes a tree in which `pnpm run lint:knip` fails
- **THEN** the push is blocked

#### Scenario: CI on a push

- **WHEN** a push to `develop` or `main` triggers CI
- **THEN** the root `lint:knip` script runs, not only the scripts of single projects

## REMOVED Requirements

### Requirement: knip SHALL continue running unchanged

**Reason**: It froze knip's wiring while fallow was being adopted. That adoption is done, and knip now moves from lint-staged to pre-push.

**Migration**: "knip SHALL run in pre-push and in every CI run" keeps both tools side by side and says where knip runs.
