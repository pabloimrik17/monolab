# Spec Delta

## MODIFIED Requirements

### Requirement: CI SHALL validate Renovate config on pull requests

The `lint` job of the CI workflow, which `main` depends on, SHALL run `renovate-config-validator --strict` at a pinned Renovate version when a pull request changes a Renovate config file or a file that holds the pin (`lint-staged.config.ts`, `.github/workflows/ci.yml`). Otherwise the step SHALL succeed without running it. No separate validator workflow SHALL exist.

#### Scenario: Validator workflow runs on renovate config change

- **WHEN** a pull request modifies `renovate.json`
- **THEN** the `lint` job runs the validator with `--strict`

#### Scenario: Validator workflow skipped on unrelated changes

- **WHEN** a pull request modifies only source files (no file the check depends on)
- **THEN** the validator does NOT run
- **AND** the `lint` job and `main` can still pass

#### Scenario: Validator version is pinned

- **WHEN** `.github/workflows/ci.yml` is inspected
- **THEN** the Renovate version is pinned to an explicit `renovate@<version>` (not a floating or implicit-latest reference)

#### Scenario: Invalid config fails the workflow

- **WHEN** a pull request introduces an invalid Renovate config (e.g., unknown option or malformed JSON)
- **THEN** the validator exits non-zero, and the `lint` job and `main` fail

## REMOVED Requirements

### Requirement: Actions of the Renovate validator workflow SHALL be SHA-pinned

**Reason**: The separate validator workflow no longer exists.

**Migration**: `ci-github-actions-pinning` already requires SHA pins in every workflow, including the one that now runs the validator.
