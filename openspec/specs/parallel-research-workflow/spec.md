# parallel-research-workflow Specification

## Purpose
Defines the workflow that researches grouped package updates in parallel, verifies the results on disk, and has a teammate synthesize them into `dossier.md`, for one project or across projects.
## Requirements
### Requirement: Plan-directory creation

The skill SHALL create a plan directory at `~/.claude/experiments/plans/<slug>-<level>-<unix-ts>/` after the stale-plan cleanup prompt resolves, and only when the invocation has not been cancelled (i.e., the user did not select `cancel` in stale-cleanup).

The plan directory SHALL be created with these subpaths populated: `_meta.json` (global metadata), `scan.json` (verbatim copy of the `ScanResult` consumed by the workflow), and an empty `groups/` directory.

#### Scenario: Initial layout written, no plan.md artifact

- **WHEN** the plan directory is created
- **THEN** `_meta.json` exists with `phase: "scanning"`, `scan.json` exists with the verbatim ScanResult, and `groups/` exists and is empty
- **AND** no artifact named `plan.md` is ever written at the root (`dossier.md` arrives in phase 4)

### Requirement: Plan-directory name

In the plan directory's name:

- `<slug>` is derived from the root `package.json#name` if present, else `basename(CWD)`. Sanitization: lowercase, replace any run of `[^a-z0-9]+` with `-`, trim leading and trailing `-`, truncate to 40 characters.
- `<level>` is the level passed by the caller (one of `patch`, `minor`, `major`, `engines`).
- `<unix-ts>` is the unix timestamp in seconds at invocation start.

The skill SHALL build the name from these three parts.

#### Scenario: Scoped root package

- **WHEN** the root `package.json#name` is `@m0n0lab/web` and the level is `patch`
- **THEN** the directory name starts with `m0n0lab-web-patch-` followed by the unix timestamp

### Requirement: Plan-directory name collisions

To guarantee uniqueness for same-second collisions, if the candidate directory already exists the skill SHALL deterministically append `-2`, `-3`, … (incrementing until a free name is found) so the final path becomes `<slug>-<level>-<unix-ts>[-N]`. The chosen final directory name SHALL be recorded in `_meta.json` under the `planDirName` field (basename only, including any collision suffix).

#### Scenario: Same second twice

- **WHEN** a directory with the candidate name already exists and the name with `-2` is free
- **THEN** the new one gets the suffix `-2` and `_meta.json` records that name in `planDirName`

### Requirement: The plan directory holds no plan.md

No artifact named `plan.md` SHALL be written in the plan directory. `dossier.md` is written later by the synthesizer teammate (see "Phase 4 — dossier synthesis by teammate"). (The storage path `~/.claude/experiments/plans/` and the terms "plan directory" / `planDirName` are retained for on-disk compatibility; they are not artifact names.)

#### Scenario: Artifact names

- **WHEN** the workflow ends after phase 4
- **THEN** the plan directory holds `dossier.md` and no `plan.md`

### Requirement: Stale-plan cleanup prompt

If at least one stale entry is found, the skill SHALL prompt the user once via `AskUserQuestion` with options `delete-stale` (recursively remove every stale entry), `keep-stale` (leave them), and `cancel` (abort the current invocation without creating a new plan dir). The skill SHALL NOT delete any directory without explicit `delete-stale` selection.

#### Scenario: No stale dirs

- **WHEN** every entry under `~/.claude/experiments/plans/` has `_meta.json.createdAt` within the last 10 days
- **THEN** no prompt is shown and the workflow proceeds to create the new plan directory

#### Scenario: Stale dirs deleted on confirmation

- **WHEN** three entries are stale and the user selects `delete-stale`
- **THEN** the three directories are recursively removed before the new plan directory is created

#### Scenario: Cancel aborts cleanly

- **WHEN** any stale dirs exist and the user selects `cancel`
- **THEN** the workflow exits without creating a new plan dir, without deleting anything, and prints `Cancelled. No files modified.`

### Requirement: Stale classification of plan directories

Before creating a new plan directory, the skill SHALL enumerate existing entries under `~/.claude/experiments/plans/` and classify each as stale when its `_meta.json.createdAt` is more than 10 days old, or its `_meta.json` is missing or unreadable.

#### Scenario: Unreadable meta treated as stale

- **WHEN** an entry's `_meta.json` is missing or fails to parse
- **THEN** the entry is classified as stale and offered for deletion under `delete-stale`

### Requirement: Workflow input contract

The workflow SHALL accept exactly these inputs:
- `groups` (required)
- `level` (required)
- `scanResult` (required)
- `mode` (optional)
- `slugOverride` (optional in single-project mode, REQUIRED in cross-project mode)
- `maxConcurrent` (optional)
- `priorKnowledge` (optional)

The workflow SHALL NOT mutate any input.

#### Scenario: Defaults preserve single-project behavior

- **WHEN** a caller invokes the workflow with `mode` and `slugOverride` both omitted
- **THEN** the workflow runs in single-project mode using the CWD/`package.json#name`-derived slug
- **AND** the subagent prompt, plan-dir layout, and `dossier.md` template follow the single-project contract

### Requirement: `groups` and `level` inputs

The workflow SHALL accept these two required inputs:

- `groups` (required) — array of group records as emitted by `group-packages-for-research`: `[{ groupId, bucketKey, packages: [...] }]`.
- `level` (required) — one of `patch`, `minor`, `major`, `engines`. Embedded into the plan-dir slug and into `_meta.json.level`. Determines the title of `dossier.md`.

#### Scenario: Level names the dossier

- **WHEN** the workflow is invoked with `level: "minor"`
- **THEN** the plan-dir slug and `_meta.json.level` carry `minor`, and the title of `dossier.md` is determined by it

### Requirement: `scanResult` input

The workflow SHALL accept this required input:

- `scanResult` (required) — the verbatim `ScanResult` JSON for single-project callers, or a synthesized cross-project `ScanResult`-shaped value for cross-project callers. Persisted as `scan.json` (single-project) or as part of `scan-by-project.json` + `cross-project-plan.json` (cross-project; see "Cross-project plan-dir layout").

#### Scenario: Single-project scan

- **WHEN** a single-project caller passes `scanResult`
- **THEN** the verbatim `ScanResult` JSON is persisted as `scan.json`

### Requirement: `mode` and `maxConcurrent` inputs

The workflow SHALL accept these two optional inputs:

- `mode` (optional) — one of `single-project`, `cross-project`. Default `single-project`. Selects the cross-project research contract (universal-only findings, no codebase cross-reference) when `cross-project`.
- `maxConcurrent` (optional, integer, default `5`) — per-batch concurrency cap; identical to today's contract.

#### Scenario: Default concurrency

- **WHEN** a caller omits `maxConcurrent`
- **THEN** the per-batch concurrency cap is `5`

### Requirement: `slugOverride` input

The workflow SHALL accept this input:

- `slugOverride` (optional in single-project mode, REQUIRED in cross-project mode) — string used as the plan-dir basename slug instead of the CWD/`package.json#name`-derived slug. Sanitized identically to derived slugs (lowercase, replace `[^a-z0-9]+` with `-`, trim leading/trailing `-`, truncate to 40 chars).

#### Scenario: Slug is sanitized

- **WHEN** a caller passes `slugOverride: "Commander Deep_Patch"`
- **THEN** the plan-dir basename slug is `commander-deep-patch`

### Requirement: `priorKnowledge` input

The workflow SHALL accept this optional input:

- `priorKnowledge` (optional) — the recall output object emitted by `recall-run-knowledge`, passed through verbatim: `{ root, baseAbsent, hits, related, summary }`, where `root` is the resolved absolute knowledge root (rendered once at the top of the prior-knowledge block, since every `hubPath` and `notePath` below it is root-relative), `baseAbsent` is `true` when the resolved root does not exist. Default absent.

#### Scenario: Root does not exist

- **WHEN** the resolved knowledge root does not exist
- **THEN** the recall output object carries `baseAbsent: true`

### Requirement: Entries of the `priorKnowledge` input

In the `priorKnowledge` input, each `hits[]` entry SHALL carry `name`, `from`, `to`, `groupId`, `class` (one of `exact`, `overlap`, `prior`), `runId`, `priorFrom`, `priorTo`, `delta`, `hubPath`, `anchor`, `notePath`, `level`, `mode`, `createdAt`; each `related[]` entry carries `name`, `groupId`, `bucketKey`, `hubs`; and `summary` carries the per-class counts.

#### Scenario: Entry classes

- **WHEN** a `hits[]` entry is passed
- **THEN** its `class` is one of `exact`, `overlap`, `prior`

### Requirement: Rejected workflow inputs

The workflow SHALL reject invocations with:

- An unknown `mode` value: abort with `Error: invalid mode "<value>". Expected single-project|cross-project.` before any side effect.
- `mode: "cross-project"` and an absent or empty `slugOverride`: abort with `Error: slugOverride is required when mode is cross-project.` before any side effect.
- A `maxConcurrent` outside `[1, 10]`: abort with `Error: maxConcurrent must be between 1 and 10, got <value>.` (unchanged).

#### Scenario: Cross-project mode without slugOverride is rejected

- **WHEN** a caller invokes the workflow with `mode: "cross-project"` and no `slugOverride`
- **THEN** the workflow aborts with `Error: slugOverride is required when mode is cross-project.` before creating any plan-dir
- **AND** performs no scan, no research, no synthesis

### Requirement: A run without `priorKnowledge` is unchanged

When `priorKnowledge` is absent, the workflow SHALL behave exactly as it does today: every subagent dispatch prompt and the resulting `dossier.md` SHALL be byte-for-byte what the same invocation produces with no knowledge base at all. An empty `hits` and `related` pair SHALL be treated as absent.

#### Scenario: priorKnowledge absent is today's run

- **WHEN** a caller invokes the workflow without `priorKnowledge`
- **THEN** no dispatch prompt carries a `## Prior knowledge (not verified for this project)` block
- **AND** `dossier.md` carries no `## Prior runs` section

### Requirement: `priorKnowledge` is read-only context

When `priorKnowledge` is present, it is read-only context: the workflow SHALL NOT mutate it, SHALL NOT re-classify its entries, and SHALL consume it in exactly two places — the phase-1+2 dispatch prompts (see "Prior-knowledge block in the dispatch prompt" and "Prior-knowledge block in the cross-project prompt") and the phase-4 `## Prior runs` section (see "Prior runs section of the dossier"). It SHALL NOT change group membership, batching, the changelog phase, or the bump set.

#### Scenario: priorKnowledge present is read-only context

- **WHEN** a caller invokes the workflow with a `priorKnowledge` object carrying one `exact` hit in group `nx-1`
- **THEN** the workflow SHALL NOT modify the object, its `hits`, or its `related` entries
- **AND** the hit SHALL reach the `nx-1` dispatch prompt and the dossier's `## Prior runs` section
- **AND** `nx-1` SHALL keep the same packages, batch position, and changelog phase it would have had without the input

---

### Requirement: Global plan metadata

The skill SHALL maintain a `_meta.json` file at the plan-directory root with the following shape, updated atomically at every phase transition:

```json
{
  "slug": "<string>",
  "planDirName": "<string>",
  "level": "patch" | "minor" | "major" | "engines",
  "mode": "single-project" | "cross-project",
  "createdAt": "<ISO 8601>",
  "phase": "scanning" | "grouping" | "changelogs" | "research" | "integrity" | "synthesis" | "executing" | "done",
  "groupIds": ["<string>", ...]
}
```

`planDirName` is the basename of the chosen plan directory (e.g. `monolab-source-patch-1745347200` or `monolab-source-patch-1745347200-2` when a collision suffix was appended). It is recorded so consumers can reconstruct the absolute path as `~/.claude/experiments/plans/<planDirName>/` even when the suffix is non-empty.

#### Scenario: Collision suffix recorded

- **WHEN** the plan directory gets a collision suffix
- **THEN** `_meta.json.planDirName` is the basename with the suffix

### Requirement: Backward compatibility of the global plan metadata

Backward compatibility: when the stale-cleanup pass (phase 0) reads an existing `_meta.json` lacking the `mode` field, it SHALL treat it as `mode: "single-project"`. When a reader encounters the legacy phase value `"planning"`, it SHALL interpret it as `"synthesis"`. The 10-day stale threshold is mode-independent.

#### Scenario: Legacy planning phase value reads as synthesis

- **WHEN** a reader encounters an existing `_meta.json` whose `phase` is the legacy value `"planning"`
- **THEN** it SHALL be interpreted as `"synthesis"`

### Requirement: The plan phase advances monotonically

The `phase` field of the global `_meta.json` SHALL advance monotonically through the values listed in "Global plan metadata", from `scanning` to `done`; the skill SHALL NOT skip phases or move backwards.

#### Scenario: Next phase after research

- **WHEN** the global `phase` is `research`
- **THEN** the next value written is `integrity`, and `phase` never returns to `changelogs`

### Requirement: Resume state of the plan

Resume ownership: when the fan-out is orchestrated as a resumable background workflow (per the experiments-plugin "Research fan-out gates at the workflow boundary" requirement), the workflow journal SHALL be the single resume source of truth and the global `_meta.json.phase` SHALL NOT be used as resume state (it remains an informational status record). In the main-driven batched-dispatch fallback, the global `_meta.json` remains the resume state.

#### Scenario: Journal is resume truth under workflow orchestration

- **WHEN** the fan-out runs as a resumable background workflow and the run is resumed
- **THEN** resume SHALL be driven by the workflow journal
- **AND** SHALL NOT be driven by `_meta.json.phase`

### Requirement: Per-group metadata

For each group dispatched, the skill SHALL create `groups/<groupId>/_meta.json` with this shape:

```json
{
  "groupId": "<string>",
  "packages": [
    { "name": "<string>", "from": "<semver>", "to": "<semver>", "location": "<string>", "sourceFile": "<string>" }
  ],
  "phase": "pending" | "changelogs" | "research" | "done",
  "status": "pending" | "ok" | "error",
  "startedAt": "<ISO 8601>",
  "completedAt": "<ISO 8601 | null>",
  "errorPhase": "changelogs" | "research" | null,
  "errorReason": "<string | null>"
}
```

The skill SHALL initialize this file with `phase: "pending"`, `status: "pending"`, `completedAt: null`, `errorPhase: null`, `errorReason: null` before the group's first subagent is dispatched.

#### Scenario: Initial state on dispatch

- **WHEN** a group is created with two packages and the changelog phase is about to start
- **THEN** the group's `_meta.json` exists with `phase: "pending"`, `status: "pending"`, `packages` populated from the scan output, and `startedAt` set to the dispatch timestamp

#### Scenario: Final state on success

- **WHEN** the group's research subagent finishes without errors
- **THEN** `_meta.json` has `phase: "done"`, `status: "ok"`, `completedAt` set to an ISO 8601 timestamp, `errorPhase: null`, `errorReason: null`

#### Scenario: Final state on failure

- **WHEN** the changelogs phase fails for the group with reason `rate limited by GitHub`
- **THEN** `_meta.json` has `phase: "changelogs"`, `status: "error"`, `errorPhase: "changelogs"`, `errorReason: "rate limited by GitHub"`, `completedAt` set

### Requirement: Field naming conventions

The skill SHALL use a fixed vocabulary for persistent JSON fields.

The canonical fields for per-group `_meta.json.packages[]` items are: `name`, `from`, `to`, `location`, `sourceFile`. The global `scan.json` retains the upstream `experiments:scan-npm-updates` vocabulary (`currentVersion`, `targetVersion`); the two artifacts SHALL NOT be unified.

#### Scenario: Canonical fields written

- **WHEN** the skill initializes a group's `_meta.json`
- **THEN** every package record contains exactly the keys `name`, `from`, `to`, `location`, `sourceFile` and SHALL NOT contain `manifest`, `path`, `file`, `currentVersion`, or `targetVersion`

### Requirement: Non-canonical field names are malformed

Implementations SHALL NOT silently accept synonyms or aliases of the persistent JSON fields; encountering a non-canonical field name (e.g. `manifest` in place of `sourceFile`) SHALL cause the record to be treated as malformed.

#### Scenario: Aliased field rejected on read

- **WHEN** a downstream consumer reads a `_meta.json` whose package record contains `manifest` instead of `sourceFile`
- **THEN** the consumer SHALL classify the record as malformed and SHALL NOT silently treat `manifest` as `sourceFile`

### Requirement: Phase 1 — batched parallel changelog fetch

When the workflow's phase transitions to `changelogs`, the skill SHALL dispatch subagents in **sequential batches** of size `maxConcurrent` (default `5`, range `[1, 10]`). Within a batch, all subagents SHALL be dispatched in a single dispatch step (parallel). Batches themselves SHALL be sequential — batch N+1 SHALL NOT start before every subagent in batch N has returned.

#### Scenario: Seven groups in two batches

- **WHEN** there are 7 groups and `maxConcurrent` is `5`
- **THEN** the first batch dispatches 5 subagents in a single dispatch step
- **AND** the second batch starts only after all 5 have returned

### Requirement: The batch size is a hard limit

A single batch is allowed only when `groups.length <= maxConcurrent`; otherwise the skill SHALL split groups into sequential batches of at most `maxConcurrent`. The skill SHALL NOT exceed `maxConcurrent` in any batch — the cap is a hard limit, not a hint, and SHALL NOT be inflated to fit a larger group count into one dispatch. The skill SHALL surface a one-line progress message after each batch completes.

#### Scenario: More groups than the cap

- **WHEN** there are 6 groups and `maxConcurrent` is `5`
- **THEN** the groups are split into sequential batches of at most 5, and never into one dispatch of 6

### Requirement: Changelog fetch steps of a subagent

In phase 1, each subagent SHALL:

1. Read its group's `_meta.json` to determine the package set.
2. For each package, invoke the `fetch-changelog` plugin executable once with the package name and version range `<from>..<to>`. The executable preserves the `experiments:npm-changelog` cache contract and either writes cache entries or records a structured per-package error; it SHALL NOT be replaced by a prose fetch procedure.

#### Scenario: One invocation per package

- **WHEN** a group has three packages
- **THEN** the subagent invokes the `fetch-changelog` executable once for each, with its name and version range

### Requirement: Changelog output and per-package failure

After invoking `fetch-changelog` for a package, the subagent SHALL:

1. Write the executable's output to `groups/<groupId>/changelogs/<package-basename>/` (preserving the cache structure).
2. On per-package failure, record the error inline within `changelogs/<package-basename>/error.txt` and continue to the next package.

#### Scenario: Per-package failure does not abort the group

- **WHEN** a group has packages `[A, B, C]` and the `fetch-changelog` executable for `B` fails with HTTP 429
- **THEN** the subagent records the error for `B` in its changelogs subdir, fetches `A` and `C` successfully, and proceeds to phase 2 for `[A, C]`

### Requirement: Group state after the changelog fetch

The subagent SHALL, after all packages have been attempted, update its group's `_meta.json` to `phase: "research"` and proceed to phase 2 if at least one package succeeded; otherwise set `status: "error"`, `errorPhase: "changelogs"`, `errorReason: "<aggregated reasons>"`, `completedAt: <now>`, and exit.

#### Scenario: Every package failed

- **WHEN** no package of the group succeeded
- **THEN** the group's `_meta.json` gets `status: "error"`, `errorPhase: "changelogs"`, the aggregated reasons and `completedAt`, and the subagent exits

### Requirement: Groups in a batch do not wait for each other

Within a batch, the skill SHALL NOT block phase 2 of group A on phase 1 of group B; each group's two phases run sequentially within the group, but groups within the same batch run in parallel.

#### Scenario: Slow group in a batch

- **WHEN** group A has finished phase 1 with at least one package fetched and group B of the same batch has not
- **THEN** group A starts its phase 2

### Requirement: Subagent dispatch prompt template

Each subagent dispatched in phase 1+2 SHALL receive a prompt that explicitly enforces non-termination across two failure modes observed in dry-runs: (a) returning the `fetch-changelog` executable's structured summary as the agent's final answer, and (b) returning the first per-package failure (notably `no_changelog_source` for `@types/*`) as the agent's final answer.

The skill SHALL NOT dispatch a subagent with a looser prompt; substitution is a spec violation.

#### Scenario: First failure is not the final answer

- **WHEN** the first package of a group fails with `no_changelog_source`
- **THEN** the prompt enforces that the subagent continues instead of returning that failure as its final answer

### Requirement: Mandatory contents of the dispatch prompt

The dispatch prompt SHALL include, at minimum: numbered execution steps; an explicit rule that the `fetch-changelog` executable's output is INTERMEDIATE data and the subagent MUST NOT terminate after invoking it; explicit handling for `no_changelog_source` (write `error.txt`, continue).

#### Scenario: Executable output is intermediate

- **WHEN** a subagent invokes the `fetch-changelog` executable and receives a success summary
- **THEN** the dispatch prompt mandates the subagent treat that summary as intermediate and continue to the next package, ultimately writing `research.md` and updating `_meta.json` before returning

### Requirement: Final response and closing reminder of the dispatch prompt

The dispatch prompt SHALL also include a required final-response format `<groupId>: ok — <fetched>/<total> changelogs; <researched> researched.`; and a closing reminder that the task is incomplete if `research.md` is missing in the success path or `_meta.json` is not updated.

#### Scenario: Final response line

- **WHEN** a subagent has finished its group
- **THEN** its final response has the format `<groupId>: ok — <fetched>/<total> changelogs; <researched> researched.`

### Requirement: Prior-knowledge block in the dispatch prompt

When the `priorKnowledge` input is present, the prompt for a group SHALL additionally carry, after the mandatory contract of the dispatch prompt, a block headed `## Prior knowledge (not verified for this project)` holding one directive line per `hits[]` entry whose `groupId` is that group's and one line per `related[]` entry in that group. A group with no hit and no related entry SHALL NOT receive the block.

#### Scenario: Absent priorKnowledge leaves the prompt untouched

- **WHEN** the workflow dispatches phase-1+2 subagents and `priorKnowledge` is absent
- **THEN** no prompt contains a `## Prior knowledge (not verified for this project)` block
- **AND** every prompt is byte-for-byte the prompt dispatched before this capability existed

### Requirement: Directive lines of the prior-knowledge block

The directive lines of the prior-knowledge block SHALL follow these four class forms, with two mutually exclusive `OVERLAP` renderings. The first `OVERLAP` line applies when `delta` is non-null and the second when it is `null`:

```text
- <pkg> <from → to>: EXACT — after fetching its changelog, do not research it. Copy the `### Universal` section of <hubPath> under heading `## <pkg> (<from → to>)` verbatim, first line `source: prior-run <runId>`. [single-project: then write the `(this project)` sections by checking each copied finding against this codebase.]
- <pkg> <from → to>: OVERLAP with <priorFrom → priorTo> — research only <delta>; read <hubPath> section `<anchor>` first and do not repeat its findings.
- <pkg> <from → to>: OVERLAP with <priorFrom → priorTo> — the prior range covers this range; read <hubPath> section `<anchor>` first, research nothing beyond it, and do not repeat its findings.
- <pkg> <from → to>: PRIOR run <priorFrom → priorTo> — its findings do not carry over. Read only `### Applied` under <anchor> for how earlier projects handled this package.
- <pkg>: RELATED — sibling hubs in bucket <bucketKey>: <paths>. Context only.
```

`PRIOR` directives SHALL point the subagent at the hub's `### Applied` section only and SHALL NOT hand it the hub's findings.

#### Scenario: Exact hit becomes a copy directive

- **WHEN** `priorKnowledge` carries an `exact` hit for `@nx/js 23.0.2 → 23.1.0` in group `nx-1`
- **THEN** the `nx-1` prompt carries the `## Prior knowledge (not verified for this project)` block with an `EXACT` line naming the hit's `hubPath` and `runId`
- **AND** the line instructs the subagent to fetch the changelog, skip research, and copy the hub's `### Universal` section under `## @nx/js (23.0.2 → 23.1.0)` with first line `source: prior-run <runId>`
- **AND** persistence SHALL parse that verbatim section's bold universal labels as `Workarounds resolved (universal)` and `Improvements applicable (universal)` rather than treating the package as legacy
- **AND** in `single-project` mode it also instructs the subagent to write the `(this project)` sections by checking each copied finding against this codebase

#### Scenario: Overlap hit restricts research to the delta

- **WHEN** `priorKnowledge` carries an `overlap` hit whose `delta` is the sub-range not covered by the prior run
- **THEN** the group's prompt carries an `OVERLAP` line naming `<priorFrom → priorTo>`, the `delta` to research, and the hub section `<anchor>` to read first
- **AND** the line forbids repeating the prior section's findings

#### Scenario: Covering overlap has no delta to research

- **WHEN** `priorKnowledge` carries an `overlap` hit whose `delta` is `null` because the prior range covers the current range
- **THEN** the group's prompt carries the covering-range `OVERLAP` line naming `<priorFrom → priorTo>` and the hub section `<anchor>` to read first
- **AND** the line directs the subagent to research nothing beyond that section and does not render the word `null` as a research scope

### Requirement: The prior-knowledge block is unverified and leaves phase 1 unchanged

The heading of the prior-knowledge block SHALL carry the "not verified for this project" qualifier verbatim; the prompt SHALL NOT present prior findings as established for the current codebase. The block SHALL NOT alter phase 1: a package carrying an `EXACT` directive stays in its group and still fetches its changelog, so the bump set, the chronology and the per-package cache coverage are unchanged.

#### Scenario: Exact hit stays in its group

- **WHEN** a package carries an `EXACT` directive
- **THEN** the package stays in its group and its changelog is still fetched
- **AND** the block's heading carries the "not verified for this project" qualifier

---

### Requirement: Subagent dispatch hard-wall fallback

If every subagent in a single batch returns with `phase: "pending"` and `status: "pending"` (i.e. none even started — the dispatch itself was denied or rate-limited rather than the work failing), the skill SHALL classify the batch as **hard-walled**.

Per-package failures inside groups that DID start are NOT a hard wall and SHALL NOT trigger the hard-wall prompt.

#### Scenario: One group did start

- **WHEN** one subagent of a batch started and a package of its group failed
- **THEN** the batch is not a hard wall and the hard-wall prompt is not raised

### Requirement: When the hard-wall prompt is raised

When a batch is hard-walled in main-driven batched dispatch (the non-workflow fallback), the skill SHALL prompt the user once via `AskUserQuestion` before starting the next batch. When the fan-out runs as a background workflow (which cannot prompt mid-flight), the hard-wall condition SHALL be recorded and the same prompt SHALL be raised at the post-fan-out boundary, before synthesis.

#### Scenario: Hard wall fires prompt

- **WHEN** every subagent in batch 1 of 3 returns with `phase: "pending"`, `status: "pending"` under main-driven dispatch
- **THEN** the workflow fires the hard-wall prompt before starting batch 2

#### Scenario: Hard wall under background workflow defers to the boundary

- **WHEN** a batch hard-walls while the fan-out runs as a background workflow
- **THEN** the hard-wall condition is recorded and the prompt is raised after the fan-out returns, before synthesis

### Requirement: Options of the hard-wall prompt

The hard-wall prompt SHALL offer exactly three options: `retry-current-batch` (re-dispatch this batch only), `degrade-to-direct-synthesis` (abandon subagent dispatch for the remaining un-dispatched batches; the synthesizer teammate builds the dossier from the changelog cache under `~/.claude/changelogs/` alone — the main conversation still does not ingest changelog or research bodies), and `abort` (exit cleanly, plan dir preserved). The skill SHALL NOT auto-retry a hard-walled batch.

#### Scenario: Hard-walled batch waits for the user

- **WHEN** a batch is hard-walled
- **THEN** the prompt offers exactly `retry-current-batch`, `degrade-to-direct-synthesis` and `abort`
- **AND** the batch is not re-dispatched unless the user selects `retry-current-batch`

### Requirement: Banner of the degraded dossier

When `degrade-to-direct-synthesis` is selected, the resulting `dossier.md` SHALL include a one-line banner identifying which `groupIds` were not dispatched and noting that research was consolidated from the cache.

#### Scenario: Degrade-to-direct-synthesis banner

- **WHEN** the user selects `degrade-to-direct-synthesis` after batch 2 of 4 hard-walls
- **THEN** the resulting `dossier.md` contains a banner naming the un-dispatched batch-3 and batch-4 group ids and stating research was consolidated from the cache

### Requirement: Phase 2 — parallel codebase research

For each group whose phase advanced to `research`, the subagent SHALL:

- Produce `groups/<groupId>/research.md` containing, per package that fetched successfully, a `## <package> (<from> → <to>)` heading followed, in `single-project` mode, by these four `###` sections in this exact order:
   - `### Workarounds resolved (universal)`
   - `### Workarounds resolved (this project)`
   - `### Improvements applicable (universal)`
   - `### Improvements applicable (this project)`

#### Scenario: Research output structure

- **WHEN** a group with packages `[react, react-dom]` finishes phase 2 successfully in `single-project` mode
- **THEN** `groups/<id>/research.md` exists and contains, for each of `react` and `react-dom`, the headings `### Workarounds resolved (universal)`, `### Workarounds resolved (this project)`, `### Improvements applicable (universal)`, and `### Improvements applicable (this project)` in that order

### Requirement: First and last steps of phase 2

In phase 2, the subagent SHALL read before it writes `research.md`, and update the group after it:

1. Read every changelog written in phase 1 plus the codebase context available to it (file enumeration, recent edits, framework patterns).
2. After writing `research.md`, update the group's `_meta.json` to `phase: "done"`, `status: "ok"`, `completedAt: <now>`.

#### Scenario: Group finished

- **WHEN** the subagent has written `research.md`
- **THEN** the group's `_meta.json` gets `phase: "done"`, `status: "ok"` and `completedAt`

### Requirement: Universal sections of research.md

In `single-project` mode, the `(universal)` sections of `research.md` SHALL hold:

- `### Workarounds resolved (universal)` — bug fixes the new version resolves, described independently of any codebase. Bullets SHALL NOT carry file globs, directory hints, or project paths.
- `### Improvements applicable (universal)` — new APIs, behaviors, or features the version introduces, described independently of any codebase. Bullets SHALL NOT carry file globs, directory hints, or project paths.

#### Scenario: Universal bullet names no path

- **WHEN** a bullet is written under a `(universal)` heading in `single-project` mode
- **THEN** it is described independently of any codebase, with no file glob, directory hint or project path

### Requirement: Project sections of research.md

The `(this project)` sections of `research.md` SHALL hold:

- `### Workarounds resolved (this project)` — the subset of the universal fixes that touches this codebase. Each bullet SHALL include a brief justification and one or more file globs or directory hints.
- `### Improvements applicable (this project)` — the subset this codebase could adopt, cross-referenced against its patterns. Each bullet SHALL include a brief justification and one or more file globs or directory hints.

#### Scenario: Project bullet is justified

- **WHEN** a bullet is written under a `(this project)` heading
- **THEN** it includes a brief justification and one or more file globs or directory hints

### Requirement: Effort target and mode of the research headings

The effort target of phase 2 SHALL be ~20% of the subagent's allocated work across the two `Workarounds resolved` sections, ~80% across the two `Improvements applicable` sections — unchanged by the split. The four-heading contract of `research.md` is the `single-project` contract; in `cross-project` mode `research.md` keeps the `(universal)` headings only, per "Cross-project research from the changelog only", because per-project applicability lives in each project's `changeset.md`.

#### Scenario: Cross-project headings

- **WHEN** `mode` is `cross-project`
- **THEN** `research.md` keeps the `(universal)` headings only

### Requirement: Research is opportunity-level and never omits a heading

In phase 2, the subagent SHALL NOT propose code changes, line numbers, or diff sketches. Output is opportunity-level only. If a package has no findings under one of the four headings, the subagent SHALL still write a sentinel line `_no findings_` under that heading rather than omitting the heading.

#### Scenario: No findings sentinel

- **WHEN** the subagent finds no applicable improvements for a package in this codebase
- **THEN** the package's `### Improvements applicable (this project)` section in `research.md` contains the literal line `_no findings_`
- **AND** every other one of the package's four headings that has no findings carries the same sentinel rather than being omitted

#### Scenario: No code suggestions

- **WHEN** the subagent identifies an opportunity to adopt a new API
- **THEN** the corresponding bullet under `### Improvements applicable (this project)` describes the area (file globs or directory hints) and the justification, and SHALL NOT contain code blocks, line numbers, or diff sketches
- **AND** the matching bullet under `### Improvements applicable (universal)` describes what the version introduces without naming any path

### Requirement: An exact-hit package is not researched again

When the dispatch prompt carried an `EXACT` directive for a package (see "Directive lines of the prior-knowledge block"), the subagent SHALL NOT research that package: the copied `### Universal` section of the named hub supplies the package's `(universal)` sections verbatim, the first line under the package heading SHALL be `source: prior-run <runId>`, and only the `(this project)` sections SHALL be freshly authored by checking each copied finding against this codebase.

#### Scenario: Exact-hit package carries the copied prior section

- **WHEN** the dispatch prompt carried an `EXACT` directive for `@nx/js 23.0.2 → 23.1.0`
- **THEN** `research.md` opens that package with `## @nx/js (23.0.2 → 23.1.0)` whose first line is `source: prior-run <runId>`
- **AND** the `(universal)` sections are the hub's `### Universal` content copied verbatim, with no fresh research performed for that package
- **AND** in `single-project` mode the `(this project)` sections are still authored by checking each copied finding against this codebase

### Requirement: Unrecoverable error in phase 2

If the subagent encounters an unrecoverable error during phase 2, it SHALL update the group's `_meta.json` to `phase: "research"`, `status: "error"`, `errorPhase: "research"`, `errorReason: "<message>"`, `completedAt: <now>`, and exit without writing `research.md`.

#### Scenario: Research-phase error preserves changelog work

- **WHEN** phase 2 errors out for a group whose phase 1 succeeded
- **THEN** `groups/<id>/changelogs/` is preserved on disk, `_meta.json` is set to `phase: "research"`, `status: "error"`, `errorPhase: "research"`, and `research.md` is not written

---

### Requirement: Phase 3 — integrity verification (mandatory gate)

Phase 3 is a **mandatory gate**: the global `_meta.json.phase` SHALL NOT advance to `"synthesis"` without phase 3 completing first. Skipping phase 3 — even when the workflow believes all groups succeeded — is a spec violation.

If every group is `healthy`, the skill SHALL set the global `_meta.json.phase` to `"synthesis"` and advance to phase 4 silently.

#### Scenario: Phase advances to integrity before synthesis

- **WHEN** every batch of phase 1+2 has returned and all groups are healthy
- **THEN** the global `_meta.json.phase` is set to `"integrity"` first, then to `"synthesis"`, never directly from `"changelogs"` to `"synthesis"`

#### Scenario: All groups healthy proceeds to synthesis

- **WHEN** every group has `phase: "done"` and `status: "ok"`
- **THEN** no integrity prompt is shown and the workflow advances to phase 4 after setting phase to `"integrity"` then `"synthesis"`

### Requirement: Integrity walk over the groups

After every batch of phase 1+2 has returned (or after `degrade-to-direct-synthesis` was selected from the hard-wall prompt), the skill SHALL:

1. Set the global `_meta.json.phase` to `"integrity"`.
2. Enumerate every `groupId` listed in the global `_meta.json.groupIds`.
3. For each `groupId`, read `groups/<groupId>/_meta.json` from disk and classify it.
4. Classification SHALL be done by reading from disk, not from in-memory state — disk is the source of truth.

#### Scenario: Disk contradicts memory

- **WHEN** a group is remembered as done and its `_meta.json` on disk has `status: "error"`
- **THEN** the group is classified **failed**

### Requirement: Integrity classes of a group

The integrity walk SHALL classify each group from its `groups/<groupId>/_meta.json` as:

- **healthy** if the file exists AND `phase: "done"` AND `status: "ok"`.
- **failed** if the file exists AND (`status: "error"` OR `phase !== "done"`).
- **missing** if the file does not exist on disk.

#### Scenario: One group of each class

- **WHEN** one group has `phase: "done"` and `status: "ok"`, another has `status: "error"`, and a third, which was dispatched, has no `_meta.json` on disk
- **THEN** they are classified **healthy**, **failed** and **missing**

### Requirement: Integrity prompt

If at least one group is `failed` or `missing`, the user SHALL be prompted via `AskUserQuestion` with these options:

- `retry-failed` — re-dispatch only the non-healthy groups (phase 1 + phase 2 from scratch for each), respecting `maxConcurrent` batching.
- `continue-without` — proceed to phase 4 using only the healthy groups; non-healthy groups SHALL be documented in the resulting `dossier.md`.
- `abort` — exit cleanly. The plan dir is preserved.

#### Scenario: Continue-without documents skipped groups

- **WHEN** the user selects `continue-without` with one failed group `vitest-1`
- **THEN** the eventual `dossier.md` contains a `## Skipped or unavailable` section listing `vitest-1` and its `errorReason`

### Requirement: Non-healthy groups are neither skipped nor retried silently

When at least one group is `failed` or `missing`, the integrity prompt is mandatory — the skill SHALL NOT silently continue. The skill SHALL NOT auto-retry non-healthy groups.

#### Scenario: One failed group

- **WHEN** one group is `failed` and the rest are `healthy`
- **THEN** the user is prompted, and the skill neither continues nor retries the group before the user chooses

### Requirement: Expected-missing groups in the degraded path

In the degraded path (after `degrade-to-direct-synthesis`), groups in batches that were never dispatched SHALL be classified `expected-missing` (a path-only fourth class) and SHALL be documented in `dossier.md`'s `## Skipped or unavailable` section without firing the integrity prompt for them; legitimately failed or missing groups still trigger the prompt as usual.

#### Scenario: Expected-missing groups in degraded path

- **WHEN** the user selected `degrade-to-direct-synthesis` and 8 of 20 groups were never dispatched
- **THEN** the integrity walk classifies those 8 as `expected-missing`, does NOT fire the prompt for them, and the resulting `dossier.md` lists them under `## Skipped or unavailable`

### Requirement: Phase 4 — dossier synthesis by teammate

When all groups are healthy or the user chose `continue-without`, a named synthesizer teammate SHALL produce `dossier.md` at the plan-dir root. The main conversation SHALL NOT read the groups' `research.md` files or changelog bodies to produce or review the dossier — it handles paths and digests only. The single documented exception is the synthesizer terminal-failure fallback.

#### Scenario: Dossier authored by the teammate, not the main

- **WHEN** phase 3 completes successfully or the user chose `continue-without`
- **THEN** `dossier.md` is authored by the named synthesizer teammate
- **AND** the main conversation does not read `research.md` files or changelog bodies

### Requirement: Structure of the single-project dossier

In `single-project` mode at `level ∈ {patch, minor}`, `dossier.md` SHALL begin with an `H1` titled `Deep-<level> dossier: <slug>` followed by the five `H2` sections `Improvements (applicable to this codebase)`, `Workarounds resolved`, `Skipped or unavailable`, `<Level> bump set`, `Changelogs` in this fixed order, plus the optional `## Prior runs` in that position — immediately after `## Skipped or unavailable` and immediately before the bump set.

#### Scenario: Dossier structure is fixed

- **WHEN** `dossier.md` is written for a `patch` run that received no `priorKnowledge` hit
- **THEN** it contains exactly the five H2 section headings `Improvements (applicable to this codebase)`, `Workarounds resolved`, `Skipped or unavailable`, `Patch bump set`, `Changelogs` in that order
- **AND** it contains no `## Prior runs` heading and no sentinel standing in for one
- **AND** the layer-1 compliance script accepts the file

### Requirement: Bump-set heading of the dossier

In `single-project` mode, the bump-set heading SHALL be the title-cased level followed by ` bump set` — interpolated from the `level` input (it SHALL NOT be hardcoded to `Patch`).

#### Scenario: Bump-set heading is level-derived

- **WHEN** `dossier.md` is written for a `minor` run
- **THEN** the bump-set heading reads `## Minor bump set` (not `## Patch bump set`)

### Requirement: Dossier changes by level and mode

Two deltas SHALL modify the single-project dossier baseline: for `level ∈ {major, engines}` a sixth H2 — `## Breaking changes & migration` — is prepended before `Improvements` (see the level-specific requirements); in `cross-project` mode the H1, the `Improvements` heading variant, and the `Cross-project bump set` heading follow the "Cross-project `dossier.md` template" requirement.

#### Scenario: Major dossier

- **WHEN** `dossier.md` is written with `level: "major"`
- **THEN** `## Breaking changes & migration` is prepended before `Improvements`

### Requirement: Prior runs section of the dossier

`## Prior runs` SHALL be written only when the `priorKnowledge` input carries at least one hit of class `exact`, `overlap`, or `prior`; with no such hit the section SHALL be omitted entirely — no heading and no sentinel line. When written it SHALL contain one `-` bullet per such hit, in the form `- <pkg> <from → to> — <class> hit from [[runs/<runId>]] (<level>, <mode>, <createdAt>)`. `related` entries SHALL NOT produce bullets.

#### Scenario: Prior runs present

- **WHEN** `dossier.md` is written for a `patch` run whose `priorKnowledge` carries one `exact` hit, one `prior` hit, and two `related` entries
- **THEN** a `## Prior runs` H2 sits immediately after `## Skipped or unavailable` and immediately before `## Patch bump set`
- **AND** it holds exactly two bullets, one per hit, each of the form `- <pkg> <from → to> — <class> hit from [[runs/<runId>]] (<level>, <mode>, <createdAt>)`
- **AND** the `related` entries produce no bullet
- **AND** the layer-1 compliance script accepts the section in that position

### Requirement: Position of the prior runs section

The position of the `## Prior runs` section SHALL be the same at every level, before the mode's bump set and after `## Skipped or unavailable`, independently of the level-specific `## Breaking changes & migration` section. The layer-1 compliance script (`check-dossier.mjs`) SHALL accept that section as optional in exactly that position, SHALL NOT require it, and SHALL treat it as a structure violation anywhere else.

#### Scenario: Section out of place

- **WHEN** `## Prior runs` sits after the bump set
- **THEN** `check-dossier.mjs` treats it as a structure violation

### Requirement: Sources of the dossier sections

The synthesizer teammate SHALL populate the non-chronology sections by reading the healthy groups' `research.md` files plus the mode's scan artifacts — `scan.json` in `single-project` mode; `scan-by-project.json` and `cross-project-plan.json` in `cross-project` mode (which has no `scan.json`).

#### Scenario: Cross-project sources

- **WHEN** the dossier is written in `cross-project` mode
- **THEN** the teammate reads the healthy groups' `research.md` files, `scan-by-project.json` and `cross-project-plan.json`

### Requirement: The bump-set section lists every update

The bump-set section SHALL list every update from the mode's scan artifacts regardless of group health — in `single-project` mode as a markdown table with columns `package | current → target | location`; in `cross-project` mode per the "Cross-project `dossier.md` template" requirement.

#### Scenario: Bump set always present

- **WHEN** the scan returned 12 updates and 2 groups were skipped via `continue-without`
- **THEN** the `<Level> bump set` table contains all 12 updates regardless of which groups were skipped

### Requirement: The teammate does not re-type changelog bodies

The `Changelogs` section SHALL be the output of the deterministic chronology script (see "Changelog chronology section in dossier.md"); the teammate links or embeds that output and SHALL NOT re-type changelog bodies.

#### Scenario: Changelogs section written

- **WHEN** the teammate writes the `Changelogs` section
- **THEN** it links or embeds the output of the chronology script

### Requirement: Compliance check before the dossier is surfaced

Before the dossier is surfaced to the user, the two-layer compliance check defined by the experiments-plugin "Dossier synthesis by teammate with two-layer compliance check" requirement SHALL run (repair loop capped at 3 rounds, residual violations escalated into the user gate).

#### Scenario: Violations after the third round

- **WHEN** violations remain after 3 repair rounds
- **THEN** they are escalated into the user gate

### Requirement: Universal-section violations are repaired at the source

A single-project universal-section purity violation SHALL name the offending `research.md`, package, and heading. The repair round SHALL move the offending content into the matching `(this project)` section in that `research.md`, then refresh affected dossier content before both compliance layers run again; repairing `dossier.md` alone is insufficient.

#### Scenario: Universal-section violation is repaired at its source

- **WHEN** layer 2 finds a project path, file glob, or `Justification:` line under a single-project `(universal)` heading
- **THEN** the repair round moves the offending content to the matching `(this project)` heading in the named `research.md`
- **AND** refreshes affected `dossier.md` content from the repaired research
- **AND** both compliance layers run again

### Requirement: Synthesizer terminal-failure fallback

If the synthesizer teammate terminates abnormally (e.g., an API failure) before completing `dossier.md`, the skill SHALL tear it down and re-dispatch a fresh synthesizer exactly once. On a second consecutive terminal failure the skill SHALL degrade to **direct synthesis**: the main agent authors the dossier from the healthy groups' `research.md` files and the script-assembled chronology (appended verbatim, never re-typed).

#### Scenario: Synthesizer dies twice → direct synthesis with both layers

- **WHEN** the synthesizer teammate terminates abnormally before writing `dossier.md` and its one re-dispatch also terminates abnormally
- **THEN** the main agent authors the dossier directly from the on-disk `research.md` files + script-assembled chronology, with a one-line fallback banner
- **AND** both compliance layers still run before the dossier is surfaced

### Requirement: Compliance and recovery on the direct-synthesis path

Both compliance layers SHALL remain mandatory on the direct-synthesis path of the synthesizer terminal-failure fallback — the layer-2 fresh-eyes subagent is the independence backstop once author independence is lost — and the degraded dossier SHALL carry a one-line banner noting the fallback. Every input needed for recovery already lives on disk (per-group `research.md`, `chronology.md`, scan artifacts); no phase SHALL be re-run.

#### Scenario: Degraded dossier

- **WHEN** the main agent has authored the dossier after the second terminal failure
- **THEN** both compliance layers run and the dossier carries the one-line fallback banner

### Requirement: Context diet on the direct-synthesis path

Direct synthesis in the synthesizer terminal-failure fallback is the bounded, documented exception to the main-context diet rule: on this path the main agent MAY read only the healthy groups' `research.md` files, SHALL append `chronology.md` via a mechanical file-level append (never loading changelog bodies into context), and SHALL NOT read `changelogs/` or the `~/.claude/changelogs/` cache; the digest surfaced to the user keeps its bounded size.

#### Scenario: Chronology appended

- **WHEN** the main agent adds `chronology.md` to the dossier
- **THEN** it uses a mechanical file-level append and loads no changelog body into context

### Requirement: Phase value around synthesis

The skill SHALL update the global `_meta.json.phase` to `"synthesis"` before dispatching the synthesizer teammate. The skill SHALL NOT set `_meta.json.phase` to `"executing"` or `"done"`; advancing past `"synthesis"` is consumer-owned (the calling command sets these phases when applying begins or completes).

#### Scenario: Phase set to synthesis before dispatch

- **WHEN** the workflow advances past the integrity gate
- **THEN** the global `_meta.json.phase` is set to `"synthesis"` before the synthesizer teammate is dispatched

---

### Requirement: Cleanup is opt-in at flow end

At the end of the workflow (after a successful execution step, after `cancel`, or after `abort`), the skill SHALL prompt via `AskUserQuestion` with options `delete-plan` (recursive removal of the plan directory) and `keep-plan` (leave it for inspection). The skill SHALL NOT delete the plan directory without explicit `delete-plan` selection.

#### Scenario: Delete on confirmation

- **WHEN** the user selects `delete-plan` at flow end
- **THEN** the plan directory and all of its contents are recursively removed

#### Scenario: Keep on choice

- **WHEN** the user selects `keep-plan`
- **THEN** the plan directory remains on disk and will only be removed by a future stale-cleanup prompt

### Requirement: The workflow writes only plans and changelogs

The workflow itself SHALL NOT write anywhere outside `~/.claude/experiments/plans/` and `~/.claude/changelogs/`. Persisting to the knowledge root is the consumer's step, not the workflow's, and the presence of `priorKnowledge` SHALL NOT grant the workflow any write path to it.

#### Scenario: No write path to the knowledge root

- **WHEN** the workflow runs with `priorKnowledge` present
- **THEN** it writes nothing under the knowledge root

### Requirement: Knowledge is persisted before the cleanup prompt

When the consumer persisted the run into the knowledge base (via the `persist-run-knowledge` skill), it SHALL have done so **before** the cleanup prompt is raised, so `delete-plan` never destroys knowledge that is not already persisted outside the plan directory. The prompt's position at flow end is therefore unchanged and its options keep their meaning.

#### Scenario: Persistence precedes the cleanup prompt

- **WHEN** the consumer persisted the run via `persist-run-knowledge` and the user then selects `delete-plan`
- **THEN** the run's knowledge is already outside the plan directory and survives the removal
- **AND** the workflow itself wrote nothing outside `~/.claude/experiments/plans/` and `~/.claude/changelogs/` during the run

---

### Requirement: Cross-project subagent prompt template (mandatory)

When `mode === "cross-project"`, the workflow SHALL dispatch every phase-1+2 subagent with a prompt that:

1. **Omits** the `Codebase root: <CWD>` line present in single-project mode.
2. **Replaces** the phase-2 instructions with the cross-project contract.
3. **Preserves** the rest of the mandatory contract from single-project mode.
4. **Appends**, when the `priorKnowledge` input is present, the same `## Prior knowledge (not verified for this project)` block.

#### Scenario: Cross-project subagent fetches via the executable

- **WHEN** the workflow dispatches a phase-1 subagent in cross-project mode
- **THEN** the subagent prompt SHALL NOT contain a `Codebase root:` line
- **AND** the prompt instructs the subagent to invoke the `fetch-changelog` executable per package

### Requirement: No cross-project dispatch without its prompt template

The workflow SHALL NOT dispatch a cross-project subagent without the cross-project prompt template. Substituting a looser prompt is a spec violation.

#### Scenario: Looser prompt

- **WHEN** a cross-project subagent is about to be dispatched with a looser prompt
- **THEN** the workflow does not dispatch it

### Requirement: Cross-project research from the changelog only

The cross-project contract of phase 2 SHALL be:

- Subagents SHALL NOT use `Read` / `Glob` / `Grep` on any project source file. Findings are derived solely from the changelog.
- Subagents SHALL produce `research.md` with `### Workarounds resolved (universal)` and `### Improvements applicable (universal)` headings per package.

#### Scenario: Cross-project research file

- **WHEN** a cross-project subagent researches a package
- **THEN** it reads no project source file and writes the two `(universal)` headings for that package

### Requirement: Findings of a cross-project subagent

In `cross-project` mode, each finding SHALL contain a universal description of what the version fixes or introduces, plus an optional `Hint:` line carrying abstract context — file globs by convention (`apps/**/use*.ts`), framework names (`React`, `Hono server-mode`), idiomatic patterns (`hooks pattern`, `Server Components`). The `Hint:` line SHALL NOT name specific project paths.

#### Scenario: Hint names no project path

- **WHEN** a cross-project finding carries a `Hint:` line
- **THEN** the line holds abstract context and no specific project path

### Requirement: Single-project contract kept in the cross-project prompt

The cross-project prompt SHALL keep:

- Steps 1–4 (read `_meta.json`, invoke the `fetch-changelog` executable per package, write `error.txt` on per-package failure, do not terminate after the executable returns).
- Steps 7–8 (advance `_meta.json` to `phase: "done"` / `status: "ok"` after writing `research.md`, or to `phase: "changelogs"` / `status: "error"` on every-package failure).
- The final-line response format (`<groupId>: ok — <fetched>/<total> changelogs; <researched> researched.`).

#### Scenario: Every package failed

- **WHEN** every package of a cross-project group fails
- **THEN** the prompt has the subagent set `phase: "changelogs"` and `status: "error"` in `_meta.json`

### Requirement: Prior-knowledge block in the cross-project prompt

When `priorKnowledge` is present, the cross-project prompt SHALL carry the same `## Prior knowledge (not verified for this project)` block defined by the "Prior-knowledge block in the dispatch prompt" requirement — same heading, same four directive forms, same per-group scoping and same omission when a group has no hit and no related entry — but the `EXACT` line's bracketed `[single-project: …]` clause is dropped, because cross-project `research.md` has no `(this project)` sections.

#### Scenario: Group without a hit

- **WHEN** a cross-project group has no hit and no related entry
- **THEN** its prompt has no `## Prior knowledge (not verified for this project)` block

### Requirement: Directives in cross-project mode

In cross-project mode an `EXACT` hit SHALL therefore yield the copied `### Universal` section under `## <pkg> (<from → to>)` with first line `source: prior-run <runId>` and nothing else for that package. `OVERLAP`, `PRIOR`, and `RELATED` lines are worded identically to single-project mode.

#### Scenario: Cross-project exact directive copies the universal section only

- **WHEN** the workflow dispatches a cross-project subagent for a group carrying an `exact` hit and `priorKnowledge` is present
- **THEN** the prompt carries the `## Prior knowledge (not verified for this project)` block with an `EXACT` line that omits the `[single-project: …]` clause
- **AND** the resulting `research.md` carries the copied `### Universal` content under `## <pkg> (<from → to>)` with first line `source: prior-run <runId>`, and no `(this project)` section
- **AND** persistence SHALL parse that verbatim section's bold universal labels as the two universal subsections rather than treating the package as legacy

---

### Requirement: Cross-project plan-dir layout

When `mode === "cross-project"`, the workflow SHALL write the following on-disk layout:

```text
~/.claude/experiments/plans/<slugOverride>-<level>-<unix-ts>[-N]/
├── _meta.json              # mode: "cross-project"
├── scan-by-project.json    # { [projectName]: ScanResult } — the per-project scans
├── cross-project-plan.json # the orchestrator's post-version-alignment aggregated plan
├── dossier.md              # cross-project dossier synthesized in phase 4
└── groups/
    └── <group-id>/
        ├── _meta.json
        ├── changelogs/
        └── research.md
```

For backward compatibility, the workflow SHALL NOT require `scan-by-project.json` and `cross-project-plan.json` to be present in single-project mode (those runs continue to write only `scan.json`).

#### Scenario: Cross-project plan-dir carries the dossier and both scan artifacts

- **WHEN** the workflow completes phase 4 in cross-project mode
- **THEN** `<plan-dir>/dossier.md` SHALL exist at the plan-dir root
- **AND** `scan-by-project.json` and `cross-project-plan.json` SHALL exist while `scan.json` SHALL NOT

### Requirement: scan-by-project.json replaces scan.json

The cross-project layout SHALL differ from the single-project layout in this:

- `scan-by-project.json` replaces `scan.json`. It is a JSON object mapping project name to `ScanResult` (verbatim per-project scan output).
- The orchestrator writes both `scan-by-project.json` and `cross-project-plan.json`; the workflow only requires them to exist if the workflow needs them for synthesis.

#### Scenario: Two projects scanned

- **WHEN** the orchestrator scanned the projects `api` and `web`
- **THEN** `scan-by-project.json` maps each of the two names to its verbatim `ScanResult`

### Requirement: cross-project-plan.json holds the aligned plan

The cross-project layout SHALL also differ from the single-project layout in this:

- `cross-project-plan.json` is new. It is a JSON object capturing the orchestrator's post-version-alignment `CrossProjectPlan` (deduplicated package list with per-occurrence projection: `projectName`, `currentVersion`, `targetVersion`, `location`, `sourceFile`, plus `proposedTarget` and the resolved conflict-policy outcome).

#### Scenario: Package in two projects

- **WHEN** the same package occurs in two projects
- **THEN** the plan lists the package once, with a projection of each occurrence

### Requirement: Cross-project `dossier.md` template

When `mode === "cross-project"`, phase 4 synthesis SHALL write `dossier.md` with the following exact structure (top-to-bottom):
- An H1 title and a descriptive line.

- The five H2 sections `Improvements (universal — applicability checked per project at apply time)`, `Workarounds resolved`, `Skipped or unavailable`, `Cross-project bump set`, `Changelogs`, in that order, plus the optional `## Prior runs` H2 in that position — after `Skipped or unavailable` and before `Cross-project bump set`.

#### Scenario: Cross-project dossier uses cross-project H1 and project-tagged bullets

- **WHEN** phase 4 completes in cross-project mode with `slug: "commander-deep-patch"`, `level: "patch"`, and three improvement bullets affecting different project subsets
- **THEN** `dossier.md` H1 reads `# Deep-patch dossier (cross-project): commander-deep-patch`
- **AND** the second line reads `Projects covered: <alphabetical comma-separated names>`
- **AND** each improvement bullet ends with `(group: <id>; affects projects: <names>)`

#### Scenario: Single-project dossier template unchanged in shape

- **WHEN** phase 4 completes in single-project mode
- **THEN** `dossier.md` follows the single-project template (H1 `Deep-<level> dossier: <slug>`, sections `Improvements (applicable to this codebase)`, `Workarounds resolved`, `Skipped or unavailable`, `<Level> bump set`, `Changelogs`)
- **AND** improvement bullets carry `(group: <groupId>)` without the `affects projects:` tag

### Requirement: Head of the cross-project dossier

The cross-project `dossier.md` SHALL start with:

- An H1 title formatted as `Deep-<level> dossier (cross-project): <slug>` (e.g. `# Deep-patch dossier (cross-project): commander-deep-patch`).
- A single descriptive line `Projects covered: <comma-separated project names from scan-by-project.json keys, alphabetical>`.

#### Scenario: Projects in alphabetical order

- **WHEN** the keys of `scan-by-project.json` are `web` and `api`
- **THEN** the line reads `Projects covered: api, web`

### Requirement: Improvement and workaround bullets of the cross-project dossier

Cross-project bullets SHALL have these forms:

- The `Improvements` section contains `-` bullets, each with the form `[<priority>] <package> — <opportunity>. Hint: <abstract hint or "none">. (group: <groupId>; affects projects: <comma-separated project names>)`.
- The `Workarounds resolved` section contains `-` bullets, each with the form `<package> — <bug fixed in this version>. Hint: <abstract hint or "none">. (group: <groupId>; affects projects: <comma-separated project names>)`.

#### Scenario: Bullet without a hint

- **WHEN** an improvement has no abstract hint
- **THEN** its bullet carries `Hint: none.`

### Requirement: Projects listed in a cross-project bullet

The `affects projects:` list per improvement / workaround bullet SHALL be derived from `scan-by-project.json` and `cross-project-plan.json`: for the bullet's package, list every project name whose `ScanResult.updates[]` includes the package.

#### Scenario: Package updated in one project of two

- **WHEN** only `api` has the package in its `ScanResult.updates[]`
- **THEN** the bullet lists `api` and not `web`

### Requirement: Skipped groups of the cross-project dossier

The `Skipped or unavailable` section contains `-` bullets, each with the form `<groupId> — <reason>.`. The `<reason>` cell in `Skipped or unavailable` SHALL follow the same rule as single-project: for `failed`/`missing` groups, copy `groups/<id>/_meta.json.errorReason` verbatim; for `expected-missing` groups (degraded path), use the constant string `research consolidated from cache (subagent dispatch limited)`.

#### Scenario: Group never dispatched

- **WHEN** a group is `expected-missing`
- **THEN** its reason is `research consolidated from cache (subagent dispatch limited)`

### Requirement: Prior runs section of the cross-project dossier

The optional `Prior runs` section SHALL follow the "Prior runs section of the dossier" requirement without variation: one bullet per `exact`/`overlap`/`prior` hit in the form `- <pkg> <from → to> — <class> hit from [[runs/<runId>]] (<level>, <mode>, <createdAt>)`, and the whole section omitted when there is no such hit.

#### Scenario: Cross-project prior runs sits before the bump set

- **WHEN** phase 4 completes in cross-project mode with two `overlap` hits in `priorKnowledge`
- **THEN** a `## Prior runs` H2 sits after `## Skipped or unavailable` and before `## Cross-project bump set`, holding one bullet per hit
- **AND** `## Changelogs` is still the final section
- **AND** with no `exact`/`overlap`/`prior` hit the section is absent altogether, with no sentinel line

### Requirement: Bump set of the cross-project dossier

The `Cross-project bump set` section SHALL contain a markdown table whose columns are exactly `package`, `proposed target`, `projects (locations)`. The `Cross-project bump set` table cell format: `<projectName> (<location>)`, with `;` separating projects and `,` separating multiple locations within the same project. Table rows sorted by `package` name (alphabetical, stable).

#### Scenario: Package in two projects

- **WHEN** `zod` is updated in `api` and in `web`
- **THEN** the table has one row for `zod`, whose cell lists both as `<projectName> (<location>)` separated by `;`

### Requirement: Changelogs section of the cross-project dossier

The `Changelogs` section is the final section and SHALL follow the "Changelog chronology section in dossier.md" requirement (cross-project variant: representative `from → to`, dedup by package).

#### Scenario: Changelogs is the final cross-project section

- **WHEN** phase 4 completes in cross-project mode
- **THEN** `dossier.md` ends with the `## Changelogs` section, after `## Cross-project bump set`

### Requirement: Empty sections of the cross-project dossier

Sections of the cross-project `dossier.md` with zero items SHALL still render with a single sentinel line: `_no improvements identified_`, `_no workarounds resolved_`, `_no skipped groups_`. The `Changelogs` section uses the per-package `_no changelog available_` sentinel defined in its own requirement. `Prior runs` is the one exception: it has no sentinel and is omitted entirely rather than rendered empty.

#### Scenario: No workaround

- **WHEN** no workaround was found
- **THEN** the `Workarounds resolved` section renders the single line `_no workarounds resolved_`

---

### Requirement: Phases 0, 1, 3, end-of-flow cleanup are mode-independent

The following workflow behaviors SHALL be identical across `single-project` and `cross-project` modes:

- Phase 0 stale-plan cleanup (basename regex, 10-day threshold, `delete-stale` / `keep-stale` / `cancel` prompt).
- Phase 1 batched dispatch (sequential batches of `maxConcurrent`, parallel within a batch).
- Phase 1 hard-wall fallback (`retry-current-batch` / `degrade-to-direct-synthesis` / `abort` prompt; degrade banner in `dossier.md`).

#### Scenario: Phase 1 hard-wall fallback works identically in cross-project mode

- **WHEN** a batch hard-walls in cross-project mode
- **THEN** the workflow raises the same `retry-current-batch` / `degrade-to-direct-synthesis` / `abort` prompt as single-project mode
- **AND** `degrade-to-direct-synthesis` results in the same banner prepended to `dossier.md` (with the cross-project H1)

### Requirement: Integrity gate, cleanup and group metadata are mode-independent

These behaviors SHALL also be identical across `single-project` and `cross-project` modes:

- Phase 3 mandatory integrity gate (disk-truth classification, `retry-failed` / `continue-without` / `abort` prompt).
- End-of-flow cleanup (`delete-plan` / `keep-plan` prompt).
- Per-group `_meta.json` schema (`groupId`, `packages`, `phase`, `status`, `startedAt`, `completedAt`, `errorPhase`, `errorReason`).
- Field naming conventions (`name`, `from`, `to`, `location`, `sourceFile`) for per-group meta.

#### Scenario: Failed group in cross-project mode

- **WHEN** a group is `failed` in cross-project mode
- **THEN** the integrity gate raises the same `retry-failed` / `continue-without` / `abort` prompt as in single-project mode

### Requirement: Cross-project mode adds no phase

The cross-project mode SHALL NOT introduce new phases or change phase transition order. The only mode-conditional differences are: subagent prompt template (this spec's earlier requirement), plan-dir layout (this spec's earlier requirement), `dossier.md` template (this spec's earlier requirement), and `_meta.json.mode` field (carried over from the modified global schema).

#### Scenario: Phase order of a cross-project run

- **WHEN** a run has `mode: "cross-project"`
- **THEN** its phases are those of a single-project run, in the same order

### Requirement: Changelog chronology section in dossier.md

The `## Changelogs` section of `dossier.md` SHALL be assembled by the deterministic chronology plugin executable reading changelog data already on disk — the per-group `changelogs/<package-basename>/` outputs written in phase 1 and the cache under `~/.claude/changelogs/<normalized-name>/`. No agent SHALL re-type or re-author changelog bodies into the section, and assembly SHALL NOT perform any network fetch.

#### Scenario: Assembled by script, not by an agent

- **WHEN** the `## Changelogs` section of `dossier.md` is produced
- **THEN** its content originates from the chronology script's cache read
- **AND** no agent re-types changelog bodies into it

### Requirement: One chronology block per package

The `## Changelogs` section SHALL contain one block per package in the bump set, ordered **alphabetically** by package name. Each block SHALL hold, in this order, a header, a links line and the changelog bodies.

#### Scenario: Packages alphabetical, versions ascending

- **WHEN** the bump set contains `zod (3.23.0 → 3.24.1)` and `axios (1.7.0 → 1.7.9)`, each with multiple intermediate versions
- **THEN** the `## Changelogs` section lists `axios` before `zod`
- **AND** within each package the `<details>` blocks run oldest version first to newest version last

### Requirement: Header of a chronology block

The header of a chronology block SHALL be `### <package> (<from> → <to>)`. In single-project mode `<from>`/`<to>` are the package's `currentVersion`/`targetVersion` from `scan.json`. In cross-project mode they are the representative `currentVersion` (the most-common current version across occurrences) and the `effectiveTarget` from `cross-project-plan.json`; the block SHALL NOT enumerate per-project version variations (the `Cross-project bump set` table is the source for those).

#### Scenario: Cross-project block uses representative versions

- **WHEN** in cross-project mode a package is at different current versions across projects
- **THEN** the block header shows the representative `currentVersion` → `effectiveTarget` and points to the `Cross-project bump set` table for per-project detail, rather than enumerating each project's span

### Requirement: Links line of a chronology block

After its header, a chronology block SHALL have a **links line first**, reused from the changelog cache: the repository URL (`~/.claude/changelogs/<normalized-name>/_meta.json.repository`) plus the per-version source/release URLs (`<ver>.meta.json.sourceUrl`) for the covered versions. This line is produced from cached metadata only — no network call.

#### Scenario: Links come from the cache

- **WHEN** the links line of a block is produced
- **THEN** it is built from the cached `repository` and `sourceUrl` values, with no network call

### Requirement: Versions in a chronology block

After its links line, a chronology block SHALL hold the full verbatim changelog body for each **stable version in `(from, to]`** — every version newer than the installed `from`, up to and including `to`; the installed `from` is excluded — in **ascending** order (oldest→newest). Each version's body SHALL be the cached `<ver>.md` content verbatim, wrapped in a collapsible `<details><summary>{ver}</summary> … </details>` block.

#### Scenario: Version span excludes the installed version

- **WHEN** a package is bumped `1.7.0 → 1.7.9` with stable intermediates `1.7.1 … 1.7.9`
- **THEN** the block embeds bodies for `1.7.1` through `1.7.9` and SHALL NOT embed a body for `1.7.0`

### Requirement: Missing changelog bodies in the chronology

If no changelog body is available for a package (every covered version failed, `no_changelog_source`, or `from == to` so the half-open span is empty), the block SHALL render the links line (when a repository is known) followed by the sentinel `_no changelog available_`. In the degraded path (`degrade-to-direct-synthesis`), the cached `<ver>.md` files still exist under `~/.claude/changelogs/`; the script SHALL build the section from that cache even when per-group `research.md` is absent.

#### Scenario: Missing changelog renders sentinel

- **WHEN** a bumped package has no available changelog body for any covered version
- **THEN** its block renders the links line (if a repository is known) followed by `_no changelog available_`

### Requirement: When the chronology renders and where it is read

The `## Changelogs` section SHALL render whenever the bump set has at least one package, independent of whether any improvements or workarounds were found. Because `dossier.md` is a file the user opens deliberately (not chat output), embedding verbatim changelog bodies does not violate the `experiments:npm-changelog` "never paste into chat" rule — and per the main-window context diet, the section SHALL NOT be surfaced verbatim into the main conversation.

#### Scenario: Bump set without findings

- **WHEN** the bump set has one package and no improvement or workaround was found
- **THEN** the `## Changelogs` section still renders
- **AND** it is not surfaced verbatim into the main conversation

### Requirement: Engine release-note sourcing for level `engines`

When the workflow's `level` input is `engines`, research SHALL target **engine release notes** rather than npm-registry package changelogs, in BOTH `single-project` and `cross-project` modes. For `level ∈ {patch, minor, major}` this requirement is inert (no change to those flows).

`dossier.md` SHALL include the `## Breaking changes & migration` section (populated from engine release notes) and the `## Changelogs` section SHALL link engine release notes rather than package changelogs.

#### Scenario: Engines dossier carries breaking-change + changelog sections from engine notes

- **WHEN** `dossier.md` is synthesized for `level: "engines"`
- **THEN** it contains a `## Breaking changes & migration` section sourced from engine release notes and a `## Changelogs` section linking engine release notes

### Requirement: Phase 1 — fetch for level `engines`

For `level=engines`, the changelog-fetch phase SHALL retrieve release notes for each affected engine (Node, pnpm, npm, yarn, Deno, Bun) over the range `current → target`, via the `fetch-changelog` executable's engine release-note retrieval, **deduplicated once per engine/version** (not per project). The plan-dir slug and `_meta.json.level` SHALL record `engines`.

#### Scenario: Same engine range in two projects

- **WHEN** two projects move Node over the same versions
- **THEN** the release notes are fetched once per engine/version

### Requirement: Phase 2 — research for level `engines`

For `level=engines`, subagents SHALL assess the engine upgrade's impact on the codebase: required config/script/CI changes, removed runtime flags/APIs, package-manager lockfile-format or settings changes, and deprecations to act on — emitted under the `### Breaking changes & migration` heading (the same category major introduced), with the `_no findings_` sentinel when none. In `cross-project` mode findings SHALL be phrased universally (no specific project path).

#### Scenario: Upgrade without impact

- **WHEN** an engine upgrade brings no required change, removed flag or API, lockfile or settings change, or deprecation to act on
- **THEN** `### Breaking changes & migration` holds the `_no findings_` sentinel

### Requirement: Breaking-change research category for level `major`

When the workflow's `level` input is `major`, the research contract and dossier synthesis SHALL surface breaking changes as a first-class category, in BOTH `single-project` and `cross-project` modes. For `level ∈ {patch, minor, engines}` this requirement is inert (no change to those flows).

The breaking-change items are reference + actionable material consumed by the deep-major commands' changeset gate round (presented as candidate edits, applied by the apply teammate only on user approval).

#### Scenario: Another level

- **WHEN** the `level` input is `patch`
- **THEN** this requirement changes neither the research contract nor the dossier

### Requirement: Phase 2 — research contract for level `major`

For `level=major`, each research subagent's `research.md` SHALL include, per package, a `### Breaking changes & migration` heading in addition to the finding-category headings fixed by the `Phase 2 — parallel codebase research` requirement — the four split headings in `single-project` mode, the two `(universal)` headings in `cross-project` mode — and placed after them. The `_no findings_` sentinel SHALL be written under the heading when the upgrade introduces none.

#### Scenario: Major research carries the split headings plus breaking changes

- **WHEN** a `single-project` research subagent writes `research.md` for `level: "major"`
- **THEN** each package carries the four split finding headings in their fixed order, followed by `### Breaking changes & migration`

### Requirement: Content of the breaking-change heading

For `level=major`, the `### Breaking changes & migration` heading SHALL capture: required code/config changes to keep the project building, removed/renamed/changed APIs, available codemods, and deprecations to act on. In `cross-project` mode the findings SHALL be phrased universally (framework names, convention globs, idiomatic patterns) and SHALL NOT name any specific project path, identical to the constraints on the other cross-project finding categories.

#### Scenario: Cross-project breaking change

- **WHEN** a cross-project subagent reports a removed API
- **THEN** the finding is phrased universally and names no specific project path

### Requirement: Phase 4 — breaking-change section for level `major`

For `level=major`, `dossier.md` SHALL include a `## Breaking changes & migration` H2 placed **before** `## Improvements`, aggregating the per-package breaking-change findings (single-project: concrete; cross-project: universal with per-bullet `affects projects:` tagging, consistent with the Improvements section). When no package reports a breaking change, the section SHALL render a single `_no breaking changes_` sentinel line rather than being omitted.

#### Scenario: No breaking change

- **WHEN** no package reports a breaking change
- **THEN** the section renders the single line `_no breaking changes_`

### Requirement: Dossier section order for level `major`

The dossier section ordering for `level=major` SHALL therefore be: title → `## Breaking changes & migration` → `## Improvements` → `## Workarounds resolved` → `## Skipped or unavailable` → optional `## Prior runs` → (mode-specific bump-set table: `## Major bump set` single-project or `## Cross-project bump set` cross-project) → `## Changelogs`.

#### Scenario: Section placement and ordering

- **WHEN** `dossier.md` is synthesized for `level: "major"`
- **THEN** `## Breaking changes & migration` appears before `## Improvements`, the bump-set heading is `## Major bump set` (single-project) or `## Cross-project bump set` (cross-project), and `## Changelogs` is last

#### Scenario: Major dossier places prior runs before the bump set

- **WHEN** `dossier.md` is synthesized for `level: "major"` and `priorKnowledge` carried at least one `exact`, `overlap` or `prior` hit
- **THEN** `## Prior runs` appears after `## Skipped or unavailable` and before `## Major bump set` or `## Cross-project bump set`
