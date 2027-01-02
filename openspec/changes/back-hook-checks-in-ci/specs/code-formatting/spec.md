# Spec Delta

## ADDED Requirements

### Requirement: CI checks the formatting of the whole repository

On every pull request and every push, CI SHALL run the root `lint:oxfmt` script, in a job `main` depends on, over every file the formatter covers, root files included. It SHALL run whatever projects are affected and SHALL NOT take its result from a cache.

#### Scenario: Badly formatted root file

- **WHEN** a pull request changes only `nx.json` and leaves it badly formatted
- **THEN** the `lint` job and `main` fail

#### Scenario: Push run

- **WHEN** a push to `develop` or `main` triggers CI
- **THEN** the same whole-repository check runs

#### Scenario: Files the formatter ignores

- **WHEN** a pull request changes only files matched by `ignorePatterns`
- **THEN** the check passes
