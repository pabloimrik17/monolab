# Spec Delta

## MODIFIED Requirements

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
