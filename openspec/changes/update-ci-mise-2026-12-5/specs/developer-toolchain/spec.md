## MODIFIED Requirements

### Requirement: A minimum mise version is enforced

`mise.toml` SHALL declare `min_version = "2026.11.15"` as a hard minimum, so a mise too old to read `mise.lock` stops instead of guessing. `mise.lock` SHALL be in lockfile format 5, the newest format mise 2026.11.15 reads.

#### Scenario: Old mise

- **WHEN** a developer with mise older than 2026.11.15 runs a command that reads `mise.toml`
- **THEN** mise exits with an error that names the minimum version

#### Scenario: Lockfile format

- **WHEN** `mise.lock` is read
- **THEN** it declares `lockfile_version = 5`

### Requirement: CI installs a pinned, verified mise

CI SHALL install mise at a version pinned in the workflow, through an action pinned by commit SHA, without a `sha256` input so the action keeps verifying mise's release signature. Every workflow step that installs mise SHALL pin the same mise version and the same action version. Renovate SHALL bump that pinned version. Every CI installation SHALL install all tools in locked mode with the mise action cache disabled.

#### Scenario: CI run

- **WHEN** a CI job installs External tools
- **THEN** it uses the pinned mise version and installs from `mise.lock` in locked mode

#### Scenario: One mise version across workflows

- **WHEN** the workflows under `.github/workflows/` are read
- **THEN** every mise install step names the same action commit SHA and the same `version`

#### Scenario: New mise release

- **WHEN** a mise release passes the repository's release age
- **THEN** Renovate opens a pull request that changes the pinned mise version in the workflow

### Requirement: Git hooks run External tools through mise

The pre-commit and pre-push hooks SHALL run `mise install` in locked mode, then check every lock platform with `mise lock --check` and invoke the path returned by `mise which gitleaks`. A failed install, check or lookup SHALL stop the hook before the scan. OSV-Scanner SHALL run from its `mise which` path, and a failed lookup SHALL only warn; tools lint-staged starts SHALL use `mise x`. Each hook SHALL fail with a one-line hint to install mise when mise is missing.

#### Scenario: First push after cloning

- **WHEN** a developer who has mise but never ran `mise install` pushes
- **THEN** the hook installs the pinned osv-scanner and runs it

#### Scenario: Advisories found on push

- **WHEN** a push changes `pnpm-lock.yaml` and OSV-Scanner finds advisories or fails
- **THEN** the hook prints a message and the push continues

#### Scenario: Same-named binary on PATH

- **WHEN** a different osv-scanner version is on the developer's PATH
- **THEN** the hook still runs the version `mise.toml` pins

#### Scenario: mise missing

- **WHEN** a developer without mise pushes
- **THEN** the hook fails with a single line telling them to install mise

## ADDED Requirements

### Requirement: CI checks mise.lock against mise.toml

In every run of the CI workflow, and in every CVE scan that runs the scanner, CI SHALL run `mise lock --check` after installing mise, offline, and SHALL fail when a locked install on any platform in `lockfile_platforms` would reject `mise.lock`.

#### Scenario: Pin bumped without a lock update

- **WHEN** a pull request changes a version in `mise.toml` and leaves `mise.lock` without it
- **THEN** the check fails and names the tool and version missing from `mise.lock`

#### Scenario: Platform entry missing

- **WHEN** `mise.lock` lacks the URL or checksum of a pinned tool for linux-x64, macos-arm64 or macos-x64
- **THEN** the check fails and names the tool and platform

#### Scenario: Lockfile missing

- **WHEN** a pull request deletes `mise.lock`
- **THEN** the check fails, saying the lockfile does not exist

#### Scenario: Lock up to date

- **WHEN** every pin in `mise.toml` has a complete entry for every platform in `mise.lock`
- **THEN** the check passes without network access and changes no file

### Requirement: Git hooks need no setup beyond mise

For the Git hooks, developers SHALL need no setup step beyond installing mise: no `prepare` script and no trust step.

#### Scenario: Clone that mise does not trust yet

- **WHEN** a developer commits or pushes from a fresh clone without having run `mise trust`
- **THEN** the hook installs the tools, checks `mise.lock` and runs Gitleaks

### Requirement: mise download cache in CI

Only `~/.cache/mise/downloads-cas` SHALL be cached for mise, keyed by runner OS, architecture and the hash of `mise.lock`.

#### Scenario: Cache of a CI job

- **WHEN** a CI job saves its mise cache
- **THEN** only `~/.cache/mise/downloads-cas` is saved, under a key made of the runner OS, the architecture and the hash of `mise.lock`
