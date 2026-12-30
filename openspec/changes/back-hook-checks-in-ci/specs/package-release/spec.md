# Spec Delta

## ADDED Requirements

### Requirement: Breaking changes stay in 0.x below 1.0.0

`release-please-config.json` SHALL set `bump-minor-pre-major` for every package it releases, so a breaking change in a package below 1.0.0 bumps its minor version. From 1.0.0 on, a breaking change SHALL bump the major version.

#### Scenario: Package below 1.0.0

- **WHEN** a breaking commit touches a package at 0.4.1
- **THEN** release-please proposes 0.5.0

#### Scenario: Package from 1.0.0 on

- **WHEN** a breaking commit touches a package at 2.0.1
- **THEN** release-please proposes 3.0.0
