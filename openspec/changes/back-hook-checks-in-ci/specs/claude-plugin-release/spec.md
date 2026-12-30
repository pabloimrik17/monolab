# Spec Delta

## MODIFIED Requirements

### Requirement: Version File Synchronization

For every plugin release PR opened by release-please, the PR SHALL update both `.claude-plugin/plugin.json` and the matching entry in the root `.claude-plugin/marketplace.json` to the same new version atomically.

For the `experiments` and `commander` plugins, the PR SHALL also update `claude-plugins/<plugin>/package.json` to the same version.

#### Scenario: minor bump synchronizes both manifests

- **WHEN** release-please opens a release PR bumping `experiments` from 0.7.0 to 0.8.0
- **THEN** the PR diff SHALL update `claude-plugins/experiments/.claude-plugin/plugin.json` `version` to `"0.8.0"`
- **AND** the PR diff SHALL update the experiments entry in `.claude-plugin/marketplace.json` `version` to `"0.8.0"`
- **AND** the PR diff SHALL update `claude-plugins/experiments/package.json` `version` to `"0.8.0"`

#### Scenario: commander breaking-change bump synchronizes all three manifests

- **WHEN** release-please opens a commander release PR bumping `commander` from 0.2.0 to 0.3.0 (driven by a `feat(commander)!:` commit)
- **THEN** the PR diff SHALL update `claude-plugins/commander/.claude-plugin/plugin.json` `version` to `"0.3.0"`
- **AND** the PR diff SHALL update the commander entry in `.claude-plugin/marketplace.json` `version` to `"0.3.0"`
- **AND** the PR diff SHALL update `claude-plugins/commander/package.json` `version` to `"0.3.0"`

#### Scenario: marketplace.json array order is documented

- **WHEN** examining `.claude-plugin/marketplace.json`
- **THEN** the file SHALL include guidance (in repo documentation or as commentary in the README) noting that the order of entries in `plugins[]` is significant for release-please's `extra-files` jsonpath resolution

### Requirement: Conventional Commit Bump Mapping

Plugin version bumps SHALL be derived from conventional commit types in the commits since the last plugin tag, scoped to the plugin's path:

| Commit type / footer | Bump |
|----------------------|-------|
| `feat(<plugin>)`, `feat: ` affecting plugin path | minor |
| `fix(<plugin>)`, `fix: ` affecting plugin path | patch |
| `feat!:` / `BREAKING CHANGE:` footer affecting plugin path | major from 1.0.0, minor below |
| `chore`, `docs`, `refactor`, `test`, `build`, `ci` (no `!`) | no bump |

#### Scenario: feature commit triggers minor bump

- **WHEN** a `feat(experiments): add new skill` commit lands on main and the previous experiments tag was `experiments--v0.7.0`
- **THEN** release-please SHALL propose `experiments--v0.8.0` in the next release PR

#### Scenario: breaking change triggers major bump

- **WHEN** a commit affecting the experiments plugin contains `BREAKING CHANGE:` in its footer and the previous tag was `experiments--v2.0.1`
- **THEN** release-please SHALL propose `experiments--v3.0.0` in the next release PR

#### Scenario: breaking change below 1.0.0 triggers minor bump

- **WHEN** a commit affecting the commander plugin contains `BREAKING CHANGE:` in its footer and the previous tag was `commander--v0.2.0`
- **THEN** release-please SHALL propose `commander--v0.3.0` in the next release PR

## ADDED Requirements

### Requirement: A plugin reaches 1.0.0 only on purpose

A plugin below 1.0.0 SHALL move to 1.0.0 only through a commit with the footer `Release-As: 1.0.0`. `RELEASE.md` SHALL state this rule and the bump a breaking change makes below 1.0.0.

#### Scenario: Graduation

- **WHEN** a commit on the commander path carries the footer `Release-As: 1.0.0`
- **THEN** release-please proposes `commander--v1.0.0`

#### Scenario: Contributor reads the rule

- **WHEN** a contributor reads the bump table in `RELEASE.md`
- **THEN** it says that below 1.0.0 a breaking change bumps the minor version, and how to reach 1.0.0

### Requirement: The release pull request is formatted

When release-please opens or updates a release pull request whose files the formatter would change, the release workflow SHALL push a commit that formats them. That commit and its push SHALL NOT run the repository's Git hooks, because the runner has none of the tools they need.

#### Scenario: release-please expands an array

- **WHEN** release-please rewrites a `plugin.json` and expands its `keywords` array
- **THEN** the workflow pushes a `chore: apply oxfmt to release PR` commit
- **AND** the whole-repository formatting check passes on the release pull request
