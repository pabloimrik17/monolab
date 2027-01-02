# renovate-config-hardening Specification

## Purpose
Defines the hardened Renovate configuration of the repository: its base and extra presets, its vulnerability alerts, and the release ages that updates wait for.

## Requirements

### Requirement: Base preset SHALL be config:best-practices

`renovate.json` SHALL extend `config:best-practices` as its base preset and SHALL NOT list `config:recommended` separately in `extends` (it is included transitively by `config:best-practices`).

#### Scenario: best-practices is the base preset

- **WHEN** `renovate.json` is inspected
- **THEN** the `extends` array contains `"config:best-practices"`
- **AND** the `extends` array does NOT contain `"config:recommended"`

### Requirement: Redundant subsumed presets and keys SHALL be removed

The `extends` array SHALL NOT list presets already bundled by `config:best-practices`, and `renovate.json` SHALL NOT set top-level keys that the preset already sets. Specifically, `helpers:pinGitHubActionDigestsToSemver` SHALL NOT appear explicitly in `extends`, and `configMigration: true` SHALL NOT be set explicitly (both are provided by `config:best-practices`).

#### Scenario: Action-digest pin preset is not duplicated

- **WHEN** `renovate.json` is inspected
- **THEN** `"helpers:pinGitHubActionDigestsToSemver"` does NOT appear as an explicit entry in `extends`
- **AND** action-digest pinning behavior is still active via `config:best-practices`

#### Scenario: configMigration not set explicitly

- **WHEN** `renovate.json` is inspected
- **THEN** the top-level `configMigration` key is absent (its `true` value comes from `config:best-practices`)

### Requirement: Hardening presets SHALL be enabled

`renovate.json` `extends` SHALL include `security:openssf-scorecard`, `docker:enableMajor`, `customManagers:githubActionsVersions`, `customManagers:dockerfileVersions`, and `:maintainLockFilesWeekly`. `renovate.json` SHALL NOT include `:enablePreCommit` while the repository has no `.pre-commit-config.yaml` (the repo uses Husky + lint-staged, making the preset inert).

#### Scenario: Hardening presets present

- **WHEN** `renovate.json` is inspected
- **THEN** `extends` contains `"security:openssf-scorecard"`, `"docker:enableMajor"`, `"customManagers:githubActionsVersions"`, `"customManagers:dockerfileVersions"`, and `":maintainLockFilesWeekly"`

#### Scenario: enablePreCommit omitted absent a pre-commit config

- **WHEN** the repository contains no `.pre-commit-config.yaml`
- **THEN** `renovate.json` `extends` does NOT contain `":enablePreCommit"`

### Requirement: Existing vulnerability-alert and repo presets SHALL be preserved

`renovate.json` `extends` SHALL retain `:enableVulnerabilityAlertsWithLabel(security)` and `:semanticCommits`. The dependency dashboard SHALL remain enabled transitively via `config:best-practices` — the explicit `:dependencyDashboard` preset is dropped as redundant — and `dependencyDashboardTitle` SHALL be retained.

#### Scenario: Vulnerability alerts remain enabled

- **WHEN** `renovate.json` is inspected
- **THEN** `extends` contains `":enableVulnerabilityAlertsWithLabel(security)"`

#### Scenario: Dependency dashboard enabled without an explicit preset

- **WHEN** `renovate.json` is inspected
- **THEN** `extends` does NOT contain `":dependencyDashboard"` (provided transitively by `config:best-practices`)
- **AND** `dependencyDashboardTitle` is retained

### Requirement: Repo-specific Renovate settings SHALL be retained

`renovate.json` SHALL retain repo-specific top-level settings `rangeStrategy: "pin"`, `baseBranchPatterns`, `reviewers`, `labels`, `timezone`, and the existing `packageRules` and `customManagers`.

#### Scenario: Repo-specific settings untouched

- **WHEN** `renovate.json` is inspected after the migration
- **THEN** `rangeStrategy` is `"pin"`, `baseBranchPatterns` is `["develop"]`, and the patch/minor/major `packageRules` are present, with the schedules that `ci-github-actions-pinning` defines

### Requirement: Vulnerability PRs SHALL be exempt from global throttling

`renovate.json` SHALL define a `vulnerabilityAlerts` object with `prHourlyLimit: 0`, `prConcurrentLimit: 0` and `branchConcurrentLimit: 0` so that security-update PRs are not limited behind routine update PRs. The top-level `prHourlyLimit: 2`, `prConcurrentLimit: 10` and `branchConcurrentLimit: 20` SHALL remain in effect for non-vulnerability PRs.

#### Scenario: vulnerabilityAlerts overrides global limits

- **WHEN** `renovate.json` is inspected
- **THEN** `vulnerabilityAlerts.prHourlyLimit`, `vulnerabilityAlerts.prConcurrentLimit` and `vulnerabilityAlerts.branchConcurrentLimit` are `0`

#### Scenario: Global limits unchanged for routine PRs

- **WHEN** `renovate.json` is inspected
- **THEN** top-level `prHourlyLimit` is `2` and `prConcurrentLimit` is `10`
- **AND** top-level `branchConcurrentLimit` is `20`, set explicitly so that it does not inherit `prConcurrentLimit`

### Requirement: OSV vulnerability alerts SHALL be enabled

`renovate.json` SHALL set top-level `osvVulnerabilityAlerts` to `true` so Renovate opens fix PRs from the OSV feed independently of Dependabot alerts.

#### Scenario: OSV alerts on

- **WHEN** `renovate.json` is inspected
- **THEN** `osvVulnerabilityAlerts` is `true`
- **AND** `renovate-config-validator --strict` passes

### Requirement: npm major and minor updates SHALL wait 14 days

`renovate.json` SHALL keep the top-level `minimumReleaseAge` at `"14 days"` and SHALL define a `packageRules` entry matching `matchDatasources: ["npm"]` and `matchUpdateTypes: ["major", "minor"]` with `minimumReleaseAge: "14 days"`, overriding the 3-day npm rule of `security:minimumReleaseAgeNpm`. The rule SHALL NOT match `pin`, `replacement`, `bump`, `lockfileUpdate`, `rollback` or `lockFileMaintenance` updates.

#### Scenario: npm major and minor keep 14 days

- **WHEN** Renovate resolves the age for an npm `major` or `minor` update
- **THEN** the effective `minimumReleaseAge` is `"14 days"`

#### Scenario: Unverifiable-age updates stay exempt

- **WHEN** Renovate resolves the age for an npm `pin`, `replacement` or `lockfileUpdate` update
- **THEN** no `minimumReleaseAge` applies

### Requirement: Patch updates SHALL wait 3 days

`renovate.json` SHALL define a `packageRules` entry with `matchUpdateTypes: ["patch"]` and `minimumReleaseAge: "3 days"`, without a datasource filter.

#### Scenario: Patch age on any datasource

- **WHEN** Renovate resolves the age for a `patch` update on npm, docker or github-actions
- **THEN** the effective `minimumReleaseAge` is `"3 days"`

### Requirement: Vulnerability fixes SHALL bypass Renovate's release age

`renovate.json` SHALL NOT set `minimumReleaseAge` inside `vulnerabilityAlerts`, so vulnerability-fix PRs skip Renovate's age and wait only for the package manager's age.

#### Scenario: Fix PR not held by Renovate

- **WHEN** Renovate resolves the age for a vulnerability-fix update
- **THEN** no Renovate `minimumReleaseAge` applies

### Requirement: Renovate age SHALL NOT be below the package manager age

Every non-null `minimumReleaseAge` in `renovate.json` SHALL be greater than or equal to the `minimumReleaseAge` in `pnpm-workspace.yaml`.

#### Scenario: Renovate ages cover pnpm's age

- **WHEN** the smallest `minimumReleaseAge` in `renovate.json` (3 days) is compared with `pnpm-workspace.yaml` `minimumReleaseAge` (1440 minutes)
- **THEN** the Renovate value is greater than or equal to the pnpm value
