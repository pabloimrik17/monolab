# Spec Delta

## MODIFIED Requirements

### Requirement: Renovate SHALL stagger PR creation across update types

`renovate.json` SHALL define separate week-long schedules per `matchUpdateTypes` to avoid PR spikes when cycles coincide:

- `patch` → days 1 to 7 of every month
- `minor` → days 8 to 14, every 2 months
- `major` → days 15 to 21, every 3 months

Additionally, the effective `minimumReleaseAge` SHALL be at least `14 days` to reduce exposure to recently published, potentially compromised packages.

#### Scenario: Schedules are staggered

- **WHEN** `renovate.json` is inspected
- **THEN** the `packageRules` with `matchUpdateTypes: ["patch"]`, `["minor"]` and `["major"]` have the `schedule` values `["* * 1-7 * *"]`, `["* * 8-14 */2 *"]` and `["* * 15-21 */3 *"]`
- **AND** `timezone` is `"Europe/Madrid"`

#### Scenario: Scheduled runs respect the window

- **WHEN** Renovate runs on its own schedule outside the window of a `patch`, `minor` or `major` update
- **THEN** it opens no new PR for that update
- **BUT** a request from the Dependency Dashboard or a security update is not bound by the window

#### Scenario: Release age window enforced

- **WHEN** a new version of a package is published
- **AND** fewer than 14 days have passed since publication
- **THEN** Renovate does NOT open a PR for that version until the window is met (except vulnerabilities covered by `:enableVulnerabilityAlertsWithLabel(security)`)
