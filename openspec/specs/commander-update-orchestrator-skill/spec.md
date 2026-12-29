# commander-update-orchestrator-skill Specification

## Purpose

The `commander-update-orchestrator` skill drives multi-project npm dependency-update flows by coordinating `experiments:scan-npm-updates` across every project registered in the user-scoped Commander registry. It is invoked by sibling commands (`/experiments:commander-update-patch`, `-minor`, `-major`, `-engines`, and future deep variants) and produces a single cross-project plan, user confirmation gate, and sequential per-project apply step. The skill never mutates the registry and never commits/pushes/opens PRs autonomously (running read-only checks is permitted but never automatic).
## Requirements
### Requirement: Skill location and structure

The `experiments` plugin SHALL include a skill at `claude-plugins/experiments/skills/commander-update-orchestrator/SKILL.md` with YAML frontmatter declaring a non-empty `description` field. The skill SHALL be invocable by sibling commands (`/experiments:commander-update-patch`, `-minor`, `-major`, `-engines`, and the future deep variants) via the `Skill` tool.

#### Scenario: Skill file exists

- **WHEN** examining `claude-plugins/experiments/skills/`
- **THEN** the directory `commander-update-orchestrator/` SHALL exist
- **AND** SHALL contain a `SKILL.md` file with non-empty `description` frontmatter

#### Scenario: Skill is invocable

- **WHEN** a sibling command invokes the skill via the `Skill` tool
- **THEN** the skill begins its workflow with the inputs the command provided

### Requirement: Only built-in tools

The `commander-update-orchestrator` skill SHALL be implemented entirely with Claude Code built-in tools (`Read`, `Bash`, `AskUserQuestion`, `Agent`, `Skill`, `Edit`, `Write`). The skill SHALL NOT introduce a new runtime dependency, library, or sidecar package.

#### Scenario: No new dependency

- **WHEN** the skill is added or changed
- **THEN** it uses only Claude Code built-in tools and brings no new runtime dependency, library or sidecar package

---

### Requirement: Skill input contract

The skill SHALL accept exactly these inputs:

- `level` (required) — one of `patch`, `minor`, `major`, `engines`. Passed verbatim to `experiments:scan-npm-updates`.
- `target` (required) — one of `patch`, `minor`, `major`, `engines`. Passed verbatim to `ncu --target` (and matches `level` for the four shipped shallow commands and four future deep commands).
- `mode`, `overrideRegistryPath` and `projectsFilter` (optional) — as "Optional skill inputs" and "The `projectsFilter` input" say.

#### Scenario: Required inputs validated

- **WHEN** the caller invokes the skill with `level: "junk"`
- **THEN** the skill aborts with `Error: invalid level "junk". Expected patch|minor|major|engines.` and performs no scan or apply

### Requirement: Optional skill inputs

The optional inputs of the skill SHALL be, besides `projectsFilter`:

- `mode` (optional) — one of `shallow`, `deep`. Default `shallow`. Selects the deep-research path when `deep`. The shallow path is byte-equivalent across `mode: "shallow"` and an absent `mode` input.
- `overrideRegistryPath` (optional) — repo-relative path to a `pkg-upgrade-overrides.yaml` file. Defaults to `claude-plugins/experiments/skills/scan-npm-updates/data/pkg-upgrade-overrides.yaml`.

#### Scenario: Absent mode defaults to shallow

- **WHEN** the caller invokes the skill without a `mode` argument
- **THEN** the skill behaves identically to `mode: "shallow"` — no research step, no changeset gate round, three-option confirmation gate, single bumps-apply step per project

### Requirement: The `projectsFilter` input

The skill SHALL accept `projectsFilter` (optional) — array of project `name`s. When set, the skill SHALL operate only on registry records whose `name` is in the array. When unset, the skill SHALL prompt the user via `AskUserQuestion` (multi-select) to pick a subset of registered projects.

#### Scenario: Filter narrows project set

- **WHEN** the caller invokes the skill with `projectsFilter: ["investlab", "qup"]` against a registry containing five projects
- **THEN** the skill operates on exactly those two records and ignores the other three

### Requirement: Unknown input values rejected

The skill SHALL reject invocations with an unknown `level`, `target`, or `mode` value before performing any side effect.

#### Scenario: Unknown mode value aborts before side effects

- **WHEN** the caller invokes the skill with `mode: "deep-research"` (not in the allowed set)
- **THEN** the skill aborts with `Error: invalid mode "deep-research". Expected shallow|deep.` and performs no scan, no research, no apply

---

### Requirement: Project resolution from registry

The skill SHALL read the user-scoped Commander registry via the `commander-registry` reader contract documented in `claude-plugins/commander/commands/add.md` (path `<HOME>/.claude/commander/projects.json`, lazy-create-aware, version-gate on `version > 2`). The skill SHALL NOT mutate `projects.json` or its temp sibling.

#### Scenario: Registry read only

- **WHEN** the skill resolves the projects of a run
- **THEN** it reads `projects.json` and changes neither it nor its temp sibling

### Requirement: Empty registry ends the run

If the registry is missing or `projects` is empty, the skill SHALL print `No projects registered. Use /commander:add to register one.` and exit zero without performing scan or apply.

#### Scenario: Empty registry exits cleanly

- **WHEN** the registry file is missing
- **THEN** the skill prints `No projects registered. Use /commander:add to register one.` and exits zero with no scan, no apply, and no summary block

### Requirement: Filter names that match no record

If the registry is present but every record after applying `projectsFilter` is filtered out (e.g. a name in the filter that does not match any record), the skill SHALL print a one-line warning identifying the unmatched names and proceed with the remaining matched records (if any). If no record matches, the skill SHALL exit zero with a clear "no projects matched the filter" message.

#### Scenario: Filter unmatched name surfaces warning

- **WHEN** `projectsFilter: ["investlab", "ghost"]` is passed but no registered project has `name == "ghost"`
- **THEN** the skill prints a one-line warning `Filter name not found: ghost` and proceeds with the matched records (here `investlab`)

### Requirement: Drift of the retained records

For each record retained after filtering, the skill SHALL classify drift:

- **Missing path drift** — `Bash test -d "<record.path>"` exits non-zero. The skill SHALL skip the record, emit a `Skipped (path missing): <name> — <path>` warning to be included in the final summary, and continue with the remaining records.
- **Legacy v1 drift** — `record.repoType` is absent. The skill SHALL accept the record as-is (no action), since `repoType` is not consumed by scan or apply.

#### Scenario: Missing path skipped with warning

- **WHEN** a registered project's `path` does not exist on disk
- **THEN** the skill skips that project for both scan and apply, records `Skipped (path missing): <name> — <path>` in the summary, and continues with remaining projects

---

### Requirement: Project subset selection via AskUserQuestion

When `projectsFilter` is unset and the registry has at least one project (after path-drift filtering), the skill SHALL present project selection as multi-select. The interface depends on the selectable-project count `N`, because `AskUserQuestion` caps a question at 4 options:

- **`N ≤ 3`** — a single `AskUserQuestion` call, multi-select, one option per project (label `<name> — <path>`) plus a final `"all"` option labeled `All registered projects (<N>)`.

#### Scenario: Multi-select with subset

- **WHEN** the registry has three projects and the user picks two
- **THEN** the skill operates on exactly those two records for the rest of the run

### Requirement: Free-form project selection from 4 projects on

In the project selection, when the selectable-project count is **`N ≥ 4`** (the project options plus `all` no longer fit the 4-option cap), the skill SHALL fall back to a free-form selection message (no `AskUserQuestion`): print the selectable projects as a numbered `<name> — <path>` list and ask for a comma-separated list of names (or `all`). Unknown names re-prompt with the valid list; an empty response cancels.

#### Scenario: Picker overflow falls back to free-form selection

- **WHEN** the registry resolves 4 or more selectable projects
- **THEN** the skill presents the free-form numbered-list selection instead of a single `AskUserQuestion`
- **AND** never issues an `AskUserQuestion` whose option count exceeds the tool's 4-option cap

### Requirement: Selecting all projects or none

In both project selection interfaces, it SHALL hold that selecting `all` is equivalent to selecting every individual project; selecting zero projects aborts with `No projects selected. Cancelled.` and exits zero with no side effects.

#### Scenario: All option shortcut

- **WHEN** the user selects the `all` option
- **THEN** the skill operates on every selectable project as if each had been picked individually

#### Scenario: Empty selection aborts

- **WHEN** the user submits the multi-select prompt without selecting any project
- **THEN** the skill prints `No projects selected. Cancelled.` and exits zero with no scan or apply

### Requirement: When the project selection prompt is not raised

The skill SHALL NOT raise the project selection prompt when `projectsFilter` is provided, and SHALL NOT attempt a single `AskUserQuestion` whose option count exceeds the tool cap (the call fails with invalid parameters, observed in dry-run 2026-07-12 with 4 registered projects).

#### Scenario: Filter provided

- **WHEN** the skill is invoked with `projectsFilter`
- **THEN** it raises no project selection prompt

---

### Requirement: Parallel scan dispatch

For the resolved project set, the skill SHALL invoke `experiments:scan-npm-updates` once per project, dispatched in parallel via the `Agent` tool with one tool-use per project in a single message.

The skill SHALL collect each agent's response, parse it as a `ScanResult`, and tag each result with the originating project's `name` and `path`. Results SHALL be combined into a `ScanResultByProject = { [projectName]: ScanResult }` map.

#### Scenario: Parallel dispatch in one message

- **WHEN** three projects are resolved
- **THEN** the skill sends a single message containing exactly three `Agent` tool-use calls in parallel (not sequential)

### Requirement: Settings of a scan agent

Each `Agent` call of the scan dispatch SHALL:

- Use `subagent_type: "general-purpose"`.
- Run with the agent's working directory set to `<record.path>`.
- Receive the `level` input and instructions to invoke the skill and return the `ScanResult` JSON verbatim, with no additional prose.

#### Scenario: Per-agent CWD

- **WHEN** dispatching the scan for project `qup` whose `path` is `/Users/x/qup`
- **THEN** the agent runs with its working directory at `/Users/x/qup` so `scan-npm-updates` detects the local package manager

### Requirement: Scan agents inherit the session model

Each `Agent` call of the scan dispatch SHALL inherit the session model (the skill SHALL NOT force a latency-optimized tier: the agent executes the full `scan-npm-updates` skill, not a JSON echo — a weaker tier returned a fabricated empty `ScanResult` in dry-run 2026-07-12, silently dropping every update for a project).

#### Scenario: No weaker tier for the scan

- **WHEN** the skill dispatches a scan agent
- **THEN** the agent runs with the session model, and no latency-optimized tier is forced

### Requirement: Empty-scan cross-check (dependency levels only)

For `level ∈ {patch, minor, major}`, when an agent returns a `ScanResult` with zero `updates`, the skill SHALL cross-check with one direct read-only `ncu` invocation (`--jsonUpgraded`, no `--upgrade`, no file writes) in that project before accepting the empty result. An empty result confirmed by the cross-check is accepted normally. At `level=engines` this cross-check does not apply (the scan is `detect-toolchain-surfaces`, not ncu-based).

#### Scenario: Empty scan confirmed

- **WHEN** a scan returns zero `updates` at `level=patch` and the direct `ncu` invocation finds none either
- **THEN** the empty result is accepted normally

### Requirement: Empty-scan cross-check mismatch

On a mismatch of the empty-scan cross-check the skill SHALL re-dispatch that project's scan agent once; if the re-dispatch still mismatches, mark the project `scan-failed` with reason `scan disagreed with ncu cross-check`.

#### Scenario: Falsely-empty scan caught by the cross-check

- **WHEN** a project's scan agent returns zero updates but the direct read-only `ncu` cross-check reports available updates
- **THEN** the skill re-dispatches that project's scan once instead of silently accepting the empty result

### Requirement: Failed scan agent

If an agent fails to return parseable JSON or aborts with a `scan-npm-updates` precondition error, the skill SHALL mark that project as `scan-failed`, surface the error in the summary block, and exclude the project from aggregation and apply. The skill SHALL continue processing other projects' results normally.

#### Scenario: Scan failure contained per project

- **WHEN** project `proj-A` returns parseable JSON, `proj-B` returns invalid JSON, and `proj-C` aborts with a precondition error
- **THEN** the skill aggregates only `proj-A`, marks `proj-B` and `proj-C` as `scan-failed` in the summary, and proceeds to apply for `proj-A`

---

### Requirement: Cross-project aggregation and deduplication

The skill SHALL aggregate `ScanResultByProject` into a `CrossProjectPlan` with the following shape:

```ts
interface CrossProjectPlan {
  packages: Array<{
    name: string;
    occurrences: Array<{
      projectName: string;
      currentVersion: string;
      targetVersion: string;
      location: string;
      sourceFile: string;
      skippedByReleaseAge?: boolean;
    }>;
    proposedTarget: string; // result of version-alignment policy (see next requirement)
    conflict: boolean; // true when proposedTarget cannot be applied to every occurrence's range
  }>;
  warnings: string[]; // collected from per-project ScanResult.warnings, prefixed with `<projectName>: `
  scanFailed: string[]; // project names where scan failed
  pathMissing: Array<{ name: string; path: string }>; // projects skipped during resolution
}
```

The aggregation step SHALL:

1. Group every update across every project by package `name` (case-sensitive npm name).
2. Preserve insertion order: packages SHALL appear in the order of first occurrence across the iteration of projects (insertion order from `commander-list`).
3. Concatenate `warnings` from each project's `ScanResult` with the project name prefix.

#### Scenario: Same package across projects merged

- **WHEN** `proj-A` and `proj-B` both have an update for `lodash`
- **THEN** the aggregated plan contains one `packages` entry for `lodash` with two `occurrences` (one per project)

#### Scenario: Per-project warnings prefixed

- **WHEN** `proj-A`'s scan produces `warnings: ["ncu failed on package.json"]`
- **THEN** the aggregated plan's `warnings` array contains `proj-A: ncu failed on package.json`

---

### Requirement: Version alignment policy

For each aggregated package, the skill SHALL compute `proposedTarget` as the **maximum semver** across all `occurrences[].targetVersion` (with leading `^`/`~`/`=` prefixes stripped before comparison; the prefix of the highest occurrence is preserved on output).

#### Scenario: All projects accept the max

- **WHEN** `lodash` is updated in `proj-A` (current `^4.17.20` → target `4.17.22`) and `proj-B` (current `^4.17.21` → target `4.17.22`), and both ranges admit `4.17.22`
- **THEN** `proposedTarget` is `^4.17.22`, `conflict` is `false`, and no policy prompt is raised for this package

### Requirement: Version conflict flag

The skill SHALL flag an aggregated package with `conflict: true` when at least one occurrence's declared range (`currentVersion` interpreted as a range) does NOT include the chosen `proposedTarget`. Range admission is determined by standard semver `satisfies(proposedTarget, currentVersion)` semantics.

#### Scenario: Range that does not include the target

- **WHEN** one occurrence's declared range does not include the chosen `proposedTarget`
- **THEN** the package is flagged with `conflict: true`

### Requirement: Version conflict prompt

If any package has `conflict: true`, the skill SHALL prompt the user via `AskUserQuestion` exactly once (regardless of how many packages conflict) with the options `use-max-where-possible`, `per-project` and `skip-package`.

The chosen policy SHALL apply to every conflicting package in the run; the skill SHALL NOT prompt per-package.

#### Scenario: Range mismatch raises one prompt

- **WHEN** `lodash` has `proj-A` (current `^4.17.20`, target `4.17.22`) and `proj-B` (current `~4.17.21`, target `4.17.21`), and `proj-B`'s range does not admit `4.17.22`
- **THEN** `conflict` is `true`, and exactly one `AskUserQuestion` prompt is raised covering all conflicting packages in the run with the three options listed above

### Requirement: Version conflict policies

The version conflict policies SHALL be:

- `use-max-where-possible` — apply `proposedTarget` only to occurrences whose range admits it; leave non-admitting occurrences at their per-project `targetVersion`.
- `per-project` — every occurrence retains its per-project `targetVersion`; no max-alignment is applied to the conflicting packages.
- `skip-package` — exclude every conflicting package from the run (their occurrences are removed from the plan); non-conflicting packages proceed normally.

#### Scenario: per-project policy disables alignment

- **WHEN** the user selects `per-project` and three packages conflict
- **THEN** every occurrence of those three packages keeps its per-project `targetVersion`; non-conflicting packages still align to their (uncontested) max

#### Scenario: skip-package removes conflicts entirely

- **WHEN** the user selects `skip-package` and two packages conflict
- **THEN** every occurrence of those two packages is removed from the plan and excluded from the apply phase; the summary lists them under `Skipped by conflict policy`

### Requirement: Version conflict resolutions in the summary

The summary section SHALL list, per conflicting package, the chosen resolution (max-applied projects, per-project-applied projects, skipped projects).

#### Scenario: Resolution listed

- **WHEN** the run had a conflicting package and the user chose a policy
- **THEN** the summary lists that package with the resolution chosen and the projects it applied to

---

### Requirement: Cross-project plan rendering

After aggregation and conflict resolution, the skill SHALL render a single markdown table to the user:

```
| package | proposed target | projects | locations |
| ------- | --------------- | -------- | --------- |
| lodash  | ^4.17.22        | proj-A, proj-B | root, workspace:@scope/foo |
| ...     | ...             | ...      | ...       |
```

- Sort rows alphabetically by `name` (stable).
- `projects` SHALL list the project names where the package will be updated under the chosen policy (deduplicated, comma-separated).
- `locations` SHALL list the unique `location` values across those projects (comma-separated, no per-project duplication).

#### Scenario: Empty plan exits early

- **WHEN** every project either has zero updates, scan-failed, or path-missing — i.e. the aggregated plan has no apply-able packages
- **THEN** the skill prints any warnings and the literal line `No <level> updates available across selected projects.` and exits zero with no apply

#### Scenario: Standard render

- **WHEN** the plan contains three packages across two projects with no warnings
- **THEN** the table is rendered with the three packages alphabetically, no warnings heading, and no skipped headings

### Requirement: Warnings and skipped projects after the plan table

After the plan table, the skill SHALL:

- Append a `Warnings:` heading with each warning as a bullet, when warnings are non-empty.
- Append a `Skipped (scan-failed):` and `Skipped (path missing):` heading, when respectively non-empty, listing project names.

#### Scenario: Skipped project listed

- **WHEN** the scan of one project failed
- **THEN** a `Skipped (scan-failed):` heading after the table lists its name

---

### Requirement: Override-registry consultation

Before apply, the skill SHALL load the override registry indicated by `overrideRegistryPath` (default `claude-plugins/experiments/skills/scan-npm-updates/data/pkg-upgrade-overrides.yaml`) and resolve matches using the `npm-update-apply` override-resolution procedure (first-win glob matching over package names plus `{version}` resolution via `target-of:<name>` / `max-target-of:<glob>` / `latest` with `fallbackVersionSource`).

#### Scenario: Matching algorithm sourced from the shared procedure

- **WHEN** the skill resolves overrides
- **THEN** it uses the `npm-update-apply` override-resolution procedure for first-win matching and `{version}` resolution (not an inline copy of the algorithm)
- **AND** still raises its own cross-project `run-override` / `skip-matched` / `force-generic` prompt once per matched entry

### Requirement: One override prompt per matched entry

Override prompts SHALL be raised exactly once per matched entry across the entire run. When an entry's matches span multiple projects, the chosen action (`run-override`, `skip-matched`, `force-generic`) SHALL apply to every project the matches touch. The skill SHALL NOT raise an override prompt per project.

The `npm-update-apply` procedure supplies the matching and version-resolution algorithm only; the prompt and its cross-project scope are owned by this skill.

#### Scenario: Single override prompt across projects

- **WHEN** `@storybook/*` matches updates in three projects
- **THEN** the user is prompted exactly once with the override question; the chosen action applies to all three projects

### Requirement: Override versions resolve against the cross-project targets

`{version}` resolution SHALL run against the cross-project aggregated `proposedTarget` set, not per-project sets.

#### Scenario: `target-of` across projects

- **WHEN** an entry uses `target-of:<name>` and `<name>` has occurrences in two projects
- **THEN** `{version}` resolves to its aggregated `proposedTarget`, not to a per-project target

### Requirement: Override registry unavailable

If the override registry is missing or unparseable, the procedure SHALL degrade gracefully and the skill SHALL print a single warning (`Override registry unavailable: <reason>. Proceeding without overrides.`) and continue with no overrides applied.

#### Scenario: Missing registry degrades gracefully

- **WHEN** the override registry file does not exist
- **THEN** the skill prints `Override registry unavailable: ENOENT. Proceeding without overrides.` and continues with the generic flow only

---

### Requirement: User confirmation gate

After plan rendering and override resolution, the skill SHALL prompt the user via a single `AskUserQuestion` call with these options:

- `apply-all` — proceed with the entire (possibly conflict-filtered) plan.
- `pick-subset` — accept a free-form package-name list to exclude before apply.
- `cancel` — exit without modifying any file.

The skill SHALL NOT auto-apply without an explicit option selection.

#### Scenario: Cancel touches no files

- **WHEN** the user selects `cancel` at the confirmation gate
- **THEN** no manifest, no install, and no override command is run; the skill exits with `Cancelled. No files modified.`

### Requirement: Shallow `pick-subset`

In the shallow confirmation gate, `pick-subset` accepts a free-form package-name list to exclude before apply. The skill SHALL parse the user's response by splitting on commas and newlines, validate every name is in the plan's `packages[].name` set, and reject invalid names with a re-prompt that lists the valid set. If the resulting set is empty after exclusion, the skill SHALL exit with `All updates excluded; nothing to apply.` and perform no apply.

#### Scenario: pick-subset narrows the plan

- **WHEN** the plan has 8 packages and the user excludes `lodash`
- **THEN** the skill applies the remaining 7 packages and lists `lodash` in the summary under "Skipped by user"

---

### Requirement: Sequential apply per project with stop-on-fail

After the confirmation gate, the skill SHALL apply updates **sequentially, one project at a time**, in the registry's insertion order (filtered to the resolved project set).

The user is responsible for reviewing partial state and re-running the command.

#### Scenario: Sequential order matches registry insertion order

- **WHEN** the resolved set is `[proj-B, proj-A]` (in the registry's insertion order, after filtering)
- **THEN** apply runs `proj-B` to completion first, then `proj-A`; never in parallel and never reordered

### Requirement: Working directory and subset of each project

For each project of the sequential apply, the skill SHALL:

1. Resolve the project's working directory `<record.path>` (passed to `npm-update-apply` as `cwd`).
2. Compute the per-project subset of accepted updates (the package occurrences for that project under the chosen conflict policy and override actions), including each occurrence's `effectiveTarget`.

#### Scenario: Subset of one project

- **WHEN** the chosen conflict policy leaves two of three packages for a project
- **THEN** its subset holds the occurrences of those two, each with its `effectiveTarget`

### Requirement: Empty per-project subset

If the per-project subset is empty (every package skipped/overridden out for this project), the skill SHALL skip apply and install for this project and continue to the next.

#### Scenario: Empty per-project subset skips that project

- **WHEN** every accepted package is bound to a `skip-matched` override for `proj-C`
- **THEN** apply for `proj-C` is skipped (no `npm-update-apply` invocation) and the skill proceeds to the next project

### Requirement: Apply spec of each project

For each project whose subset is not empty, the skill SHALL build the resolved single-project apply spec — generic `package.json` occurrences as `manifestBumps`, `pnpm-workspace.yaml` occurrences as `catalogEdits` (using `effectiveTarget`), interpolated `run-override` commands touching this project as `overrideCommands` (declaration order), and `skipInstall` per the install-skip rule — and invoke the `npm-update-apply` skill **once** with `target: <target>` and `cwd: <record.path>`.

#### Scenario: Bumps and catalog edits in one spec

- **WHEN** a project has generic `package.json` occurrences and `pnpm-workspace.yaml` occurrences
- **THEN** `npm-update-apply` is invoked once, with the former as `manifestBumps` and the latter as `catalogEdits`

### Requirement: `includeFilter` of the manifest bumps

For each `manifestBumps` element, `includeFilter` SHALL be set to `true` whenever the per-project generic subset is a strict subset of the file's ncu candidate set; additionally, when `target` is `major` (it maps to `ncu --target latest`), `includeFilter` SHALL ALWAYS be `true` for every element (the per-project `names` list is authoritative, preventing over-bumping dependencies that `scan-npm-updates` excluded).

#### Scenario: Major forces per-project filter

- **WHEN** the run is at `target: "major"` and a project's per-project generic subset for a `package.json` would otherwise qualify for `includeFilter: false`
- **THEN** the orchestrator builds that `manifestBumps` element with `includeFilter: true`
- **AND** `npm-update-apply` runs `ncu --target latest --filter "<names>"` for that file, bumping only the accepted major packages

### Requirement: The apply recipe stays in `npm-update-apply`

The target→ncu mapping (`major→latest`) and the exact-pin write (`--removeRange`) are owned by `npm-update-apply`; the orchestrator passes `target` unchanged. The `npm-update-apply` skill performs the `ncu` bumps, catalog edits, override commands, and the single install for each project; the orchestrator SHALL NOT restate that recipe inline.

#### Scenario: One install per project

- **WHEN** apply succeeds for two projects with different package managers
- **THEN** each project's `npm-update-apply` invocation runs that project's install command exactly once (via the skill)

### Requirement: A failed project stops the run

If `npm-update-apply` returns a structured failure for a project (any of `ncu`, `catalog`, `override`, `install`), the skill SHALL **stop the entire run** at that point, format the cross-project abort message (`Stopping the run. Subsequent projects not attempted.`) from the returned `step` and `exitCode`, and SHALL NOT attempt apply on subsequent projects.

#### Scenario: Failure halts subsequent projects

- **WHEN** apply succeeds for `proj-A` and `proj-B`, then `npm-update-apply` returns an `ncu` failure for `proj-C`
- **THEN** the skill stops; `proj-D` is not attempted; the summary lists `proj-A`/`proj-B` as applied, `proj-C` as failed (with the failing step), and `proj-D` as pending

### Requirement: Apply results in the cross-project summary

The skill SHALL fold each project's returned result fragment into the cross-project summary, which SHALL list:

- Projects fully applied (with per-project bumps and overrides).
- The project where the failure occurred (with the failing step and exit code).
- Projects pending (not yet attempted).

#### Scenario: Results after a failure

- **WHEN** the second of three projects fails
- **THEN** the summary lists the first as fully applied, the second with its failing step and exit code, and the third as pending

### Requirement: Cross-project summary

After the run completes (success, partial, or cancellation), the skill SHALL print a markdown summary with sections rendered conditionally:

- **`Applied projects (<N>):`** — one line per project listing applied bumps (`name <from> → <to>`) and override entries with their interpolated commands.
- **`Failed project:`** — when a project's apply failed: project name, failing step, exit code, and a one-line guidance to re-run.

#### Scenario: Full success summary

- **WHEN** apply succeeded for two projects with three bumps total and no skips
- **THEN** the summary contains `Applied projects (2):`, `Suggested next steps:`, and no other sections

### Requirement: Pending and skipped projects in the summary

The cross-project summary SHALL also have these sections, rendered conditionally:

- **`Pending projects (<N>):`** — projects in the resolved set that were not attempted because of a prior failure.
- **`Skipped (path missing) (<N>):`** — projects skipped during resolution.
- **`Skipped (scan-failed) (<N>):`** — projects whose scan failed; never attempted for apply.

#### Scenario: Partial failure summary

- **WHEN** apply succeeded for one project, failed on the second, and a third was pending
- **THEN** the summary contains `Applied projects (1):`, `Failed project:`, `Pending projects (1):`, and `Suggested next steps:`

### Requirement: Skipped packages and warnings in the summary

The cross-project summary SHALL also have these sections, rendered conditionally:

- **`Skipped by user (<N>):`** — packages excluded under `pick-subset`.
- **`Skipped by conflict policy (<N>):`** — packages dropped under `skip-package` policy.
- **`Skipped by override (<N>):`** — packages bound to a `skip-matched` override entry.
- **`Warnings (<N>):`** — every collected warning bullet.

#### Scenario: Packages excluded by the user

- **WHEN** the user excluded two packages under `pick-subset`
- **THEN** the summary lists them under `Skipped by user (2):`

### Requirement: Next steps and empty sections in the summary

The cross-project summary SHALL also have this section:

- **`Suggested next steps (not executed):`** — bullets reading `Run your test suite in each modified project.`, `Run lint / typecheck in each modified project.`, `Review changes (\`git diff\`) and commit per project.`. Always present.

Sections with count zero SHALL be omitted, except `Suggested next steps`, which SHALL always appear.

#### Scenario: Nothing skipped

- **WHEN** no project and no package was skipped
- **THEN** the `Skipped` sections are omitted and `Suggested next steps` appears

---

### Requirement: Hard rules

The skill SHALL preserve every hard rule of `/experiments:npm-update-patch`:

- The skill SHALL NOT create commits, push, or open pull requests autonomously in any project; it stops for human-in-the-loop review before any such outward/VCS action (opt-in isolation branch/worktree creation via `update-isolation` is permitted).
- The skill SHALL NOT mutate any consumer `package.json` entry that is a `catalog:` reference — only `pnpm-workspace.yaml` for those.

#### Scenario: No autonomous commit/push/PR

- **WHEN** the skill completes apply across multiple projects
- **THEN** no `git commit`, `git push`, or pull-request-creation command has been invoked by the skill in any project

### Requirement: Files the skill may modify

The skill SHALL NOT modify any file outside the per-project manifests it bumps, the deep-mode run directory under `~/.claude/experiments/plans/`, and the knowledge root written at Step 10b.5; in particular, the user-scoped registry `<HOME>/.claude/commander/projects.json` SHALL remain byte-identical before and after the run.

#### Scenario: Registry unchanged

- **WHEN** the skill completes any run (success, partial, cancel)
- **THEN** `<HOME>/.claude/commander/projects.json` SHALL be byte-identical before and after the run (verifiable by `shasum`)

### Requirement: Override hard rules

The skill SHALL preserve these hard rules about overrides:

- The skill SHALL NOT auto-execute an override command without the user selecting `run-override` for that entry.
- The skill SHALL NOT run `ncu --upgrade` as a fallback after an override command fails (mirrors `npm-update-patch`).

#### Scenario: Override command fails

- **WHEN** an override command the user selected with `run-override` fails
- **THEN** `ncu --upgrade` is not run as a fallback

### Requirement: Knowledge root written only on the `apply-*` paths

The skill SHALL write to the knowledge root only on the `apply-*` paths — `apply-all`, `apply-bumps-only`, and `pick-subset`, that is every confirmation-gate option other than `cancel` — and only through the `persist-run-knowledge` skill invoked at Step 10b.5. On `cancel` and on every `abort` the skill SHALL NOT invoke `persist-run-knowledge`, SHALL NOT create the knowledge root, and SHALL NOT write any file under it.

#### Scenario: Cancel leaves the knowledge root untouched

- **WHEN** the user selects `cancel` at the confirmation gate
- **THEN** `persist-run-knowledge` is NOT invoked
- **AND** no file under the resolved knowledge root is created or modified, and a previously absent knowledge root SHALL still be absent
- **AND** `<HOME>/.claude/commander/projects.json` remains byte-identical

---

### Requirement: Deep-mode research insertion (Step 6.5) between version alignment and override consultation

When `mode === "deep"`, the skill SHALL insert a research step between Step 6 (version alignment) and Step 7 (dossier gate rendering).

The research workflow's phase 0 (stale-cleanup), phase 1 (changelogs), phase 2 (research), phase 3 (integrity), phase 4 (dossier synthesis) all run within the single invocation of step 6.5.4. The skill SHALL NOT advance the workflow's phases on its behalf.

#### Scenario: Dossier synthesis runs inside the single workflow invocation

- **WHEN** the skill runs in deep mode
- **THEN** phases 0 through 4 — including dossier synthesis — run within the single `parallel-research-workflow` invocation
- **AND** the orchestrator does not advance the workflow's phases on its behalf

### Requirement: Step 6.5.1 — Deduplicated package set

In step 6.5.1 of deep mode, the skill SHALL build a deduplicated package set from the post-policy `CrossProjectPlan.packages` — one `updates[]` record per unique package, carrying its `name`, the chosen `effectiveTarget` as `targetVersion`, the most-common `currentVersion` across occurrences as `currentVersion`, a synthetic `location: "cross-project"`, and a synthetic `sourceFile: "cross-project"`. The deduplication SHALL preserve the package set sort order (alphabetical by name) from Step 7.

#### Scenario: Package in two projects

- **WHEN** the plan holds the same package for two projects
- **THEN** the package set holds one record for it, with the chosen `effectiveTarget` as `targetVersion` and `location: "cross-project"`

### Requirement: Steps 6.5.2 and 6.5.3 — Research groups and scan input

In step 6.5.2 of deep mode, the skill SHALL invoke `experiments:group-packages-for-research` with the deduplicated package set. Capture the `groups[]` and `warnings[]` outputs. Append the warnings to the orchestrator's running list for the summary. In step 6.5.3, the skill SHALL build a synthetic `ScanResult` value for the workflow input (`packageManager` union or `"mixed"`, `repoType: "workspace"`, the deduplicated `updates`, the running `warnings`) — unchanged.

#### Scenario: Grouping warnings kept

- **WHEN** `group-packages-for-research` returns `warnings[]`
- **THEN** they are appended to the orchestrator's running list and reach the summary

### Requirement: Step 6.5.3b — Recall prior run knowledge

In deep mode, between 6.5.3 and 6.5.4 the skill SHALL invoke `recall-run-knowledge` with the `groups[]` emitted by 6.5.2, the `level`, and `mode: cross-project`, and SHALL pass its result unchanged into 6.5.4 as the workflow's optional `priorKnowledge` input only when `baseAbsent` is false, `error` is absent, and a hit or related entry exists.

#### Scenario: Usable hit passed on

- **WHEN** the recall result has a hit, `baseAbsent` false and no `error`
- **THEN** 6.5.4 receives it unchanged as `priorKnowledge`

### Requirement: Recall sits between grouping and the workflow

The recall step SHALL sit after grouping — it consumes the emitted groups' `bucketKey` — and before the workflow invocation, because `priorKnowledge` reaches the research subagents through the workflow and not around it. A hit SHALL NOT remove a package from its group; the package still fetches its changelog and still appears in the cross-project bump set.

#### Scenario: Recall precedes the workflow invocation

- **WHEN** 6.5.2 emits the groups for the deduplicated cross-project package set
- **THEN** the skill invokes `recall-run-knowledge` with those groups, the `level`, and `mode: cross-project` BEFORE invoking `experiments:parallel-research-workflow`
- **AND** the recall output is passed to the workflow as its `priorKnowledge` input
- **AND** no package is removed from its group because of a hit

### Requirement: One recall digest

In step 6.5.3b of deep mode, the skill SHALL NOT open a run note or a package hub: it SHALL surface exactly one recall digest — the count line on success, `Knowledge: no base at <root>` when `baseAbsent` is true, or `Knowledge: recall failed (<reason>)` when `error` is present or no usable matcher result exists.

#### Scenario: Recall failed

- **WHEN** the recall result carries an `error`
- **THEN** the skill surfaces `Knowledge: recall failed (<reason>)` and opens no run note and no package hub

### Requirement: Recall without a knowledge base

When the knowledge base is absent, recall SHALL preserve the complete `{ root, baseAbsent: true, hits: [], related: [], summary }` result and 6.5.4 SHALL be invoked with no `priorKnowledge` input, leaving the rest of the deep run byte-for-byte as it was before the recall step existed. A failure result remains complete at the caller and is also omitted from `priorKnowledge`.

#### Scenario: Absent knowledge base leaves the deep run unchanged

- **WHEN** the resolved knowledge root does not exist
- **THEN** the skill emits `Knowledge: no base at <root>` and invokes the workflow with no `priorKnowledge` input
- **AND** every group is dispatched for fresh research exactly as it would be with Step 6.5.3b absent

### Requirement: Step 6.5.4 — Research workflow invocation

In step 6.5.4 of deep mode, the skill SHALL invoke `experiments:parallel-research-workflow` with `{ groups, level, scanResult, priorKnowledge, mode: "cross-project", slugOverride: "commander-deep-<level>" }`, omitting `priorKnowledge` when the knowledge base is absent. Capture the absolute plan-dir path emitted by the workflow.

#### Scenario: Workflow inputs

- **WHEN** the knowledge base is absent
- **THEN** the workflow is invoked with `mode: "cross-project"` and without `priorKnowledge`, and its absolute plan-dir path is captured

---

### Requirement: Deep-mode dossier gate rendering

When `mode === "deep"` and the workflow has successfully produced `dossier.md`, the skill's Step 7 SHALL:

1. Reference `<plan-dir>/dossier.md` by absolute path (so the user can open it).
2. Surface a bounded digest of the dossier — the `Cross-project bump set` table, the improvement/workaround bullet titles with their `affects projects:` tags, the `## Skipped or unavailable` entries, and section presence counts.
3. Append the orchestrator-owned sections after the digest.

#### Scenario: Dossier referenced by path with a bounded digest

- **WHEN** Step 7 fires in deep mode
- **THEN** the rendered output names the absolute `dossier.md` path and shows the bump-set table plus bullet titles
- **AND** does NOT reproduce the `## Changelogs` bodies or full research content in the conversation

### Requirement: The dossier digest carries no full content

In the deep-mode dossier gate, the digest SHALL NOT include the `## Changelogs` bodies or any full research content; the main conversation SHALL NOT ingest the full dossier (per the experiments-plugin "Main-window context diet" requirement).

#### Scenario: Digest without bodies

- **WHEN** the digest of a dossier is surfaced
- **THEN** it holds no `## Changelogs` body and no full research content, and the main conversation has not ingested the full dossier

### Requirement: Orchestrator-owned sections after the digest

When `mode === "deep"`, the skill's Step 7 SHALL append the orchestrator-owned sections in this order after the digest:

- `**Warnings:**` heading with each warning as a `-` bullet, when the orchestrator's `warnings[]` is non-empty.
- `**Skipped (scan-failed) (<N>):**` heading with `<name>: <error>` bullets, when `scanFailed[]` is non-empty.
- `**Skipped (path missing) (<N>):**` heading with `<name> — <path>` bullets, when `pathMissing[]` is non-empty.

#### Scenario: Deep-mode digest combines workflow output with orchestrator drift sections

- **WHEN** Step 7 fires in deep mode with one path-missing record and one scan-failed record
- **THEN** the digest is followed by `**Skipped (scan-failed) (1):**` and `**Skipped (path missing) (1):**` with their respective bullets

### Requirement: Dossier with nothing to apply

If the dossier reports zero bumps AND zero improvements AND zero workarounds, the skill SHALL print `No <level> updates available across selected projects.` and exit zero, preserving the plan-dir on disk (the workflow's end-of-flow cleanup runs separately).

#### Scenario: Empty-dossier early exit in deep mode

- **WHEN** the workflow's `dossier.md` reports zero bumps AND zero improvements AND zero workarounds
- **THEN** the skill prints `No <level> updates available across selected projects.` and exits zero
- **AND** the plan-dir is preserved on disk

---

### Requirement: Deep-mode confirmation gate offers `apply-bumps-only`

When `mode === "deep"`, the skill's confirmation gate (Step 9) SHALL raise an `AskUserQuestion` with **four** options instead of three:

- **Question copy**: `Apply <level> updates across <N> project(s)?`
- `multiSelect: false`
- **Options** (in this exact order): `apply-all`, `apply-bumps-only`, `pick-subset`, `cancel`

Shallow mode (`mode === "shallow"` or absent) preserves its three-option gate (`apply-all` / `pick-subset` / `cancel`) unchanged.

#### Scenario: Shallow gate unchanged

- **WHEN** `mode` is `"shallow"` or absent
- **THEN** the gate offers `apply-all`, `pick-subset` and `cancel` only

### Requirement: Options of the deep-mode gate

The options of the deep-mode confirmation gate SHALL mean, besides `pick-subset`:

- `apply-all` — proceed with the entire (post-policy, post-override) plan, INCLUDING the post-bumps per-project changeset gate round.
- `apply-bumps-only` — apply bumps + overrides + installs sequentially per project, but SKIP the changeset gate round entirely.
- `cancel` — exit without modifying any file.

#### Scenario: apply-bumps-only skips the changeset gate round

- **WHEN** the user picks `apply-bumps-only`
- **THEN** Step 10a (per-project bumps loop) executes normally
- **AND** Step 10b (per-project changeset gate round) SHALL NOT execute
- **AND** the summary's `Applied improvements` section is omitted (zero items)

### Requirement: Deep-mode `pick-subset`

In the deep-mode confirmation gate, `pick-subset` SHALL accept a free-form list of the items **to apply**, combining improvement-bullet titles and package names (substring match for improvements, exact match for bumps). Listed improvements are the only bullets in scope for the changeset gate round; listed packages are the only bumps applied; unlisted items are skipped and recorded in the summary.

#### Scenario: pick-subset accepts both bullets and package names

- **WHEN** the user picks `pick-subset` and submits `react, "react: useTransition for non-urgent work"`
- **THEN** the skill parses `react` as an accepted bump (exact match against the bump-set names)
- **AND** parses `react: useTransition for non-urgent work` as an accepted improvement (substring match against the dossier's improvement bullet titles)
- **AND** restricts Step 10a to the accepted packages and Step 10b to the accepted improvement bullets, recording unlisted items as skipped

---

### Requirement: Deep-mode Step 10 splits into bumps loop + per-project changeset gate

When `mode === "deep"` and the gate option is `apply-all`, `apply-bumps-only`, or `pick-subset`, Step 10 SHALL be split:
- **Step 10a — Bumps loop**
- **Step 10b — Per-project changeset gate round**
- **Step 10b.5 — Run knowledge persistence**

When `mode === "shallow"`, Step 10 behaves as today — a single per-project bumps loop with no changeset gate round and no Step 10b.5 persistence.

#### Scenario: Shallow run

- **WHEN** `mode === "shallow"`
- **THEN** Step 10 is a single per-project bumps loop, with no changeset gate round and no Step 10b.5 persistence

### Requirement: Step 10a — Bumps loop

Step 10a SHALL be identical to shallow Step 10 (iterate projects in registry order; generic ncu bumps + catalog edits + override commands + one install per project), with `ncu`/install output redirected to on-disk logs per the `apply-npm-updates` contract (digest + bounded tail-on-failure only). Stop-on-fail pauses the run at the per-project failure gate (stop vs continue is a user decision, per the experiments-plugin "Sequential cross-project apply with stop-on-fail" requirement).

#### Scenario: Stop-on-fail in Step 10a pauses the deep run

- **WHEN** project 2 of 3 fails its ncu invocation in Step 10a
- **THEN** the run pauses at the per-project failure gate for a stop/continue decision
- **AND** Step 10b does not run for projects that did not apply bumps

### Requirement: When Step 10b fires

Step 10b SHALL fire only when the gate option was `apply-all` or selected improvements through `pick-subset`, at least one project either applied bumps successfully or has a non-empty improvement-only subset, and the dossier contains at least one improvement bullet. Failed and pending projects are excluded; a project with no selected bumps and a non-empty improvement subset is eligible.

#### Scenario: apply-all with no improvement bullets skips Step 10b silently

- **WHEN** Step 10a completes successfully but the dossier's improvements section is `_no improvements identified_`
- **THEN** Step 10b SHALL NOT execute
- **AND** the summary's `Applied improvements` section is omitted
- **AND** the user receives no gate prompt

#### Scenario: Improvement-only project reaches the gate and is persisted

- **WHEN** `pick-subset` selects an improvement affecting a project and no bump for that project
- **THEN** the project reaches Step 10b even though Step 10a did not invoke its bump mechanism
- **AND** its `projects[]` entry uses the level's clean no-bump fragment and records the changeset result
- **AND** the run remains eligible for persistence

### Requirement: Step 10b — Per-project changeset gate round

For each eligible project, sequentially, the skill SHALL run the per-project apply gate defined by the experiments-plugin requirements "Per-project apply gate with turn-boundary pause" and "Human approval gate interface". The orchestrator SHALL NOT apply improvement edits itself.

#### Scenario: apply-all happy path delegates the apply to the teammate

- **WHEN** Step 10a completes successfully for every applied project AND the dossier has at least one improvement bullet
- **THEN** for each project an apply teammate writes `changeset.md` in turn 1 with no source edit
- **AND** on approval the orchestrator sends proceed and the teammate applies the edits
- **AND** the orchestrator verifies the result on disk and does NOT apply edits itself

### Requirement: Reconnaissance and pre-gate check of a changeset round

For each eligible project, the changeset gate round SHALL first:

  1. Spawn a single apply teammate whose turn-1 task is reconnaissance over the dossier bullets affecting the project (classifying each as applicable, with the concrete edit, or inapplicable, with a one-sentence reason) and writing `changeset.md` under the run directory — with no source-file modification.
  2. Run the deterministic pre-gate check (source untouched); on violation, abort the project without opening the gate.

#### Scenario: Reconnaissance discovers adjacent opportunity outside the dossier

- **WHEN** during reconnaissance the apply teammate identifies an improvement opportunity not present in the dossier
- **THEN** the opportunity SHALL NOT be silently added to the changeset
- **AND** it SHALL be surfaced in the Step 11 summary's `Suggested next steps` list with a brief note

### Requirement: Gate and teardown of a changeset round

Once the pre-gate check passes, the changeset gate round SHALL:

  3. Present the changeset through the orchestrator-owned human gate. On approval, send the still-alive teammate the proceed instruction; the teammate applies the edits; the orchestrator verifies the applied result on disk. On reject-with-feedback, relay the feedback for revision and re-present.
  4. Tear the teammate down via `TaskStop` when the project's round completes.

#### Scenario: Approved changeset

- **WHEN** the changeset of a project is approved
- **THEN** the still-alive teammate applies the edits, the orchestrator verifies the result on disk, and the teammate is torn down via `TaskStop`

### Requirement: Changeset rejected at the gate

When the changeset gate is rejected for a project, the skill SHALL print `Improvements rejected at the changeset gate. No improvement edits applied; bumps are preserved.` for that project and continue to the next.

#### Scenario: Gate rejection preserves bumps and skips improvements

- **WHEN** the user rejects a project's changeset at the gate
- **THEN** the skill prints `Improvements rejected at the changeset gate. No improvement edits applied; bumps are preserved.`
- **AND** no improvement edits are applied for that project
- **AND** applied bumps from Step 10a are NOT reverted

### Requirement: Step 10b.5 — Run knowledge persistence

Step 10b.5 SHALL fire whenever at least one project reached apply through Step 10a or an improvement-only Step 10b round: after the last project's Step 10b round, or directly after Step 10a when no changeset round applied, and always before Step 10c end-of-flow cleanup.

#### Scenario: Persist runs once, after the last changeset round and before cleanup

- **WHEN** the gate option was `apply-all` and three projects completed their Step 10b rounds
- **THEN** the skill invokes `persist-run-knowledge` exactly once, after the third project's round and before Step 10c end-of-flow cleanup
- **AND** the run is represented by a single run note covering all three projects

### Requirement: Run phase written at both apply boundaries

Step 10b.5 SHALL first write `_meta.json.phase` as `"done"` atomically (temp sibling, then rename); `"executing"` SHALL have been written the same way before the first bump mechanism invocation or improvement-only Step 10b round.

#### Scenario: Phase written at both apply boundaries

- **WHEN** Step 10a begins and later completes
- **THEN** `_meta.json.phase` is `"executing"` before the first project's manifests are written and `"done"` at Step 10b.5 before `persist-run-knowledge` reads the run directory
- **AND** both writes are atomic

### Requirement: Outcome object of the run

After writing the run phase, Step 10b.5 SHALL assemble the outcome object (the store's `outcome.json` shape, without `recordedAt`) carrying `runId`, `level`, `mode`, the selected `gateOption`, and **one `projects[]` entry per project** that reached apply — either through its bump mechanism or an improvement-only Step 10b gate.

#### Scenario: One entry per project

- **WHEN** two projects reached apply and a third is pending
- **THEN** `projects[]` holds one entry for each of the two and none for the third

### Requirement: Project entries of the outcome object

Each `projects[]` entry SHALL carry `projectName`, mechanism `apply-npm-updates` (dependency levels) or `apply-engine-bumps` (`level=engines`), `bumps` set to the returned result fragment verbatim when the mechanism ran, and `changeset` recording that project's gate `status` (`approved`, `verification-failed`, `rejected`, `skipped`, `not-run`, `unknown`), its run-dir-relative `path` (or `null`), and its applicable and inapplicable counts (`null` when the project has no changeset).

#### Scenario: apply-bumps-only run is persisted with changeset not-run

- **WHEN** the gate option was `apply-bumps-only` and two projects applied bumps cleanly
- **THEN** Step 10b.5 fires directly after Step 10a and the run is persisted
- **AND** each project's `outcome.json` entry carries `changeset.status` `not-run` with a `null` `path`

### Requirement: No-bump fragment of an improvement-only project

When no bump mechanism ran for an improvement-only project, `bumps` SHALL be the clean no-bump fragment `{ "appliedGeneric": [], "appliedOverrides": [], "installRan": false, "logPath": null, "failure": null }` for dependency levels or `{ "resolvedTargets": {}, "applied": [], "skipped": [], "droppedHashes": [] }` for `level=engines`.

#### Scenario: Improvement-only project at a dependency level

- **WHEN** a project had only improvements selected at `level=minor`
- **THEN** its `bumps` is the clean no-bump fragment, with empty lists, `installRan: false` and `failure: null`

### Requirement: One persistence call per run

Once the outcome object is assembled, and unless "Runs that are not persisted" applies, Step 10b.5 SHALL invoke `persist-run-knowledge` with `{ runDir, outcome }` **exactly once for the whole run** — one run note covering every project, never one invocation per project; the skill stamps `recordedAt` and writes `<plan-dir>/outcome.json`, the orchestrator SHALL NOT write it — and surface its one-line digest for the Step 11 `Knowledge:` line.

#### Scenario: Run over three projects

- **WHEN** three projects reached apply
- **THEN** `persist-run-knowledge` is invoked once and one run note covers the three

### Requirement: Runs that are not persisted

In deep mode, the skill SHALL skip persistence, emitting `Knowledge: not persisted (<reason>)` and nothing else, when the user selected `cancel`, when the run ended in any `abort`, or when the run-level `outcome` derived from the assembled outcome object is `failed` (no project's `bumps.failure` is absent or `null`). A project whose changeset reported `Applicable (0)` SHALL still be persisted.

#### Scenario: Run where every project failed is not persisted

- **WHEN** every project in the resolved set failed its Step 10a apply, making the run-level `outcome` `failed`
- **THEN** `persist-run-knowledge` is NOT invoked and the Step 11 `Knowledge:` line reads `Knowledge: not persisted (<reason>)`
- **AND** Step 10c end-of-flow cleanup still fires

### Requirement: Persistence never changes the run

Persistence SHALL NOT alter any apply, changeset, or skip section of the Step 11 summary; a failure inside `persist-run-knowledge` SHALL surface as `Knowledge: not persisted (<reason>)`, SHALL NOT abort the run, and SHALL NOT prevent Step 10c from firing.

#### Scenario: Persistence fails

- **WHEN** `persist-run-knowledge` fails
- **THEN** the summary says `Knowledge: not persisted (<reason>)`, the run is not aborted and Step 10c fires

---

### Requirement: Deep-mode Step 11 summary additions

When `mode === "deep"`, the summary's H1 SHALL be `## commander-update-deep-<level> summary`. The summary SHALL include, conditionally (omit when count is zero, except `Knowledge:` and `Suggested next steps`, which always render):

- `**Applied projects (<N>):**` and `**Failed project:**` and `**Pending projects (<N>):**` — identical to shallow.

#### Scenario: Failed project in a deep run

- **WHEN** a deep run applies two projects and a third fails
- **THEN** the summary's H1 is `## commander-update-deep-<level> summary` and the three projects appear in the sections that the shallow summary uses

### Requirement: Applied and inapplicable improvements in the summary

The deep summary SHALL include, when not zero:

- `**Applied improvements (<N>):**` — one line per applied `(improvement bullet, project)` pair: `- {bullet title} → {project} ({sourceFile or general path hint})`. Only when Step 10b executed and at least one changeset was approved + applied.
- `**Inapplicable improvements (<N>):**` — one line per `(improvement bullet, project)` pair marked inapplicable during the apply teammate's reconnaissance: `- {bullet title} → {project} ({reason})`.

#### Scenario: Improvement inapplicable in one project

- **WHEN** an improvement is applied in one project and marked inapplicable in another
- **THEN** the summary has one line under `Applied improvements` and one under `Inapplicable improvements` with the reason

### Requirement: Skipped improvements in the summary

The deep summary SHALL include, when not zero:

- `**Skipped improvements (<N>):**` — one line per improvement excluded via `pick-subset` OR rejected at the changeset gate. The skill SHALL distinguish the two with a parenthetical: `(excluded via pick-subset)` or `(rejected at the changeset gate)`.

#### Scenario: Two ways to skip

- **WHEN** one improvement was excluded via `pick-subset` and another was rejected at the changeset gate
- **THEN** the summary lists both and the parenthetical of each says which

### Requirement: Skipped groups, projects and packages in the deep summary

The deep summary SHALL include, when not zero:

- `**Skipped or unavailable groups (<N>):**` — sourced from `dossier.md`'s `## Skipped or unavailable` section (workflow-owned).
- `**Skipped (path missing) (<N>):**` and `**Skipped (scan-failed) (<N>):**` and `**Skipped by user (<N>):**` and `**Skipped by conflict policy (<N>):**` and `**Skipped by override (<N>):**` and `**Warnings (<N>):**` — identical to shallow.

#### Scenario: Skipped research group

- **WHEN** the dossier's `## Skipped or unavailable` section lists one group
- **THEN** the summary lists it under `Skipped or unavailable groups (1):`

### Requirement: Knowledge line of the summary

The deep-mode summary SHALL include:

- `**Knowledge:**` — the one-line digest returned by `persist-run-knowledge` at Step 10b.5, reproduced verbatim: `Knowledge: persisted <runId> → <root> (<p> packages, <h> hubs, <d> distilled, status <ok|draft>)` when the run was persisted, or `Knowledge: not persisted (<reason>)` when it was not. Always renders in deep mode, immediately before `Suggested next steps`.

#### Scenario: Knowledge line always renders in deep mode

- **WHEN** the Step 11 summary renders on any terminal path of a deep run
- **THEN** exactly one `Knowledge:` line is present, immediately before `Suggested next steps`
- **AND** its text is the `persist-run-knowledge` digest verbatim, with no rewording or truncation

#### Scenario: Knowledge line states the skip reason

- **WHEN** the user selected `cancel` at the confirmation gate of a deep run
- **THEN** the `Knowledge:` line reads `Knowledge: not persisted (<reason>)` naming the skip reason
- **AND** every other summary section renders exactly as it would without this line

### Requirement: Suggested next steps of the deep summary

The deep-mode summary SHALL include:

- `**Suggested next steps (not executed):**` — always renders, with the three baseline bullets (test, lint/typecheck, git diff + commit) plus `Review <plan-dir>/dossier.md before re-running.` when the workflow's end-of-flow cleanup recorded `keep-plan`.

#### Scenario: Suggested next steps gains dossier review bullet when kept

- **WHEN** the workflow's end-of-flow cleanup recorded `keep-plan`
- **THEN** the `Suggested next steps` section includes `- Review <plan-dir>/dossier.md before re-running.` as a fourth bullet

### Requirement: The shallow summary keeps its shape

When `mode === "shallow"`, the summary SHALL keep its current shape (no `Applied improvements`, `Skipped improvements`, `Inapplicable improvements`, `Skipped or unavailable groups`, `Knowledge:` sections).

#### Scenario: Shallow summary

- **WHEN** a run ends with `mode === "shallow"`
- **THEN** its summary has no improvements section and no `Knowledge:` line

---

### Requirement: Engines-level scan/apply routing

When the orchestrator's `level` (and `target`) is `engines`, it SHALL route the per-project scan and apply steps to the engine toolchain skills instead of the dependency skills, while reusing the rest of the cross-project skeleton (project resolution, subset selection, plan rendering, sequential apply with stop-on-fail, aggregated summary).

For `level ∈ {patch, minor, major}` this requirement is inert — those levels continue to use `scan-npm-updates` / `npm-update-apply` exactly as before.

#### Scenario: Dependency levels unaffected

- **WHEN** the orchestrator runs with `level: "patch"`, `"minor"`, or `"major"`
- **THEN** it behaves exactly as before (dependency scan/apply via `scan-npm-updates`/`npm-update-apply`), with no engine routing

### Requirement: Engine scan and apply skills

Specifically, for `level=engines`:

- The per-project **scan** step SHALL invoke `detect-toolchain-surfaces` (capability `engine-surface-scanning`) instead of `scan-npm-updates`.
- The per-project **apply** step SHALL invoke `apply-engine-bumps` (capability `engine-update-apply`) instead of `npm-update-apply`. No `ncu` is invoked at engines level.

#### Scenario: Engines routes to the engine skills

- **WHEN** the orchestrator runs with `level: "engines"`
- **THEN** each project is scanned via `detect-toolchain-surfaces` and applied via `apply-engine-bumps`, and `scan-npm-updates`/`npm-update-apply`/`ncu` are not invoked

### Requirement: Alignment on the engine version

For `level=engines`, **Cross-project alignment** SHALL be on the resolved **engine version** (one target per engine, resolved once and reused for every project — Node→latest LTS, pnpm/npm/yarn/bun/deno→latest), rather than per-package max-wins. A project already pinned above the target SHALL be surfaced and left higher unless the user opts to converge.

#### Scenario: Cross-project alignment on engine version

- **WHEN** several projects pin different current Node versions and the resolved target is one LTS
- **THEN** the orchestrator aligns every project's runtime surfaces to that single resolved version (not a per-package max-wins computation)

### Requirement: No override consultation for engines

For `level=engines`, the override-registry consultation step (package-name overrides) SHALL be skipped for engines (it has no meaning for runtime/PM surfaces).

#### Scenario: Engines run

- **WHEN** the orchestrator runs with `level=engines`
- **THEN** it consults no override registry

### Requirement: Deep engines-level research routing

When `level=engines` and `mode=deep`, the orchestrator's deep-mode research insertion SHALL invoke `parallel-research-workflow` with `level=engines` (so research targets engine release notes, deduplicated once per engine/version) and SHALL surface the resulting `dossier.md` — including the presence of its `## Breaking changes & migration` and `## Changelogs` sections — through the deep-mode dossier gate rendering (by path + digest, never verbatim bodies).

#### Scenario: Deep engines uses engine release-note research

- **WHEN** the orchestrator runs with `level: "engines"`, `mode: "deep"`
- **THEN** it invokes `parallel-research-workflow` with `level=engines` and surfaces the dossier digest referencing the `## Breaking changes & migration` + `## Changelogs` sections, with no `## PR plan` section

### Requirement: No PR plan at engines level

No `## PR plan` / `partition-breaking-changes` section SHALL apply at engines level.

#### Scenario: Engines digest

- **WHEN** a deep engines run surfaces its digest
- **THEN** the digest has no `## PR plan` section
