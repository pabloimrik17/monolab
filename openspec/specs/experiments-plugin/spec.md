# experiments-plugin Specification

## Purpose

Beta skills and commands staging area for the monolab Claude Code marketplace.

## Requirements

### Requirement: Experiments Plugin Structure

The `experiments` plugin SHALL exist at `claude-plugins/experiments/` and follow standard Claude Code plugin structure.

The plugin directory SHALL contain:

- `.claude-plugin/plugin.json` manifest
- `commands/` directory for slash commands
- `package.json` with `"private": true`
- `README.md` documenting the plugin

#### Scenario: Plugin directory exists

- **WHEN** navigating to `claude-plugins/experiments/`
- **THEN** the directory SHALL exist with `.claude-plugin/plugin.json` manifest

#### Scenario: Plugin manifest valid

- **WHEN** examining `.claude-plugin/plugin.json`
- **THEN** it SHALL include `name: "experiments"`, `version`, `description`, and `keywords`

#### Scenario: Skills directory exists

- **WHEN** examining the plugin structure
- **THEN** `skills/` directory SHALL exist at the plugin root

#### Scenario: package.json is private

- **WHEN** examining `package.json` at the plugin root
- **THEN** it SHALL contain `"private": true`

#### Scenario: README exists

- **WHEN** examining the plugin root at `claude-plugins/experiments/`
- **THEN** `README.md` SHALL exist

---

### Requirement: Plugin Manifest Content

The plugin manifest SHALL include:

- `name`: "experiments"
- `version`: Starting at "0.1.0"
- `description`: "Beta skills and commands staging area for monolab"
- `keywords`: ["experiments", "beta", "staging", "skills"]

#### Scenario: Manifest has required fields

- **WHEN** parsing `plugin.json`
- **THEN** all required fields SHALL be present and valid

### Requirement: `userConfig` block of the manifest

The manifest SHALL also declare a `userConfig` block. This change adds exactly one key to it, `knowledge_root`, with `type` `"string"`, a `title`, a short user-facing `description` of its purpose, and `default` `""`.

The manifest SHALL declare the key and its default only — resolving, expanding and validating the value is the knowledge store's contract, not the manifest's.

#### Scenario: `knowledge_root` declared with an empty default

- **WHEN** parsing `plugin.json`
- **THEN** `userConfig.knowledge_root` SHALL be present with `type: "string"`, a `title`, a `description` and `default: ""`
- **AND** the `description` SHALL explain that the setting selects the persisted run-knowledge directory
- **AND** the empty default SHALL mean the built-in root `~/.claude/experiments/knowledge/`

### Requirement: Empty `knowledge_root` means the built-in root

The empty default of `knowledge_root` SHALL mean the built-in knowledge root `~/.claude/experiments/knowledge/`; a non-empty value SHALL override it.

#### Scenario: User sets a root

- **WHEN** the user configures a non-empty `knowledge_root`
- **THEN** that value overrides the built-in knowledge root

---

### Requirement: Hello Experiments Command

The plugin SHALL provide `/experiments:hello-experiments` command.

When invoked, the command SHALL:

- Explain the plugin's purpose as a staging area for beta features
- List any experimental skills/commands currently available (or state none if empty)
- Mention that features here may graduate to production plugins

#### Scenario: Command invocation

- **WHEN** user types `/experiments:hello-experiments`
- **THEN** Claude SHALL respond with the plugin purpose explanation

#### Scenario: Command file location

- **WHEN** examining the plugin structure
- **THEN** `commands/hello-experiments.md` SHALL exist

---

### Requirement: Marketplace Registration

The experiments plugin SHALL be registered in `.claude-plugin/marketplace.json`.

#### Scenario: Plugin in marketplace

- **WHEN** examining `.claude-plugin/marketplace.json` plugins array
- **THEN** it SHALL include an entry for `experiments` with name, source, version, description

#### Scenario: Plugin installable

- **WHEN** user runs `/plugin install experiments@monolab`
- **THEN** the experiments plugin SHALL install successfully

---

### Requirement: Workspace Integration

The plugin SHALL be recognized as a pnpm workspace member.

#### Scenario: Package.json exists

- **WHEN** examining `claude-plugins/experiments/package.json`
- **THEN** it SHALL have `name: "@m0n0lab/plugin-experiments"` and `"private": true`

#### Scenario: Workspace recognition

- **WHEN** running `pnpm install` from root
- **THEN** the experiments plugin SHALL be recognized as workspace member

---

### Requirement: npm-changelog Command File

The experiments plugin SHALL include `commands/npm-changelog.md` as a skill file.

The command file SHALL have YAML frontmatter with a `description` field.

The command SHALL be invocable as `/experiments:npm-changelog`.

#### Scenario: Command file exists

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** `npm-changelog.md` SHALL exist

#### Scenario: Command invocable

- **WHEN** user types `/experiments:npm-changelog react 18.0.0..19.0.0`
- **THEN** Claude SHALL execute the npm-changelog skill instructions

#### Scenario: Frontmatter present

- **WHEN** reading `commands/npm-changelog.md`
- **THEN** the file SHALL have YAML frontmatter with `description` field

---

### Requirement: Version Bump

When adding the npm-changelog command, the plugin version SHALL be bumped in both:

- `claude-plugins/experiments/.claude-plugin/plugin.json`
- `claude-plugins/experiments/package.json`

Both files SHALL have matching version numbers.

#### Scenario: Version consistency

- **WHEN** examining `plugin.json` and `package.json` after adding npm-changelog
- **THEN** both SHALL have the same version number, incremented from the previous version

---

### Requirement: scan-npm-updates Skill

The `experiments` plugin SHALL provide a `scan-npm-updates` skill at `claude-plugins/experiments/skills/scan-npm-updates/SKILL.md` that scans for available dependency updates and returns structured results filtered by update type.

The skill SHALL:

- Accept a `level` parameter with values `patch`, `minor`, `major`, or `engines`.

#### Scenario: Skill file exists and is discoverable

- **WHEN** the `experiments` plugin is installed
- **THEN** `claude-plugins/experiments/skills/scan-npm-updates/SKILL.md` SHALL exist with YAML frontmatter including `name` and `description`
- **AND** the skill SHALL appear in the available skills list as `experiments:scan-npm-updates`

### Requirement: Scan detects the package manager and repository type

The `scan-npm-updates` skill SHALL:

- Detect the project's package manager by inspecting lockfiles and `package.json#packageManager` in this order: `pnpm-lock.yaml` → pnpm, `yarn.lock` → yarn, `bun.lock`/`bun.lockb` → bun, `deno.lock` → deno, `package-lock.json` → npm.
- Detect whether the project is a single-repo or workspace (presence of `pnpm-workspace.yaml`, `workspaces` field in `package.json`, `deno.json#workspace`).

#### Scenario: pnpm workspace

- **WHEN** the project has a `pnpm-lock.yaml` and a `pnpm-workspace.yaml`
- **THEN** the skill detects pnpm and a workspace

### Requirement: Scanning tool per package manager

The `scan-npm-updates` skill SHALL invoke the scanning tool (`npm-check-updates` by default, with version pinned in SKILL.md) without adding a dependency to the user's workspace, using the runner corresponding to the detected PM:

- pnpm → `pnpm dlx npm-check-updates@<pinned>`
- npm → `npx -y npm-check-updates@<pinned>`
- yarn → `yarn dlx npm-check-updates@<pinned>`
- bun → `bunx npm-check-updates@<pinned>`
- deno → `deno run --allow-read --allow-net npm:npm-check-updates@<pinned>`

#### Scenario: Deno project

- **WHEN** the detected package manager is deno
- **THEN** the tool runs with `--allow-read --allow-net` only
- **AND** it is a read-only scan: `--jsonUpgraded` does not write, spawn, or read env; same runtime whose install step in the command is `deno install`

### Requirement: Package manager runner missing

The `scan-npm-updates` skill SHALL abort with a clear message if the detected PM runner is not available on PATH.

#### Scenario: Package manager runner missing

- **WHEN** the detected package manager runner is not on PATH
- **THEN** the skill SHALL abort with a message stating which runner is missing and how to install it

### Requirement: Scan level mapped to an ncu target

`scan-npm-updates` SHALL invoke the tool with `--jsonUpgraded` and an ncu target mapped from `level`: `patch` → `--target patch`, `minor` → `--target minor`, `major` → `--target latest` (followed by a skill-side post-filter that keeps only packages whose target major > current major, since ncu has no native `major` target), `engines` → `--target latest --enginesNode` (ncu filters to candidates whose `engines.node` satisfies the project's own `engines.node`; `@engines` is not a valid ncu target).

#### Scenario: Major level

- **WHEN** the skill runs with `level=major`
- **THEN** ncu runs with `--target latest` and only packages whose target major > current major are kept

### Requirement: Banner before the ncu output

The `scan-npm-updates` skill SHALL strip any stdout line preceding the first `{` before parsing (ncu emits an informational banner about `minimumReleaseAge` when it detects the config).

#### Scenario: Informational banner

- **WHEN** ncu prints a banner about `minimumReleaseAge` before the JSON
- **THEN** the lines before the first `{` are stripped and the JSON is parsed

### Requirement: Cap semantic of each level

The `scan-npm-updates` skill SHALL, for `level=patch`, report the patch versions the tool returns (ncu's "cap" semantic: packages whose only available upgrade is minor/major do not appear). For `minor` and `major`, the same semantic applies within their band.

#### Scenario: Filter by patch level (cap semantic)

- **WHEN** invoked with `level=patch` on a project where package `foo` has `1.2.5`, `1.3.0`, and `2.0.0` available over current `1.2.3`
- **THEN** the skill SHALL report `foo` with `targetVersion: 1.2.5` (the highest patch in the current minor band)
- **AND** when package `bar` has only `2.0.0` (a major) available over current `1.2.3` with no patch in the `1.2.x` band
- **THEN** the skill SHALL NOT include `bar` in `updates`

### Requirement: Scan respects minimumReleaseAge

The `scan-npm-updates` skill SHALL respect `minimumReleaseAge` when declared in the package manager's config. For pnpm: ncu reads it natively from `pnpm-workspace.yaml#minimumReleaseAge` (verified in spike). The skill does not pass `--cooldown` for pnpm; it delegates to the tool.

#### Scenario: minimumReleaseAge filtering

- **WHEN** invoked on a project with `minimumReleaseAge: 1440` and a target patch was published 10 minutes ago
- **THEN** the skill SHALL select the highest version that satisfies `minimumReleaseAge` (if any) and include only that selected target in `updates`
- **AND** when a newer candidate is skipped solely due to `minimumReleaseAge`, the returned update entry SHALL include `skippedByReleaseAge: true`
- **AND** if no candidate satisfies `minimumReleaseAge`, the package SHALL be omitted from `updates`

### Requirement: minimumReleaseAge outside pnpm

To respect `minimumReleaseAge` when declared in the config of npm/yarn/bun/deno, the `scan-npm-updates` skill SHALL resolve the value and pass it as `--cooldown <period>` to ncu. The authoritative table of config files and keys per PM lives in SKILL.md (task 1.4.1); any PM whose lookup is not yet documented SHALL cause the skill to fail with an explicit message.

#### Scenario: Lookup not documented

- **WHEN** `SKILL.md` documents no config file and key for the detected package manager
- **THEN** the skill fails with an explicit message

### Requirement: Scan of pnpm catalogs

The `scan-npm-updates` skill SHALL treat pnpm `catalog:` entries as first-class: a package referenced via `"dep": "catalog:"` with an entry in `pnpm-workspace.yaml#catalog` SHALL be reported with `location: "catalog:default"` and `sourceFile` pointing to `pnpm-workspace.yaml`. It SHALL emit a warning and continue (do not abort) if non-default named catalogs are detected (`catalog:test`, etc.); list them as unsupported and exclude them from `updates` in this iteration.

#### Scenario: pnpm catalog entry detection

- **WHEN** invoked on a pnpm workspace with `vitest: "catalog:"` in a consumer `package.json` and `vitest: 4.0.18` under `catalog:` in `pnpm-workspace.yaml`, with `4.0.24` available
- **THEN** the skill SHALL report `vitest` with `location: "catalog:default"` and `sourceFile: "pnpm-workspace.yaml"`

### Requirement: Scan result shape

The `scan-npm-updates` skill SHALL:

- Return a JSON object with the following shape (TypeScript-style):

    ```ts
    interface ScanResult {
        packageManager: "pnpm" | "npm" | "yarn" | "bun" | "deno";
        repoType: "single" | "workspace";
        updates: Array<{
            name: string; // npm package name
            currentVersion: string; // semver declared in the manifest
            targetVersion: string; // semver proposed by the tool
            location: string; // see enumeration below
            sourceFile: string; // path relative to repo root of the manifest that would be edited
            skippedByReleaseAge?: boolean; // true if a lower version was chosen due to minimumReleaseAge
        }>;
        warnings: string[]; // non-fatal messages (tool stderr, unsupported catalogs, etc.)
    }
    ```

#### Scenario: No updates available

- **WHEN** invoked and no dependencies have updates matching the level and release-age constraints
- **THEN** the skill SHALL return `{ ..., updates: [] }` without error

### Requirement: Values of `location` in a manifest

For manifest dependencies, the semantics of `location` in the scan result SHALL be (allowed values):

- `"root"` — dependency declared in the root `package.json` of a single-repo.
- `"workspace:<package-name>"` — dependency in the `package.json` of a workspace package (e.g. `"workspace:@m0n0lab/react-hooks"`). `sourceFile` points to that package's `package.json`.

#### Scenario: Dependency of a workspace package

- **WHEN** an update belongs to the `package.json` of the workspace package `@m0n0lab/react-hooks`
- **THEN** its `location` is `"workspace:@m0n0lab/react-hooks"` and its `sourceFile` points to that `package.json`

### Requirement: Values of `location` in a catalog

For catalog entries, the semantics of `location` in the scan result SHALL be:

- `"catalog:default"` — entry in pnpm's default catalog (declared in `pnpm-workspace.yaml`). `sourceFile` is `pnpm-workspace.yaml`.
- `"catalog:<name>"` — reserved for future iterations; MUST NOT be emitted in `updates` in this iteration (named catalogs surface only via `warnings`).

#### Scenario: Named catalog

- **WHEN** an outdated package is declared in a named catalog
- **THEN** no update with `"catalog:<name>"` is emitted, and the catalog surfaces only via `warnings`

---

### Requirement: npm-update-patch Command

The `experiments` plugin SHALL provide the `/experiments:npm-update-patch` command at `claude-plugins/experiments/commands/npm-update-patch.md`, invocable as a Claude Code slash command.

The command SHALL:

- Have YAML frontmatter with at least `description`.
- Invoke the `scan-npm-updates` skill with `level=patch`.
- If there are no updates, show an informational message and terminate.

#### Scenario: Command file exists with frontmatter

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** `npm-update-patch.md` SHALL exist with YAML frontmatter containing a `description` field

#### Scenario: Command invocable as slash command

- **WHEN** user types `/experiments:npm-update-patch`
- **THEN** Claude SHALL execute the command instructions

#### Scenario: No patch updates available

- **WHEN** the skill returns an empty `updates` array
- **THEN** the command SHALL print a message like "No patch updates available" and terminate without prompting

### Requirement: Patch update table and gate

When there are updates, the `/experiments:npm-update-patch` command SHALL:

- Render a table with columns: `name`, `currentVersion → targetVersion`, `location`.
- Present the user with a single `AskUserQuestion` with options `apply-all`, `pick-subset`, `cancel`.
- If `pick-subset`: ask for names to exclude (comma-separated or one package per line; empty = include all); validate that names exist in the list and re-prompt if not.

#### Scenario: Pick-subset with invalid exclusion name

- **WHEN** the user submits an exclusion name not present in the updates list
- **THEN** the command SHALL re-prompt with the invalid name(s) highlighted and the list of valid names

#### Scenario: Cancel flow

- **WHEN** the user selects `cancel`
- **THEN** the command SHALL exit without modifying any file

### Requirement: Patch update overrides are resolved by the shared procedure

The `/experiments:npm-update-patch` command SHALL resolve overrides via the `npm-update-apply` override-resolution procedure against the accepted set (loading the Package Upgrade Override Registry at `claude-plugins/experiments/skills/scan-npm-updates/data/pkg-upgrade-overrides.yaml`).

#### Scenario: Registry invalid or missing

- **WHEN** the registry file does not exist OR fails to parse as YAML OR lacks an `overrides` top-level key
- **THEN** the command SHALL emit a warning and proceed as if no entries matched
- **AND** SHALL NOT abort the invocation

### Requirement: Patch update override actions

The `/experiments:npm-update-patch` command SHALL, for each matched entry, present the user with an `AskUserQuestion` with options `run-override`, `skip-matched`, `force-generic`, then partition the accepted set into `GENERIC` / `OVERRIDE_RUN` / `OVERRIDE_SKIP` per the chosen actions (`run-override` → handled by the override command and excluded from generic ncu; `skip-matched` → excluded from everything; `force-generic` → bumped generically as if unmatched).

#### Scenario: Registry entry matches — user selects run-override

- **WHEN** the accepted set contains `storybook@8.1.2` and `@storybook/react@8.1.2` AND the registry matches them to the `storybook` entry AND the user selects `run-override`
- **THEN** the command SHALL execute the interpolated override command (e.g. `npx storybook@8.1.2 upgrade`) exactly once
- **AND** SHALL NOT invoke `ncu --upgrade` for `storybook` or `@storybook/react`
- **AND** the summary SHALL list these packages under "applied via override"

#### Scenario: Registry entry matches — user selects skip-matched

- **WHEN** the accepted set contains `storybook@8.1.2` AND the user selects `skip-matched` for the `storybook` entry
- **THEN** the command SHALL NOT execute the override command
- **AND** SHALL NOT invoke `ncu --upgrade` for packages matched by the entry
- **AND** the summary SHALL list matched packages under "skipped by override policy"

#### Scenario: Registry entry matches — user selects force-generic

- **WHEN** the accepted set contains `storybook@8.1.2` AND the user selects `force-generic` for the `storybook` entry
- **THEN** the command SHALL invoke `ncu --upgrade` for the matched packages as if the registry did not match
- **AND** SHALL NOT execute the override command

### Requirement: Patch update apply spec

`/experiments:npm-update-patch` SHALL, for the accepted set, build the resolved apply spec and invoke the `npm-update-apply` skill once with `target: patch` to perform the mechanical apply: generic `package.json` updates as `manifestBumps` (with `--filter "<names>"` membership — the per-manifest GENERIC partition, space-separated and literal — whenever that set is a strict subset of ncu's detected candidates, i.e. `pick-subset` or any `OVERRIDE_RUN`/`OVERRIDE_SKIP` touching the manifest).

#### Scenario: Pick-subset passes accepted names as ncu --filter

- **WHEN** the skill returns updates AND the user selects `pick-subset` AND excludes one package
- **THEN** the command SHALL invoke `ncu --target patch --upgrade --packageFile <path> --filter "<space-separated accepted names>"` per manifest (via `npm-update-apply`)
- **AND** only the accepted packages SHALL be rewritten in each manifest
- **AND** the excluded packages SHALL remain unchanged

### Requirement: Patch update catalog edits, overrides and skipped install

The apply spec of `/experiments:npm-update-patch` SHALL also carry `pnpm-workspace.yaml#catalog` updates as `catalogEdits` (in-memory key edit preserving whitespace and comments); interpolated `run-override` commands as `overrideCommands` (executed once each, skipping generic ncu for their matched packages); and `skipInstall` set when every accepted package was handled by `run-override` and nothing was written outside the override command.

#### Scenario: Catalog update edits pnpm-workspace.yaml

- **WHEN** an applied update has `sourceFile: "pnpm-workspace.yaml"`
- **THEN** the command SHALL bump the version under `catalog:` in `pnpm-workspace.yaml` using the in-memory edit path (via `npm-update-apply`)
- **AND** SHALL NOT invoke `ncu --upgrade` on the catalog file
- **AND** SHALL NOT touch the consumer `package.json`

#### Scenario: Install step skipped when only overrides ran

- **WHEN** every accepted package was handled by `run-override` AND no `ncu --upgrade` invocation or catalog edit was made
- **THEN** the command SHALL NOT run the final `<pm> install`
- **AND** the summary SHALL note that the install was delegated to the override command(s)

### Requirement: Patch update recipe stays in the apply skill

The `npm-update-apply` skill runs `npm-check-updates@21.0.2` per manifest (mirroring the `--target` and `--cooldown` flags resolved by the scan), performs the catalog edits, runs the override commands, and runs the single `<pm> install`. The `/experiments:npm-update-patch` command SHALL NOT restate that recipe inline.

#### Scenario: Apply-all delegates to ncu --upgrade

- **WHEN** the skill returns N updates targeting M distinct `package.json` manifests AND the user selects `apply-all` AND no registry entry matches
- **THEN** the command SHALL run `ncu --target patch --upgrade --packageFile <path>` exactly once per manifest (via `npm-update-apply`)
- **AND** SHALL NOT perform per-entry `Edit` calls on those manifests
- **AND** SHALL reuse the `--cooldown` flag value resolved by the scan (omit when the scan relied on pnpm's native read)

#### Scenario: Override command fails at runtime

- **WHEN** the override command exits non-zero
- **THEN** the command SHALL report the exit code and the command that failed
- **AND** SHALL NOT run `ncu --upgrade` as a fallback for the matched packages
- **AND** SHALL NOT run the final `<pm> install` if nothing was written outside the override

### Requirement: Patch update summary and human review

The `/experiments:npm-update-patch` command SHALL:

- After the apply, display a textual summary composed from the `npm-update-apply` result fragment: what was applied (generic vs. override), what was skipped, what overrides ran (if any), and a message suggesting (not executing) verification steps to the dev/agent (tests, lint, commit).
- Not create commits, push, or open PRs autonomously; the command stops for human-in-the-loop review before any such outward/VCS action.

#### Scenario: No autonomous commit/push/PR

- **WHEN** the command completes applying updates
- **THEN** the command SHALL NOT autonomously create a commit, push, or open a PR
- **AND** the final message SHALL suggest tests, lint, and commit as next steps for the dev/agent

### Requirement: Package Upgrade Override Registry

The `experiments` plugin SHALL provide a package upgrade override registry as a YAML data file at `claude-plugins/experiments/skills/scan-npm-updates/data/pkg-upgrade-overrides.yaml`.

The registry SHALL declare an `overrides` top-level key whose value is a list of entries.

The registry is a single, level-independent data file.

#### Scenario: Adding a new entry requires no command logic change

- **WHEN** a new entry is appended to `overrides:` in the YAML file with valid `id`, `matches`, `command`, and `versionSource`
- **THEN** the consuming commands SHALL pick it up on next invocation without any change to their command files

### Requirement: Override entry fields

Each entry of the override registry SHALL have:

- `id` (string, required): stable identifier for the entry (e.g. `storybook`).
- `matches` (list of strings, required, non-empty): glob patterns over package names. A package matches an entry when its name matches any pattern in the list.
- `command` (string, required): command template with the literal token `{version}` to be interpolated.

#### Scenario: Entry matches by glob

- **WHEN** the accepted set includes a package named `@storybook/react`
- **THEN** it SHALL match the `storybook` entry via the glob pattern `@storybook/*`

### Requirement: Optional documentation fields of an override entry

Each entry of the override registry SHALL accept:

- `reference` (string, optional): URL to official documentation for the upgrade command.
- `notes` (string, optional): human-readable explanation of what the override does, surfaced in the AskUserQuestion prompt.

#### Scenario: Notes shown to the user

- **WHEN** a matched entry has `notes`
- **THEN** they are surfaced in the AskUserQuestion prompt

### Requirement: Version source of an override entry

Each entry of the override registry SHALL also have:

- `versionSource` (string, required): resolution strategy for `{version}`. Allowed values:
    - `target-of:<name>` — use the `targetVersion` of the named package from the accepted set.
    - `max-target-of:<glob>` — use the max semver across `targetVersion`s of accepted packages whose names match the glob.
    - `latest` — use the literal string `latest`.

#### Scenario: Version interpolation with target-of

- **WHEN** the `storybook` entry has `versionSource: target-of:storybook` AND the accepted set contains `storybook` with `targetVersion: "8.1.2"`
- **THEN** the interpolated command SHALL be `npx storybook@8.1.2 upgrade`

### Requirement: Fallback version source of an override entry

Each entry of the override registry SHALL accept `fallbackVersionSource` (string, optional): same syntax as `versionSource`, used when the primary source cannot be resolved.

#### Scenario: Version interpolation falls back to max-target-of

- **WHEN** the `storybook` entry has `versionSource: target-of:storybook` AND `fallbackVersionSource: max-target-of:@storybook/*` AND the accepted set contains `@storybook/react` `8.1.2` and `@storybook/addon-essentials` `8.1.1` but NO `storybook` package
- **THEN** the interpolated command SHALL use `8.1.2` (the max across matching packages)

#### Scenario: Version interpolation unresolvable

- **WHEN** neither `versionSource` nor `fallbackVersionSource` can be resolved against the accepted set
- **THEN** the command SHALL emit a warning identifying the entry and SHALL skip the override prompt for that entry
- **AND** the matched packages SHALL fall back to generic `ncu --upgrade` treatment

### Requirement: Consumers of the override registry

The override registry SHALL be consumed via the `npm-update-apply` override-resolution procedure by the single-project shallow commands (`/experiments:npm-update-patch`, `/experiments:npm-update-minor`) and, cross-project, by the `commander-update-orchestrator` skill; the single-project deep path does not consult it. The `scan-npm-updates` skill SHALL NOT read or emit overrides.

#### Scenario: Single-project deep run

- **WHEN** `/experiments:npm-update-deep-patch` runs in one project
- **THEN** the override registry is not consulted

### Requirement: Storybook seed entry

The override registry SHALL include a seed entry for Storybook with:

- `id: storybook`
- `matches` covering `storybook`, `@storybook/*`, `eslint-plugin-storybook`, `storybook-addon-*`.
- `command: "npx storybook@{version} upgrade"`
- `versionSource: target-of:storybook`
- `fallbackVersionSource: max-target-of:@storybook/*`
- `reference: https://storybook.js.org/docs/releases/upgrading`

#### Scenario: Registry file exists with seed entry

- **WHEN** examining `claude-plugins/experiments/skills/scan-npm-updates/data/pkg-upgrade-overrides.yaml`
- **THEN** the file SHALL exist and parse as YAML
- **AND** SHALL contain at least one entry under `overrides:` with `id: storybook`

### Requirement: Override matching

Matching against the override registry SHALL be first-win ordered: a package matches at most one entry, the first in declaration order whose `matches` patterns coincide.

Glob semantics for `matches`: `*` matches any sequence of characters within a package name segment. No other glob metacharacters are supported in this iteration.

#### Scenario: Entry matches by exact name

- **WHEN** the accepted set includes a package named `storybook`
- **THEN** it SHALL match the `storybook` entry via the exact-name pattern `storybook`

#### Scenario: Entry does not match unrelated package

- **WHEN** the accepted set includes a package named `react`
- **THEN** it SHALL NOT match the `storybook` entry

#### Scenario: First-win match order

- **WHEN** two entries declare overlapping `matches` patterns AND a package would match both
- **THEN** the package SHALL be considered matched by the first entry in declaration order

### Requirement: Commander Update Orchestrator Skill File

The `experiments` plugin SHALL include the directory `skills/commander-update-orchestrator/` with at minimum a `SKILL.md` file. The `SKILL.md` SHALL have YAML frontmatter declaring a non-empty `description` and a non-empty `name` (matching the directory name).

The skill SHALL be discoverable via the standard Claude Code plugin skill loading mechanism (auto-loaded from the plugin's `skills/` directory).

#### Scenario: Skill folder exists

- **WHEN** examining `claude-plugins/experiments/skills/`
- **THEN** the directory `commander-update-orchestrator/` SHALL exist
- **AND** SHALL contain a `SKILL.md` file with non-empty `name` and `description` frontmatter

#### Scenario: Skill is discoverable

- **WHEN** Claude Code loads the experiments plugin
- **THEN** the skill `commander-update-orchestrator` SHALL appear in the available-skills listing

---

### Requirement: Commander Update Patch Command File

The `experiments` plugin SHALL include `commands/commander-update-patch.md`.

The command file SHALL have YAML frontmatter with a non-empty `description` field. The command SHALL be invocable as `/experiments:commander-update-patch`.

#### Scenario: Command file exists

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** `commander-update-patch.md` SHALL exist

#### Scenario: Frontmatter present

- **WHEN** reading `commands/commander-update-patch.md`
- **THEN** the file SHALL have YAML frontmatter with a non-empty `description` field

#### Scenario: Command invocable

- **WHEN** the user types `/experiments:commander-update-patch`
- **THEN** Claude SHALL execute the command instructions

---

### Requirement: README Listing Updated

The plugin's `README.md` SHALL list the new command (`commander-update-patch`) and the new skill (`commander-update-orchestrator`) under their respective sections. Existing entries SHALL be preserved.

#### Scenario: README mentions new artifacts

- **WHEN** reading `claude-plugins/experiments/README.md` after this change
- **THEN** the file SHALL reference `commander-update-patch` in its commands section
- **AND** SHALL reference `commander-update-orchestrator` in its skills section

---

### Requirement: Commander Update Patch Plugin Version Bump

When `commander-update-patch.md` and the `commander-update-orchestrator` skill folder are added (or their behavior modified), the experiments plugin version SHALL be bumped consistently across:

- `claude-plugins/experiments/.claude-plugin/plugin.json`
- `claude-plugins/experiments/package.json`
- `.claude-plugin/marketplace.json` (the `experiments` entry)

All three files SHALL carry the same version number after the change.

#### Scenario: Version consistency post-change

- **WHEN** examining `plugin.json`, `package.json`, and `marketplace.json` (for the `experiments` entry) after this change lands
- **THEN** all three SHALL declare the same version number
- **AND** that version SHALL be strictly greater than the version on the previous commit

---

### Requirement: `commander-update-deep-patch.md` command file present and listed in README

The `experiments` plugin SHALL include a slash command file at `claude-plugins/experiments/commands/commander-update-deep-patch.md` and SHALL list it in `claude-plugins/experiments/README.md` under the commands section adjacent to its shallow sibling `commander-update-patch.md`.

The command file SHALL carry YAML frontmatter with a non-empty `description` field that explicitly states the "deep" research posture and the "patch level only" scope.

#### Scenario: Command file present

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** `commander-update-deep-patch.md` SHALL exist
- **AND** SHALL contain YAML frontmatter with a non-empty `description` field

#### Scenario: README lists the new command

- **WHEN** examining `claude-plugins/experiments/README.md`
- **THEN** the commands section SHALL list `/experiments:commander-update-deep-patch` with a short blurb
- **AND** the listing SHALL appear near `/experiments:commander-update-patch` for discoverability

---

### Requirement: Plugin version bump driven by release-please

The `experiments` plugin version SHALL be bumped on the next release-please PR triggered by the `feat(experiments): /experiments:commander-update-deep-patch command (MON-199)` commit message.

#### Scenario: Release PR bumps the version

- **WHEN** release-please opens the next release PR after that commit
- **THEN** the PR bumps the `experiments` plugin version

### Requirement: No manual version edits for the deep patch command

No manual edits to `claude-plugins/experiments/.claude-plugin/plugin.json`, `claude-plugins/experiments/package.json`, or `.claude-plugin/marketplace.json` SHALL be made as part of this change — the version bump is the responsibility of the release-please flow adopted in [MON-194](https://linear.app/monolab/issue/MON-194) (commit `3ea84bd feat(plugins)!: adopt claude-plugin-tag release flow`).

#### Scenario: No manual version edits

- **WHEN** examining the diff for this change
- **THEN** `claude-plugins/experiments/.claude-plugin/plugin.json`, `claude-plugins/experiments/package.json`, and `.claude-plugin/marketplace.json` SHALL NOT have manual version edits in any of the change's commits
- **AND** the version bump is deferred to release-please's next PR

### Requirement: Engines update cascade registration

The `experiments` plugin SHALL provide the four engines-level commands and the two engines skills, auto-discovered from the plugin's `commands/` and `skills/` directories (no manifest hand-edit; the plugin version is release-please-driven). The commands are `/experiments:npm-update-engines`, `/experiments:npm-update-deep-engines`, `/experiments:commander-update-engines`, and `/experiments:commander-update-deep-engines`; the skills are `detect-toolchain-surfaces` and `apply-engine-bumps`.

#### Scenario: Engines commands present and discoverable

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** `npm-update-engines.md`, `npm-update-deep-engines.md`, `commander-update-engines.md`, and `commander-update-deep-engines.md` SHALL exist, each with non-empty `description` frontmatter

#### Scenario: Engines skills present

- **WHEN** examining `claude-plugins/experiments/skills/`
- **THEN** `detect-toolchain-surfaces/SKILL.md` and `apply-engine-bumps/SKILL.md` SHALL exist with non-empty `description` frontmatter

### Requirement: README lists the engines commands

The plugin `README.md` SHALL list the four new engines-level commands alongside the existing patch/minor/major rows.

#### Scenario: README documents the engines row

- **WHEN** reading `claude-plugins/experiments/README.md`
- **THEN** it SHALL list the four engines commands

### Requirement: `commander-config-add.md` command file present and listed in README

The `experiments` plugin SHALL include a slash command file at `claude-plugins/experiments/commands/commander-config-add.md` and SHALL list it in `claude-plugins/experiments/README.md` under the commands section. Existing entries SHALL be preserved.

This is the staging home for the `commander:config-*` family (the same plugin as the `commander-update-*` commands); it graduates to the `commander` plugin later, exactly as the CRUD commands did.

#### Scenario: Command file present

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** `commander-config-add.md` SHALL exist
- **AND** SHALL contain YAML frontmatter with a non-empty `description` field

#### Scenario: README lists the new command

- **WHEN** examining `claude-plugins/experiments/README.md`
- **THEN** the commands section SHALL list `/experiments:commander-config-add` with a short blurb
- **AND** existing entries SHALL be preserved

### Requirement: Frontmatter and invocation of `commander-config-add`

The `commander-config-add.md` command file SHALL carry YAML frontmatter with a non-empty `description` field. The command SHALL be invocable as `/experiments:commander-config-add`.

#### Scenario: Command invocable

- **WHEN** the user types `/experiments:commander-config-add`
- **THEN** Claude SHALL execute the command instructions

### Requirement: Deep-update artifact glossary

The deep-update family SHALL use three distinct, non-colliding artifact names to eliminate confusion with Claude Code plan mode:

- `dossier.md` — the single global, deduplicated research document (formerly `plan.md`).
- `changeset.md` — a per-project concrete apply plan (target file paths, before/after snippets, exact old/new strings).
- Claude Code **plan mode** — the harness feature only.

No pipeline artifact of the deep-update family SHALL be named `plan.md`.

#### Scenario: No artifact named plan.md

- **WHEN** examining the artifacts a deep-update run writes under its run directory
- **THEN** the global research document SHALL be named `dossier.md`
- **AND** each per-project apply plan SHALL be named `changeset.md`
- **AND** no artifact SHALL be named `plan.md`

### Requirement: The research phase is named synthesis

The internal research phase of the deep-update family formerly named `planning` SHALL be named `synthesis`.

#### Scenario: Phase renamed to synthesis

- **WHEN** examining the research workflow's phase vocabulary
- **THEN** the synthesis phase SHALL be named `synthesis`
- **AND** SHALL NOT be named `planning`

### Requirement: The word plan is reserved for plan mode

Within the deep-update family's command and skill prose, the word "plan"/"planning" SHALL refer only to Claude Code plan mode, except in the names that "Retained legacy plan names" lists. Files outside the deep-update family (e.g. the shallow update commands) are outside this requirement's scope.

#### Scenario: "plan" reserved for the harness feature

- **WHEN** deep-update-family command or skill prose refers to writing or reviewing a pipeline document
- **THEN** it SHALL use `dossier` or `changeset` for the artifact
- **AND** SHALL use "plan"/"planning" only for Claude Code plan mode or a carved-out legacy name (run-directory terms, `## PR plan`)

### Requirement: Retained legacy plan names

In the deep-update family's command and skill prose, these retained legacy names SHALL be carved out of the reservation of the word "plan" for plan mode: the run-directory storage path `~/.claude/experiments/plans/` and its derived terms ("plan directory", "plan-dir", `planDirName` — kept for on-disk compatibility), and the `## PR plan` section name produced by `partition-breaking-changes`.

#### Scenario: Plan directory

- **WHEN** a command's prose names the run directory
- **THEN** it MAY say "plan directory", "plan-dir" or `planDirName`, kept for on-disk compatibility

### Requirement: No plan under the knowledge root

The reservation of the word "plan" SHALL extend to the knowledge root (`~/.claude/experiments/knowledge/`, or its `knowledge_root` override): no file name, directory name, frontmatter key or heading under that root SHALL contain the word "plan". The one carve-out SHALL be the opaque run identifier `runId`, whose value is the legacy `planDirName` carried over verbatim; the word SHALL NOT appear under the knowledge root in any other position.

#### Scenario: No "plan" under the knowledge root

- **WHEN** examining every file name, directory name, frontmatter key and heading under the knowledge root
- **THEN** none SHALL contain the word "plan"
- **AND** the only permitted occurrence SHALL be inside the value of the opaque `runId`, which is the legacy `planDirName`
- **AND** the naming vocabulary SHALL be run, knowledge, note and hub

### Requirement: Vocabulary under the knowledge root

Under the knowledge root the vocabulary SHALL be run, knowledge, note and hub.

#### Scenario: Names under the knowledge root

- **WHEN** examining the names used under the knowledge root
- **THEN** the naming vocabulary is run, knowledge, note and hub

---

### Requirement: Changelog fetch is a deterministic executable

Changelog retrieval SHALL be performed by a deterministic plugin executable (preserving the `npm-changelog` cache contract), not by a prose instruction an agent may skip. Research subagents SHALL invoke the executable per package; the step SHALL either complete or return a structured error, and SHALL NOT be satisfiable without producing (or explicitly erroring on) cache entries.

#### Scenario: Fetch runs as a script per package

- **WHEN** the research phase processes a package
- **THEN** it SHALL invoke the changelog-fetch executable for that package and version range
- **AND** the executable SHALL write the changelog to the cache or record a structured per-package error

#### Scenario: Missing changelog is recorded, not skipped silently

- **WHEN** the changelog-fetch executable cannot find a changelog source (e.g. `@types/*`, internal-only packages)
- **THEN** it SHALL record a structured error for that package
- **AND** processing SHALL continue to the next package rather than aborting the group

#### Scenario: Fetch cannot be bypassed under context pressure

- **WHEN** the pipeline reaches the dossier gate
- **THEN** the dossier compliance check SHALL fail unless the changelog cache contains an entry (or a recorded error) for every package in the bump set

### Requirement: Chronology assembled by script from cache

The `## Changelogs` chronology section SHALL be assembled by a deterministic script from the on-disk changelog cache and linked or embedded by the dossier. No agent SHALL re-type changelog bodies into the dossier.

#### Scenario: Chronology built from cache

- **WHEN** the dossier is assembled
- **THEN** the `## Changelogs` section SHALL be produced by a script reading the changelog cache
- **AND** SHALL cover every package present in the bump set (with a per-package sentinel where no changelog is available)

#### Scenario: No changelog bodies re-typed by an agent

- **WHEN** examining how the chronology section is produced
- **THEN** its content SHALL originate from the script-assembled cache read
- **AND** SHALL NOT be re-authored from an agent's context

### Requirement: Dossier synthesis by teammate with two-layer compliance check

The global dossier SHALL be authored by a named synthesizer teammate and validated before it is shown to the user. The two layers are defined by "Deterministic dossier check" and "Semantic dossier check". Violations SHALL be relayed to the still-alive synthesizer for repair; the repair loop SHALL be capped (at most 3 rounds) with residual violations escalated into the user gate rather than looped indefinitely.

#### Scenario: Dossier validated before user sees it

- **WHEN** the synthesizer teammate finishes writing `dossier.md`
- **THEN** the deterministic check SHALL run against the changelog cache and bump set
- **AND** the fresh-eyes check SHALL run
- **AND** the user gate SHALL NOT open until the dossier passes or the repair cap is reached

#### Scenario: Repair loop is capped

- **WHEN** the dossier still fails the check after 3 repair rounds
- **THEN** the pipeline SHALL stop looping
- **AND** the residual violations SHALL be surfaced in the user gate

### Requirement: Deterministic dossier check

Dossier validation SHALL comprise (1) a deterministic layer that asserts structural completeness against the changelog cache and bump set (the changelog cache contains an entry or a recorded error for every bump-set package; every bump-set package has a chronology block; required headings present; empty sections carry sentinels — this enumeration is the single normative home for the deterministic check's criteria).

#### Scenario: Deterministic check catches a missing chronology block

- **WHEN** a bump-set package has no chronology block in the dossier
- **THEN** the deterministic check SHALL fail
- **AND** the violation SHALL be relayed to the synthesizer teammate for repair

### Requirement: Semantic dossier check

Dossier validation SHALL also comprise (2) a fresh-eyes subagent that checks semantic fidelity (findings are grounded in the changelogs; hints reference real areas; priorities are coherent).

#### Scenario: Finding not grounded in a changelog

- **WHEN** a finding of the dossier has no support in the changelogs
- **THEN** the fresh-eyes subagent reports it as a violation

### Requirement: Main-window context diet

The orchestrator (main conversation) SHALL hold only paths and small status digests (target ≤ ~30 lines each; structured tables such as the bump set may exceed the target but SHALL remain bounded digests, never full artifact bodies) during a deep-update run; it SHALL NOT load changelog bodies, per-group research files, or the dossier into its own context.

The main SHALL NOT load run-note bodies, package-hub bodies, or `outcome.json` into its own context at any point of a deep-update run.

#### Scenario: Heavy content stays out of the main context

- **WHEN** the pipeline produces changelogs, research files, or the dossier
- **THEN** the main SHALL reference them by path
- **AND** SHALL NOT ingest their full contents to reach the apply phase

### Requirement: Install output stays on disk

During a deep-update run, `ncu`/install output SHALL be redirected to on-disk logs; the main SHALL receive a digest and, on failure only, a bounded tail (at most ~40 lines). Verbatim streaming of `ncu`/install output into the main conversation SHALL NOT occur.

#### Scenario: Install output goes to disk, not the main window

- **WHEN** a bump/install runs during apply
- **THEN** its stdout/stderr SHALL be written to an on-disk log
- **AND** the main SHALL receive a digest, with a bounded tail surfaced only on failure

### Requirement: One line per knowledge step

During a deep-update run, knowledge recall and knowledge persistence SHALL each contribute exactly one line to the main. Recall's line SHALL be selected from the authoritative recall result: `Knowledge: no base at <root>` when `baseAbsent` is true; `Knowledge: recall failed (<reason>)` when `error` is present or no usable matcher result exists; otherwise `Knowledge: <e> exact, <o> overlap, <p> prior, <r> related of <n> packages`.

#### Scenario: Knowledge steps contribute one digest line each

- **WHEN** a deep-update run performs knowledge recall and then knowledge persistence
- **THEN** the main SHALL receive exactly one line from recall and exactly one line from persistence
- **AND** SHALL NOT load run-note bodies, package-hub bodies, or `outcome.json`
- **AND** the per-package summaries SHALL be written by a subagent, not by the main

### Requirement: Persistence line

During a deep-update run, the line of knowledge persistence SHALL be `Knowledge: persisted <runId> → <root> (<p> packages, <h> hubs, <d> distilled, status <ok|draft>)`, or `Knowledge: not persisted (<reason>)` when persistence is skipped or fails.

#### Scenario: Persistence skipped

- **WHEN** knowledge persistence is skipped in a deep-update run
- **THEN** its only line is `Knowledge: not persisted (<reason>)`

### Requirement: Knowledge notes are read and written outside the main

During a deep-update run, the per-package summaries that fill the run notes and package hubs SHALL be written by a subagent, and every other read of note or run content for knowledge purposes SHALL happen inside a script or a subagent.

#### Scenario: Summaries of a run

- **WHEN** a run is persisted and its notes need per-package summaries
- **THEN** a subagent writes them

---

### Requirement: Per-project apply gate with turn-boundary pause

Per project, a single teammate SHALL perform reconnaissance and write `changeset.md` as its turn-1 task, then end its turn (pausing at the turn boundary) without modifying any source file. Before opening the user gate, the orchestrator SHALL run a deterministic check that no source file was modified during turn 1; if a file was modified, the run SHALL abort for that project. Teammate completion messages SHALL NOT be trusted; the orchestrator SHALL verify the applied result on disk.

#### Scenario: Teammate pauses before editing

- **WHEN** the apply teammate completes turn 1
- **THEN** `changeset.md` SHALL exist with concrete edits
- **AND** no source file SHALL have been modified
- **AND** the orchestrator's pre-gate check SHALL confirm the source is untouched

#### Scenario: Early edit aborts the project

- **WHEN** the pre-gate check finds a source file was modified during turn 1
- **THEN** the run SHALL abort for that project without opening the user gate

#### Scenario: Result verified on disk

- **WHEN** the teammate reports the apply is complete
- **THEN** the orchestrator SHALL verify the applied changes on disk
- **AND** SHALL NOT rely on the teammate's completion message alone

### Requirement: The orchestrator owns the apply gate

The human approval gate SHALL be owned by the orchestrator, not by the teammate's native plan-mode approval (which is decided by the lead autonomously and never reaches the human). On approval the orchestrator SHALL send the still-alive teammate a proceed instruction to apply; on reject-with-feedback it SHALL relay the feedback for the teammate to revise `changeset.md` and re-present.

#### Scenario: Approval resumes the same teammate to apply

- **WHEN** the user approves the changeset
- **THEN** the orchestrator SHALL NOT apply edits itself
- **AND** SHALL send the still-alive teammate a proceed instruction
- **AND** the teammate SHALL apply the approved edits with its reconnaissance context intact

#### Scenario: Reject-with-feedback loops through revision

- **WHEN** the user rejects the presented changeset with feedback
- **THEN** the orchestrator SHALL relay the feedback to the still-alive teammate to revise `changeset.md`
- **AND** SHALL re-present the revised changeset through the same gate

### Requirement: Human approval gate interface

The per-project human approval gate SHALL default to the orchestrator's plan mode as its review/iteration surface: the orchestrator enters plan mode, presents the changeset via the plan-approval flow, and on approval leaves plan mode and delegates the apply to the teammate rather than implementing in the main. In either case (plan mode or the fallback interface) the gate SHALL block for the human, and approval SHALL result in delegating the apply to the teammate.

#### Scenario: Primary — plan mode used only to gate

- **WHEN** the orchestrator presents a changeset via plan mode
- **THEN** approval SHALL NOT cause the main to implement the edits
- **AND** the orchestrator SHALL delegate the apply to the teammate

#### Scenario: Gate blocks for the human

- **WHEN** the gate is presented through either interface
- **THEN** the flow SHALL NOT continue to the apply until the human responds

### Requirement: Fallback interface of the approval gate

The fallback interface of the per-project human approval gate SHALL be `AskUserQuestion` showing the changeset digest, used only when the orchestrator's plan-mode approval is unavailable or non-blocking in the active runtime (e.g. non-interactive execution).

#### Scenario: Fallback — AskUserQuestion gate

- **WHEN** the orchestrator's plan-mode approval is unavailable or non-blocking in the active runtime (e.g. non-interactive execution)
- **THEN** the gate SHALL be presented via `AskUserQuestion` with the changeset digest
- **AND** approval SHALL delegate the apply to the teammate

### Requirement: Sequential cross-project apply with stop-on-fail

In the cross-project (`commander-update-deep-*`) flow, per-project apply SHALL run sequentially. On a per-project failure the run SHALL pause and ask the user whether to stop or continue with the remaining projects, rather than silently continuing or aborting the whole run.

#### Scenario: Failure pauses for a user decision

- **WHEN** applying to a project fails
- **THEN** the run SHALL pause
- **AND** SHALL ask the user whether to stop or continue with the remaining projects

### Requirement: Research fan-out gates at the workflow boundary

The research fan-out (scan → fetch → research → chronology → dossier check) MAY be orchestrated as a background workflow with journaled, resumable steps. Because a background workflow cannot prompt the user mid-flight, all user gates SHALL be placed at the post-fan-out boundary, not inside the fan-out. When a resumable workflow is used, its journal SHALL be the single resume source of truth (no parallel phase-state file).

#### Scenario: No mid-fan-out user prompt

- **WHEN** the research fan-out runs as a background workflow
- **THEN** user gates SHALL occur only after the fan-out returns
- **AND** SHALL NOT be required mid-fan-out

#### Scenario: Single resume source of truth

- **WHEN** a resumable workflow orchestrates the fan-out
- **THEN** resume SHALL be driven by the workflow journal
- **AND** SHALL NOT rely on a separate phase-state file

### Requirement: Deep command family consolidation

The deep-update commands SHALL share a single parameterized contract plus a per-level delta table (patch/minor/major/engines) rather than duplicating a near-identical prose contract across separate files. A behavioral rule (e.g. the requirement to include the `## Changelogs` chronology) SHALL be expressed once and apply to every level, so it cannot be present in one level's file and absent in another's.

#### Scenario: Shared behavior expressed once

- **WHEN** examining the deep-update command contract
- **THEN** behavior common to all levels SHALL be defined once in a shared contract
- **AND** SHALL NOT be independently restated per level in a way that can drift

#### Scenario: Level differences captured in a delta table

- **WHEN** a level introduces level-specific behavior (e.g. major adds breaking-change partitioning; engines uses toolchain surfaces)
- **THEN** that difference SHALL be captured in the per-level delta table
- **AND** the shared contract SHALL remain the single source for common behavior

---

### Requirement: Comment discipline registration

The `experiments` plugin SHALL provide the two comment-discipline skills and the one command, auto-discovered from the plugin's `skills/` and `commands/` directories with no manifest hand-edit. The skills are `writing-comments` and `purge-comment-noise`; the command is `/experiments:purge-comments`.

The plugin `README.md` SHALL list the two new skills and the new command alongside the existing entries.

#### Scenario: Skills auto-discovered

- **WHEN** examining the plugin structure
- **THEN** `skills/writing-comments/SKILL.md` and `skills/purge-comment-noise/SKILL.md` SHALL exist
- **AND** neither SHALL be registered by hand in `plugin.json`

#### Scenario: Command auto-discovered

- **WHEN** examining the plugin structure
- **THEN** `commands/purge-comments.md` SHALL exist
- **AND** SHALL NOT be registered by hand in `plugin.json`

#### Scenario: README listing updated

- **WHEN** examining `claude-plugins/experiments/README.md`
- **THEN** it SHALL list `writing-comments`, `purge-comment-noise`, and `/experiments:purge-comments`

### Requirement: No manual version edits for comment discipline

No manual version edits SHALL be made to `claude-plugins/experiments/.claude-plugin/plugin.json`, `claude-plugins/experiments/package.json`, or the repo-root marketplace manifest at `/.claude-plugin/marketplace.json` as part of this change — the version bump is release-please's responsibility.

#### Scenario: No manual version edits

- **WHEN** examining the diff for this change
- **THEN** `claude-plugins/experiments/.claude-plugin/plugin.json`, `claude-plugins/experiments/package.json`, and the repo-root `/.claude-plugin/marketplace.json` SHALL NOT have manual version edits

---

### Requirement: Marketplace registration is repo-root only

The `experiments` plugin SHALL be registered for distribution solely in the repo-root marketplace manifest at `/.claude-plugin/marketplace.json`, which `release-please-config.json` names as the extra-file target for the plugin's version. That manifest SHALL be the authoritative registration.

No plugin-local marketplace manifest SHALL exist at `claude-plugins/experiments/.claude-plugin/marketplace.json`.

#### Scenario: Root registration is authoritative

- **WHEN** release-please bumps the `experiments` plugin version
- **THEN** it SHALL write the repo-root `/.claude-plugin/marketplace.json` named in `release-please-config.json`
- **AND** the deletion of the plugin-local copy SHALL NOT change what any tool resolves

### Requirement: Orphan plugin-local manifest deleted

The orphan copy at `claude-plugins/experiments/.claude-plugin/marketplace.json` carrying only a stale version field SHALL be deleted by this change, which is a removal of an unread file rather than a manual version edit: nothing resolves that path, and release-please never wrote it. Its removal SHALL leave `experiments` consistent with its sibling plugins, whose `.claude-plugin/` directories hold `plugin.json` alone.

#### Scenario: Orphan plugin-local manifest removed

- **WHEN** examining `claude-plugins/experiments/.claude-plugin/` after this change
- **THEN** it SHALL contain `plugin.json` only
- **AND** `marketplace.json` SHALL NOT be present

#### Scenario: Sibling plugins carry no plugin-local manifest

- **WHEN** examining every `.claude-plugin/` directory under `claude-plugins/`
- **THEN** none SHALL contain a `marketplace.json`

---

### Requirement: Run knowledge registration

The `experiments` plugin SHALL provide the two run-knowledge skills and the two run-knowledge commands, auto-discovered from the plugin's `skills/` and `commands/` directories with no manifest hand-edit. The skills are `persist-run-knowledge` and `recall-run-knowledge`; the commands are `/experiments:knowledge-persist` and `/experiments:knowledge-recall`.

The plugin `README.md` SHALL list the two new skills and the two new commands alongside the existing entries.

#### Scenario: Skills auto-discovered

- **WHEN** examining the plugin structure
- **THEN** `skills/persist-run-knowledge/SKILL.md` and `skills/recall-run-knowledge/SKILL.md` SHALL exist
- **AND** neither SHALL be registered by hand in `plugin.json`

#### Scenario: Commands auto-discovered

- **WHEN** examining the plugin structure
- **THEN** `commands/knowledge-persist.md` and `commands/knowledge-recall.md` SHALL exist
- **AND** neither SHALL be registered by hand in `plugin.json`

#### Scenario: README listing updated

- **WHEN** examining `claude-plugins/experiments/README.md`
- **THEN** it SHALL list `persist-run-knowledge`, `recall-run-knowledge`, `/experiments:knowledge-persist`, and `/experiments:knowledge-recall`

### Requirement: Run knowledge scripts and their tests

The `claude-plugins/experiments/scripts/README.md` table SHALL gain one row per new script — `copy-run-knowledge.mjs`, `check-knowledge-note.mjs`, `build-knowledge-index.mjs` and `match-knowledge.mjs` — and the existing `check-dossier.mjs` row SHALL record that the script now accepts the optional `## Prior runs` dossier section.

The new scripts' tests SHALL run through `pnpm --filter @m0n0lab/plugin-experiments run test:unit`.

#### Scenario: Scripts README table updated

- **WHEN** examining `claude-plugins/experiments/scripts/README.md`
- **THEN** it SHALL have a row for `copy-run-knowledge.mjs`, `check-knowledge-note.mjs`, `build-knowledge-index.mjs`, and `match-knowledge.mjs`
- **AND** the `check-dossier.mjs` row SHALL record the optional `## Prior runs` section it now accepts

#### Scenario: Tests run through the plugin's unit target

- **WHEN** running the tests of the new scripts
- **THEN** they SHALL run via `pnpm --filter @m0n0lab/plugin-experiments run test:unit`

### Requirement: No manual version edits for run knowledge

No manual version edits SHALL be made to `claude-plugins/experiments/.claude-plugin/plugin.json`, `claude-plugins/experiments/package.json`, or the repo-root marketplace manifest at `/.claude-plugin/marketplace.json` as part of this change — the version bump is release-please's responsibility. Adding the `userConfig` block to `plugin.json` is a manifest content edit and SHALL NOT be accompanied by a version change.

#### Scenario: No manual version edits

- **WHEN** examining the diff for this change
- **THEN** `claude-plugins/experiments/.claude-plugin/plugin.json`, `claude-plugins/experiments/package.json`, and the repo-root `/.claude-plugin/marketplace.json` SHALL NOT have manual version edits

---

### Requirement: Knowledge steps belong to the shared deep contract

The knowledge recall step (after grouping, before the workflow dispatch), the knowledge persistence step (after apply, before the `delete-plan` / `keep-plan` cleanup prompt), and the `_meta.json` `phase: "executing"` / `phase: "done"` writes SHALL be part of the single parameterized deep contract, in both the single-project orchestrator and the cross-project orchestrator.

#### Scenario: An engines deep run recalls and persists

- **WHEN** a deep-update run at level `engines` groups its update set and later reaches apply
- **THEN** it SHALL perform recall after grouping and before the workflow dispatch
- **AND** SHALL perform persistence after apply and before the cleanup prompt
- **AND** SHALL have written `phase: "executing"` at the start of apply and `phase: "done"` once apply completed

### Requirement: Knowledge steps are not restated per level

Being part of the shared contract, the knowledge recall step, the knowledge persistence step and the `phase` writes SHALL apply at every level — `patch`, `minor`, `major` and `engines` — and SHALL NOT be restated per level. A per-level file SHALL NOT carry its own copy of them, and SHALL NOT redefine, weaken or omit them.

#### Scenario: Levels inherit rather than restate

- **WHEN** examining the per-level deep contracts for `patch`, `minor`, `major` and `engines`
- **THEN** none SHALL carry its own statement of the recall step, the persist step, or the phase writes
- **AND** all four SHALL inherit them from the shared contract

### Requirement: Shallow commands skip the knowledge steps

The shallow update commands are outside the shared deep contract: they SHALL NOT perform recall, SHALL NOT perform persistence, and SHALL NOT write `phase` values.

#### Scenario: A shallow run does neither

- **WHEN** a shallow update command runs to completion
- **THEN** it SHALL NOT perform recall
- **AND** SHALL NOT perform persistence
- **AND** SHALL NOT write to the knowledge root
