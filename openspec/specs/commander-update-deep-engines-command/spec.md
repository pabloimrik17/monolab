# commander-update-deep-engines-command Specification

## Purpose

The `/experiments:commander-update-deep-engines` command is the deep cross-project sibling of `/experiments:commander-update-deep-major` and the cross-project counterpart of `/experiments:npm-update-deep-engines`. It is a thin wrapper that invokes the `commander-update-orchestrator` skill exactly once with the deep engines input set and surfaces the orchestrator's output verbatim, including the engine release-note `## Breaking changes & migration` and `## Changelogs` sections. It accepts no arguments or flags, inherits every orchestrator and deep-flow hard rule, and never modifies publishable-library `engines.node` support ranges.

## Requirements

### Requirement: Command location, frontmatter, and invocation contract

The `experiments` plugin SHALL include a slash command at `claude-plugins/experiments/commands/commander-update-deep-engines.md` with YAML frontmatter declaring a non-empty `description`, invocable as `/experiments:commander-update-deep-engines`. It is the deep cross-project sibling of `/experiments:commander-update-deep-major` and the cross-project counterpart of `/experiments:npm-update-deep-engines`.

#### Scenario: Command file exists with frontmatter

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** the file `commander-update-deep-engines.md` SHALL exist with YAML frontmatter and a non-empty `description`

### Requirement: No arguments or flags

`/experiments:commander-update-deep-engines` SHALL accept no positional arguments and no flags; stray input is reported with a one-line warning, not an early exit.

#### Scenario: Stray arguments reported and ignored, not fatal

- **WHEN** the user invokes `/experiments:commander-update-deep-engines foo bar`
- **THEN** the command prints one ignore line and continues into the orchestrator invocation

### Requirement: Single invocation of the orchestrator with the deep engines input set

The command SHALL invoke `commander-update-orchestrator` exactly **once**, via the `Skill` tool, with `level: "engines"`, `target: "engines"`, `mode: "deep"`, `overrideRegistryPath` omitted, and `projectsFilter` omitted (project selection is orchestrator-owned: `AskUserQuestion` multi-select when ≤3 projects are selectable, free-form selection when ≥4).

#### Scenario: Dossier includes the engines-specific sections

- **WHEN** the orchestrator references the workflow-produced `dossier.md`
- **THEN** the dossier on disk includes the `## Breaking changes & migration` section (sourced from engine release notes) and the script-assembled `## Changelogs` chronology section
- **AND** it contains no `## PR plan` section (partition does not apply to a single coordinated engine bump)
- **AND** the surfaced digest references the dossier by path rather than reproducing its bodies

#### Scenario: Output surfaced verbatim

- **WHEN** the orchestrator emits prompts, the dossier digest, summaries, or errors
- **THEN** the command surfaces every line verbatim and exits with the orchestrator's exit code

### Requirement: The command leaves the inputs and the work to the orchestrator

The `commander-update-deep-engines` command SHALL NOT override `level`/`target` to anything other than `engines`, SHALL NOT override `mode` to anything other than `"deep"`, SHALL NOT pass a `projectsFilter`, and SHALL NOT invoke `detect-toolchain-surfaces`, `apply-engine-bumps`, `parallel-research-workflow`, `group-packages-for-research`, `scan-npm-updates`, `ncu`, or any package-manager command directly.

#### Scenario: Nothing called directly

- **WHEN** `/experiments:commander-update-deep-engines` runs
- **THEN** it calls the scan, apply, grouping and research skills only through the orchestrator, never directly

### Requirement: Hard rules inherited from the orchestrator and the deep flow

The command SHALL inherit and preserve every hard rule from `commander-update-orchestrator` (deep mode): SHALL NOT create commits, push, or open PRs (branch/worktree isolation via `update-isolation` is permitted); SHALL NOT modify files on `cancel`; on changeset-gate rejection it SHALL NOT apply any migration edit while already-applied bumps are preserved; SHALL NOT mutate `<HOME>/.claude/commander/projects.json` (byte-identical, verifiable via `shasum`).

#### Scenario: Cancel at the gate leaves everything untouched

- **WHEN** the user picks `cancel` at the orchestrator's confirmation gate
- **THEN** no project's surfaces, no install, and no changeset gate round runs; the registry `shasum` is unchanged

#### Scenario: Gate rejection preserves bumps but skips migration edits

- **WHEN** the user rejects a project's changeset after some bumps landed
- **THEN** the already-applied bumps are preserved and no migration edit is applied

### Requirement: Support ranges and the dossier limit the deep engines edits

The `commander-update-deep-engines` command SHALL NOT modify publishable-library `engines.node` support ranges; SHALL NOT expand the changeset gate round beyond items present in `dossier.md`.

#### Scenario: Support range left alone

- **WHEN** the run bumps Node and a publishable library declares an `engines.node` support range
- **THEN** that range is not modified
