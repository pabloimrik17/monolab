# npm-update-deep-major-command Specification

## Purpose
Defines the `/experiments:npm-update-deep-major` command, which researches major updates with weight on their breaking changes and applies bumps and migration edits only after user approval.
## Requirements
### Requirement: Command location, frontmatter, and major-level deep contract

The `experiments` plugin SHALL include a slash command at `claude-plugins/experiments/commands/npm-update-deep-major.md` with YAML frontmatter declaring a non-empty `description` field, invocable as `/experiments:npm-update-deep-major`. It is the deep single-project sibling of `/experiments:npm-update-deep-minor`.

#### Scenario: Command file exists with frontmatter

- **WHEN** examining `claude-plugins/experiments/commands/`
- **THEN** the file `npm-update-deep-major.md` SHALL exist
- **AND** SHALL contain YAML frontmatter with a non-empty `description` field

#### Scenario: Empty result short-circuits before research

- **WHEN** `scan-npm-updates` returns zero major updates
- **THEN** the command prints `No major updates available.` and exits without grouping, dispatching the workflow, or creating a plan directory

### Requirement: Deep-major level is fixed

The command SHALL operate exclusively at **major level**: it always passes `level=major` to `scan-npm-updates` and to `parallel-research-workflow`, and ignores any user-supplied level argument.

#### Scenario: User passes another level

- **WHEN** the user passes another level as an argument
- **THEN** it is ignored and `level=major` is passed

### Requirement: Deep research at major level with breaking-change weighting

The command SHALL invoke `parallel-research-workflow` with `{ groups, level: "major", scanResult }` in single-project mode. The produced `dossier.md` SHALL include a `## Major bump set` table, a `## Breaking changes & migration` section, and a script-assembled `## Changelogs` chronology section. The command SHALL surface workflow progress and SHALL NOT dispatch subagents itself.

#### Scenario: Dossier carries the major-specific sections

- **WHEN** the workflow returns successfully
- **THEN** `dossier.md` contains `## Major bump set`, `## Breaking changes & migration`, and `## Changelogs`

### Requirement: User-gated apply, bumps via npm-update-apply (generic-only)

The command SHALL raise the `apply-all` / `apply-bumps-only` / `pick-subset` / `cancel` gate exactly once, after surfacing the dossier by path plus a bounded digest. The `apply-npm-updates` bumps SHALL run with output redirected to on-disk logs per that skill's contract. The summary heading SHALL be `## npm-update-deep-major summary`.

#### Scenario: Gate raised once

- **WHEN** the dossier has been surfaced by path plus its digest
- **THEN** the four-option gate is raised exactly once

### Requirement: Deep-major bumps per set or per bucket

For `apply-all`/`apply-bumps-only`/`pick-subset`(with bumps) the command SHALL apply bumps by invoking `apply-npm-updates` exactly once per bucket-or-set — one invocation over the whole accepted set when isolation is `none`, or one invocation per bucket into that bucket's workdir (in `suggestedMergeOrder`) under `per-bucket-worktree` isolation — each with `target: "major"` and an **empty** `overrideCommands` set (the deep path consults NO override registry).

#### Scenario: Two buckets in worktrees

- **WHEN** isolation is `per-bucket-worktree` and two buckets were accepted
- **THEN** `apply-npm-updates` is invoked once per bucket, into that bucket's workdir, in `suggestedMergeOrder`

### Requirement: Deep-major edits go through the changeset gate

For `apply-all`, applicable improvements **and** breaking-change/migration items from `dossier.md` SHALL be applied through the per-project changeset gate (apply-teammate reconnaissance → `changeset.md` → pre-gate check → orchestrator-owned human gate → teammate applies on approval, per the experiments-plugin gate requirements). On gate rejection, already-applied bumps are preserved (no rollback).

#### Scenario: Breaking-change items flow through the gated changeset

- **WHEN** `apply-all` is selected and `dossier.md` lists breaking-change/migration items
- **THEN** those items are presented in `changeset.md` alongside improvements, and applied by the teammate only on user approval — never silently

#### Scenario: Gate rejection preserves bumps

- **WHEN** the user rejects the changeset after bumps already landed
- **THEN** bumps are preserved, no improvement or migration edits are applied, and the rejection notice is surfaced

### Requirement: Hard rules

The command SHALL NOT create commits, push, or open PRs (branch/worktree isolation via `update-isolation` is permitted); SHALL NOT modify files on `cancel`; SHALL NOT mutate a `catalog:` consumer `package.json` (only `pnpm-workspace.yaml`); SHALL NOT consult the override registry; SHALL NOT expand the changeset gate round beyond bullets present in `dossier.md`; SHALL ignore any user-supplied level and always pass `level=major`.

#### Scenario: Changeset gate scoped to the dossier

- **WHEN** the changeset gate round runs
- **THEN** `changeset.md` contains only items present in `dossier.md`, with no scope expansion

### Requirement: Human review and delegated cleanup

The command SHALL stop for human-in-the-loop review before any commit/push/PR. Cleanup SHALL be delegated to `parallel-research-workflow` (single `delete-plan`/`keep-plan` prompt).

#### Scenario: End of a deep-major run

- **WHEN** the edits of a run are applied
- **THEN** nothing is committed or pushed, and the workflow raises the single `delete-plan`/`keep-plan` prompt

### Requirement: Breaking-change PR grouping and per-bucket isolation

After research, the command SHALL invoke `partition-breaking-changes` to group the accepted major set into buckets and SHALL append a `## PR plan` section to the surfaced digest (ordered buckets + count-by-policy summary; the section name `## PR plan` is a retained legacy name — see the deep-update artifact glossary carve-outs).

#### Scenario: PR plan surfaced

- **WHEN** research yields ≥1 breaking-change set
- **THEN** the surfaced dossier digest includes the `## PR plan` section with ordered buckets and a count-by-policy summary

### Requirement: Opt-in isolation per bucket

The `npm-update-deep-major` command SHALL offer an opt-in isolation gate. When isolation is chosen, for each bucket the command SHALL call `update-isolation` (worktree-preferred) and apply that bucket's bumps + migration edits into the bucket's workdir, then list each bucket → branch/worktree path in the summary with `Suggested next steps` (commit/push/PR — NOT executed). When isolation is `none`, all accepted buckets apply in the current tree (PR plan remains advisory).

#### Scenario: High-risk package isolated to its own worktree

- **WHEN** isolation is chosen and a HIGH-risk set (e.g. the React major + peer set) is one of the buckets
- **THEN** that bucket is applied into its own worktree containing only that bucket's diff, and no commit/push/PR is performed

#### Scenario: Isolation none keeps current behavior

- **WHEN** the user leaves isolation at `none`
- **THEN** all accepted buckets apply in the current working tree and the `## PR plan` is advisory only
