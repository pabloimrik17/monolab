# Spec Delta

## ADDED Requirements

### Requirement: CI validates the plugin manifests

On every pull request and push, CI SHALL run `claude plugin validate --strict` on the repository root, which holds the marketplace manifest, and on each directory under `claude-plugins/`, in a job `main` depends on. Claude Code SHALL be pinned to an exact version that Renovate updates. The same check SHALL be available as a root script.

#### Scenario: Unknown field in a plugin manifest

- **WHEN** a pull request adds an unrecognized field to a plugin's `plugin.json`
- **THEN** the `lint` job and `main` fail

#### Scenario: New plugin

- **WHEN** a pull request adds a directory under `claude-plugins/`
- **THEN** CI validates it without a change to the workflow

#### Scenario: Advice only

- **WHEN** the validator prints advice that does not change its verdict
- **THEN** the check passes
