# npm-update-apply Specification

## Purpose

The `apply-npm-updates` skill (the `npm-update-apply` capability) is the single source of truth for the single-project npm apply mechanism. It accepts a fully-resolved, single-project apply spec and performs the mechanical apply (generic `ncu` bumps, `pnpm-workspace.yaml` catalog edits, override commands, and a single install), returning a structured, composable result. It is level-agnostic — behavior is parameterized solely by `target` — and leaves all consumer-facing messaging and conflict/override resolution to the caller.
## Requirements
### Requirement: Skill location and structure

The `experiments` plugin SHALL include a skill at `claude-plugins/experiments/skills/apply-npm-updates/SKILL.md` with YAML frontmatter declaring a non-empty `description` field. The skill SHALL be invocable via the `Skill` tool by the single-project update commands (`/experiments:npm-update-patch`, `/experiments:npm-update-minor`, and their deep variants) and, once per project, by the `commander-update-orchestrator` skill.

#### Scenario: Skill file exists

- **WHEN** examining `claude-plugins/experiments/skills/`
- **THEN** the directory `apply-npm-updates/` SHALL exist
- **AND** SHALL contain a `SKILL.md` file with non-empty `description` frontmatter

#### Scenario: Skill is invocable by consumers

- **WHEN** a consumer command or the orchestrator invokes the skill via the `Skill` tool with a resolved apply spec
- **THEN** the skill performs the mechanical apply for that one project and returns its structured result

### Requirement: Built-in tools only, and the single source of the apply recipe

The `apply-npm-updates` skill SHALL be implemented entirely with Claude Code built-in tools (`Read`, `Bash`, `Edit`, `Write`) and SHALL NOT introduce a new runtime dependency, library, or sidecar package. The skill is the single source of truth for the single-project npm apply mechanism; consumers SHALL NOT restate the `ncu` / catalog-edit / install recipe inline.

#### Scenario: Consumer needs an apply

- **WHEN** an update command needs to bump, edit catalogs and install
- **THEN** it invokes the skill and does not restate the recipe inline

---

### Requirement: Mechanical apply input contract

The skill SHALL accept a fully-resolved, single-project apply spec with exactly these inputs (the caller resolves conflict policy, override decisions, and `--filter` membership before invoking):
- `packageManager`, `cwd` and `target` (required)
- `cooldown`, `manifestBumps`, `catalogEdits`, `overrideCommands` and `skipInstall` (optional)

The skill SHALL reject an unknown `packageManager` or `target` before any side effect.

#### Scenario: Unknown target rejected before side effects

- **WHEN** the caller invokes the skill with `target: "junk"`
- **THEN** the skill aborts with an invalid-target error and performs no `ncu`, catalog edit, override command, or install

#### Scenario: Resolved spec is consumed as-is

- **WHEN** the caller passes `manifestBumps`, `catalogEdits`, and `overrideCommands` already partitioned
- **THEN** the skill applies exactly those, performing no override matching, no conflict resolution, and no `pick-subset` parsing of its own

### Requirement: Package manager and working directory inputs

The apply spec SHALL have these inputs:

- `packageManager` (required) — one of `pnpm`, `npm`, `yarn`, `bun`, `deno`.
- `cwd` (required) — absolute path of the project whose manifests are bumped. Every `Bash` invocation SHALL run with this working directory (or use absolute `--packageFile` paths); the skill SHALL NOT mutate the caller's shell state across invocations.

#### Scenario: Working directory of the caller

- **WHEN** the skill runs with a `cwd` other than the caller's directory
- **THEN** every `Bash` invocation runs in `cwd` or uses absolute `--packageFile` paths, and the caller's shell state is not changed

### Requirement: Target input

The apply spec SHALL have this input:

- `target` (required) — one of `patch`, `minor`, `major`. Mapped to an internal `ncuTarget` before reaching `ncu --target` (`patch`→`patch`, `minor`→`minor`, `major`→`latest`); see "Generic package.json bumps via npm-check-updates" below. Rejected if unknown. (`engines` is not an apply target — `apply-engine-bumps` handles the toolchain bump with no `ncu`.)

#### Scenario: Major target

- **WHEN** `target` is `major`
- **THEN** `ncu --target` receives `latest`

### Requirement: Cooldown, override and install inputs

The apply spec SHALL accept these inputs:

- `cooldown` (optional) — release-age period to pass as `ncu --cooldown`; omitted for `pnpm` (ncu reads `pnpm-workspace.yaml` natively).
- `overrideCommands` (optional) — array of `{ id, command }`, the already-interpolated override commands in declaration order.
- `skipInstall` (optional, default `false`) — when `true`, the final install is skipped (every accepted package was handled by an override that runs its own install).

#### Scenario: Install skipped

- **WHEN** `skipInstall` is `true`
- **THEN** the final install is skipped

### Requirement: Manifest and catalog inputs

The apply spec SHALL accept these inputs:

- `manifestBumps` (optional) — array of `{ sourceFile, names: string[], includeFilter: boolean }`; one `package.json` manifest per element.
- `catalogEdits` (optional) — array of `{ name, targetVersion, catalogSource? }`. `catalogSource` identifies the exact source to edit: `{ sourceFile, manager: "pnpm"|"bun", field: { kind: "default" } | { kind: "named"; name: string }, underWorkspaces?: boolean }`.

#### Scenario: Two manifests

- **WHEN** updates belong to two `package.json` manifests
- **THEN** `manifestBumps` holds one element per manifest

### Requirement: Default catalog source

When a `catalogEdits` element omits `catalogSource`, the skill SHALL assume the legacy pnpm default — `{ sourceFile: "pnpm-workspace.yaml", manager: "pnpm", field: { kind: "default" } }` — preserving byte-identical behavior for existing pnpm callers.

#### Scenario: catalogEdits without catalogSource defaults to pnpm

- **WHEN** a `catalogEdits` element omits `catalogSource`
- **THEN** the skill targets `pnpm-workspace.yaml` under the top-level `catalog:` block (legacy behavior, byte-identical)

---

### Requirement: Generic package.json bumps via npm-check-updates

For each `manifestBumps` element (a `package.json` `sourceFile`), the skill SHALL invoke `npm-check-updates@21.0.2` exactly once via the package-manager runner prefix (`pnpm dlx`, `npx -y`, `yarn dlx`, `bunx`, `deno run --allow-read --allow-net npm:`), with the same invocation shape, `<ncuTarget>` resolution table, `--removeRange` exact-pin rule, `--filter` rules, and catalog-reference guard as today (all unchanged).

#### Scenario: One invocation per manifest

- **WHEN** `manifestBumps` has two elements
- **THEN** `npm-check-updates@21.0.2` is invoked exactly once for each

### Requirement: ncu output goes to a log

**Output handling (replaces verbatim streaming):** the skill SHALL redirect `ncu` stdout/stderr to an on-disk log file — under the caller-provided run directory (`<run-dir>/logs/`) when one is supplied, else a temporary path — and surface a one-line digest per manifest. Verbatim streaming of `ncu` output into the conversation SHALL NOT occur.

#### Scenario: ncu output goes to a log, not the conversation

- **WHEN** the skill runs `ncu` for a manifest
- **THEN** the full stdout/stderr is written to an on-disk log
- **AND** the conversation receives a one-line digest, not the verbatim output

### Requirement: ncu failure stops the apply

If `ncu` exits non-zero for a manifest, the skill SHALL stop immediately, surface a bounded tail of the log (at most ~40 lines), and return a structured failure `{ step: "ncu", sourceFile, exitCode, appliedSoFar }` without printing any consumer-specific abort message.

#### Scenario: ncu failure returns structured failure, not consumer copy

- **WHEN** `ncu` exits non-zero on a manifest
- **THEN** the skill stops, surfaces at most ~40 tail lines from the log, returns `{ step: "ncu", sourceFile, exitCode, appliedSoFar }`, and does NOT run the install or any override command
- **AND** the skill does NOT print a `Re-run /experiments:...` or `Stopping the run...` line (the caller owns that copy)

---

### Requirement: Catalog source edits

For each `catalogEdits` element, the skill SHALL bump the entry **in its catalog source** (resolved from `catalogSource`, defaulting to `pnpm-workspace.yaml` when absent) by replacing its value with the **exact** version — `targetVersion` with any leading range operator (`^`/`~`/`=`) stripped — preserving surrounding whitespace, comments, and the order of other keys. This is an in-place `Edit`, never an `npm-check-updates` invocation (ncu does not rewrite catalog sources for pnpm or bun).

#### Scenario: pnpm default catalog value pinned exact in place

- **WHEN** `catalogEdits` includes `{ name: "zod", targetVersion: "^3.24.1" }` with no `catalogSource`
- **THEN** the skill rewrites the `zod` key under the top-level `catalog:` block in `pnpm-workspace.yaml` to `3.24.1` (exact, prefix stripped)
- **AND** does NOT invoke `npm-check-updates` for the catalog file

### Requirement: Consumer catalog references are not touched

The skill SHALL NOT touch any consumer `package.json` entry that is a `catalog:` reference.

#### Scenario: Consumer catalog reference untouched

- **WHEN** a consumer `package.json` declares `"zod": "catalog:"` / `"react": "catalog:react17"` (pnpm) or `"eslint-plugin-storybook": "catalog:default"` (Bun)
- **THEN** the skill does NOT modify that consumer `package.json`

### Requirement: pnpm catalog edits

For each **pnpm** element of `catalogEdits` (`catalogSource.manager === "pnpm"` or omitted), the skill SHALL do this: in `pnpm-workspace.yaml`, locate the catalog block from `catalogSource.field` — `{ kind: "default" }` (or omitted `catalogSource`) → the top-level `catalog:` block; `{ kind: "named", name }` → the `catalogs.<name>` block under the `catalogs:` map — then locate the `name` key within that block and replace its value with the exact version.

#### Scenario: pnpm named catalog pinned

- **WHEN** `catalogEdits` includes `{ name: "react", targetVersion: "18.3.1", catalogSource: { sourceFile: "pnpm-workspace.yaml", manager: "pnpm", field: { kind: "named", name: "react17" } } }`
- **THEN** the skill rewrites the `react` key under `catalogs.react17` in `pnpm-workspace.yaml` to `18.3.1` in place, preserving formatting and key order
- **AND** does NOT modify the `react` key under any other catalog block

### Requirement: pnpm catalog edits with a repeated token

When the `name: <version>` token is not unique within `pnpm-workspace.yaml` (the same dep appears in more than one catalog block, e.g. `catalog.react` and `catalogs.react17.react`), the `Edit` match SHALL include enough surrounding context (neighboring keys or the enclosing block's opening line) to scope the replacement to the block resolved from `catalogSource.field`.

#### Scenario: pnpm non-unique catalog token scoped to resolved block

- **WHEN** `catalogEdits` targets `{ name: "react", catalogSource.field: { kind: "named", name: "react17" } }` and the same `react:` token also appears under the top-level `catalog:` block
- **THEN** the `Edit` match includes surrounding context so only the `catalogs.react17.react` value is rewritten

### Requirement: Bun catalog edits

For each **bun** element of `catalogEdits` (`catalogSource.manager === "bun"`), the skill SHALL do this: in the root `package.json` identified by `catalogSource.sourceFile`, locate the catalog block from `catalogSource.field` — `{ kind: "default" }` → the `catalog` map; `{ kind: "named", name }` → `catalogs.<name>` — nested under `workspaces` when `underWorkspaces` is `true`. Replace the matched `"name": "<version>"` token with the exact target via a targeted `Edit`.

#### Scenario: Bun default catalog pinned in package.json

- **WHEN** `catalogEdits` includes `{ name: "eslint-plugin-storybook", targetVersion: "10.1.11", catalogSource: { sourceFile: "package.json", manager: "bun", field: { kind: "default" }, underWorkspaces: false } }`
- **THEN** the skill rewrites `package.json#catalog["eslint-plugin-storybook"]` to `10.1.11` in place, preserving formatting and key order
- **AND** does NOT invoke `npm-check-updates` for the catalog source

#### Scenario: Bun named catalog pinned

- **WHEN** `catalogEdits` includes `{ name: "jest", targetVersion: "30.0.1", catalogSource: { sourceFile: "package.json", manager: "bun", field: { kind: "named", name: "testing" }, underWorkspaces: true } }`
- **THEN** the skill rewrites `package.json#workspaces.catalogs.testing.jest` to `30.0.1` in place

#### Scenario: Bun file keeps its formatting

- **WHEN** a version token of a Bun catalog is replaced
- **THEN** the replacement is a targeted `Edit`, NOT a `JSON.parse`→`JSON.stringify`, which would reformat the file

### Requirement: Bun catalog edits with a repeated token

For Bun, if the version token is non-unique within the root `package.json`, the `Edit` match SHALL include enough surrounding context to scope it to the resolved block.

#### Scenario: Same dependency in two Bun catalogs

- **WHEN** `react` has the same version token in `catalog` and in `catalogs.legacy`
- **THEN** the `Edit` match includes enough context to change only the resolved block

### Requirement: Missing catalog key

If a catalog key (or its resolved block) is unexpectedly missing, the skill SHALL stop and return `{ step: "catalog", name, exitCode: null, appliedSoFar }`.

#### Scenario: Catalog key gone

- **WHEN** a `catalogEdits` element names a key that its catalog block does not hold
- **THEN** the skill stops and returns the failure with `step: "catalog"` and `exitCode: null`

---

### Requirement: Override command execution

After every generic manifest write and catalog edit for the project has succeeded, the skill SHALL execute each `overrideCommands` element's `command` exactly once, in declaration order, redirecting stdout/stderr to the run log (digest to the conversation; no verbatim streaming).

#### Scenario: Override output logged, not streamed

- **WHEN** an override command runs
- **THEN** its stdout/stderr goes to the on-disk log and the conversation receives a digest line

### Requirement: Override command failure

If any override exits non-zero, the skill SHALL stop, surface a bounded tail of the log (at most ~40 lines), and return `{ step: "override", entryId, exitCode, appliedSoFar }`. The skill SHALL NOT run `ncu --upgrade` as a fallback after an override fails, and SHALL NOT run the final install on this path.

#### Scenario: Second override fails

- **WHEN** the second of three override commands exits non-zero
- **THEN** the skill stops and returns the failure with `step: "override"`, without running the third, `ncu --upgrade` or the final install

---

### Requirement: Single install with skip rule

After all generic bumps, catalog edits, and override commands for the project land successfully, the skill SHALL run exactly one install command for the project's package manager (`pnpm install` / `npm install` / `yarn install` / `bun install` / `deno install`), unless `skipInstall` is `true`, redirecting its stdout/stderr to the run log and surfacing a one-line digest.

#### Scenario: Install output logged with digest

- **WHEN** the install runs
- **THEN** its full output is written to the on-disk log and the conversation receives a one-line digest
- **AND** a bounded tail (≤ ~40 lines) is surfaced only when the install fails

### Requirement: Skipped and failed installs

The skill SHALL skip the install when `skipInstall` is `true` (every accepted package was handled by an override that ran its own install). If the install exits non-zero, the skill SHALL surface a bounded tail of the log (at most ~40 lines) and return `{ step: "install", exitCode, appliedSoFar }`.

#### Scenario: Install skipped

- **WHEN** `skipInstall` is `true`
- **THEN** no install command runs

#### Scenario: Install fails

- **WHEN** the install exits non-zero
- **THEN** the skill surfaces a bounded tail of the log and returns the failure with `step: "install"`

---

### Requirement: Structured result and caller-owned messaging

On success the skill SHALL return a structured result `{ appliedGeneric: [{ name, location }], appliedOverrides: [{ id, command, matchedNames }], installRan: boolean, logPath: "<string>", failure: null }`. On failure the skill SHALL return the same shape with `failure` populated per the failing-step requirements above.

#### Scenario: Success returns a composable fragment

- **WHEN** the apply completes successfully
- **THEN** the result lists every generically-bumped package (with `location`), every override that ran (with command and matched names), `installRan`, and the `logPath` of the run log
- **AND** the skill prints no `## ...-<level> summary` heading of its own

### Requirement: Log on disk and no consumer copy

The skill SHALL write `ncu` / install / override stdout/stderr to the on-disk log referenced by `logPath` (observability moves to disk; verbatim streaming into the conversation SHALL NOT occur), and SHALL NOT print the consumer-facing summary block or the consumer-specific abort copy — the caller composes those so that single-project and cross-project consumers each preserve their own wording and exit semantics.

#### Scenario: Summary left to the caller

- **WHEN** the apply of a project ends
- **THEN** the skill returns `logPath` and its result, and prints neither a summary block nor abort copy

---

### Requirement: Override-resolution procedure (caller-invoked)

The skill SHALL document a reusable override-resolution procedure that callers invoke when they opt into overrides: load the override registry from the caller-supplied path (default `claude-plugins/experiments/skills/scan-npm-updates/data/pkg-upgrade-overrides.yaml`); match each candidate package against `overrides[].matches` with first-win glob semantics (`*` matches any run of characters within a name; no other metacharacters).

#### Scenario: First-win glob match

- **WHEN** a candidate set includes `@storybook/react` and the registry's first matching entry is `storybook` (patterns include `@storybook/*`)
- **THEN** the package binds to the `storybook` entry and to no later entry

### Requirement: Version resolution and partition of the override procedure

After matching, the override-resolution procedure SHALL resolve `{version}` via `target-of:<name>`, `max-target-of:<glob>`, or `latest`, falling back to `fallbackVersionSource` when the primary is unresolved; interpolate `{version}` into `command`; and partition candidates into `GENERIC` / `OVERRIDE_RUN` / `OVERRIDE_SKIP`.

#### Scenario: Version resolution with fallback

- **WHEN** an entry has `versionSource: target-of:storybook` and `fallbackVersionSource: max-target-of:@storybook/*`, and no `storybook` package is present but `@storybook/react` resolves to `8.1.2`
- **THEN** the procedure interpolates `8.1.2` into the command

### Requirement: Override procedure without a registry

If the registry is missing or unparseable, the override-resolution procedure SHALL degrade gracefully (treat as empty, emit a one-line warning) and SHALL NOT abort.

#### Scenario: Missing registry degrades gracefully

- **WHEN** the override registry file does not exist
- **THEN** the procedure treats the registry as empty, emits `Override registry unavailable: <reason>. Proceeding without overrides.`, and does NOT abort

### Requirement: Override prompt and scope are caller-owned

The interactive `run-override` / `skip-matched` / `force-generic` prompt and the *scope* of resolution (which packages, single-project vs. cross-project) SHALL remain caller-owned — the single-project commands and the orchestrator prompt with their own copy and scope. The override-resolution procedure is the matching/resolution algorithm only.

#### Scenario: Prompt and scope are not part of the procedure

- **WHEN** a caller uses the procedure
- **THEN** the procedure returns matches/partitions only and does NOT raise the override `AskUserQuestion` itself

---

### Requirement: Level-agnostic operation

The skill SHALL contain no level-specific branching logic; behavior is parameterized solely by `target`. The `target` input SHALL be mapped to an `ncuTarget` (`patch→patch`, `minor→minor`, `major→latest`) threaded through every `ncu --target` call, `--removeRange` is applied uniformly, and the same skill SHALL serve `patch`, `minor`, and `major` callers via that single mapping.

#### Scenario: Minor target threads through unchanged behaviorally

- **WHEN** the skill is invoked with `target: "minor"`
- **THEN** every `ncu` invocation uses `--target minor --removeRange` and no behavior differs from a `patch` invocation beyond the mapped target

#### Scenario: Major target resolves through the mapping

- **WHEN** the skill is invoked with `target: "major"`
- **THEN** every `ncu` invocation uses `--target latest --removeRange` with `--filter` always applied, and no other behavior differs from a `minor` invocation beyond the mapped target and forced filter

### Requirement: Valid values of the target input

The validation list for `target` SHALL be `patch|minor|major`. (`engines` is out of scope — `apply-engine-bumps` handles the toolchain bump with no `ncu`.)

#### Scenario: Engines as a target

- **WHEN** a caller passes `engines` as `target`
- **THEN** it is not in the validation list and the skill rejects it

### Requirement: Hard rules

The skill SHALL preserve the family hard rules:

- SHALL NOT create commits, push, or open pull requests autonomously; the skill stops for human-in-the-loop review before any such outward/VCS action (opt-in isolation branch/worktree creation via `update-isolation` is permitted).
- SHALL NOT mutate any consumer `package.json` entry that is a `catalog:` reference — only the catalog source file: `pnpm-workspace.yaml` for pnpm, the root `package.json` `catalog`/`catalogs.<name>` map for Bun.

#### Scenario: No autonomous commit/push/PR

- **WHEN** an apply completes
- **THEN** no `git commit`, `git push`, or pull-request-creation command has been invoked by the skill

#### Scenario: Catalog source edited, consumer reference preserved (both PMs)

- **WHEN** the skill applies a catalog bump for a pnpm or bun catalog
- **THEN** only the catalog source file is edited and every consumer `catalog:*` reference is left untouched

### Requirement: Override hard rules

The skill SHALL also preserve these family hard rules:

- SHALL NOT run `ncu --upgrade` as a fallback after an override command fails.
- SHALL NOT read or write the override registry data file except via the read-only resolution procedure.

#### Scenario: No ncu fallback after override failure

- **WHEN** an override command fails
- **THEN** the skill SHALL NOT invoke `ncu --upgrade` for the matched packages
