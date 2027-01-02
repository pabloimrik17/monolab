# Spec Delta

## ADDED Requirements

### Requirement: What blocks in a Git hook also blocks in CI

Every check that can block a commit or a push SHALL also run in a CI job that `main` depends on, over at least what the pull request changes. A Git hook gives fast feedback and can be skipped; CI is the authority. A check that runs outside the jobs `main` depends on is informative only.

#### Scenario: Hook skipped

- **WHEN** a commit made with `--no-verify` breaks a check that blocks in a hook, and its branch becomes a pull request
- **THEN** `main` fails on that pull request

#### Scenario: Check skipped because nothing it reads changed

- **WHEN** a pull request changes none of the files a conditional check depends on
- **THEN** the check is skipped inside its job, the job succeeds and `main` can pass

#### Scenario: Required check with a path filter

- **WHEN** the workflows are read
- **THEN** no blocking check lives in a workflow with a `paths` filter, because it would not report under `main`
