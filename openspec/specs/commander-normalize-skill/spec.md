# Commander Normalize Skill Specification

## Purpose

Defines the `commander-normalize` skill shipped by the `commander` plugin: a controlled-vocabulary normalization pipeline that transforms raw detected keyword inputs (from Haiku auto-detection, prose description, and special rules) into the final persisted `keywords[]` stored on a Commander project record. The skill ships a vocabulary sidecar (`references/vocabulary.json`), applies a deterministic six-step pipeline (synonym expansion, vocabulary filter, exclusion, multi-monorepo aggregation, promotion from prose, dedup+sort), and reports dropped terms so callers can surface vocabulary gaps to the user. The skill is invoked by `/commander:add` and is the authoritative source of truth for what ends up in a registry record's `keywords` field.

## Requirements

### Requirement: Commander Normalize Skill File

The `commander` plugin SHALL provide a `commander-normalize` skill at `claude-plugins/commander/skills/commander-normalize/SKILL.md`.

The skill file SHALL have YAML frontmatter including `name: commander-normalize` and a `description` field that mentions controlled-vocabulary keyword normalization for the Commander registry.

#### Scenario: Skill file exists and is discoverable

- **WHEN** the `commander` plugin is installed
- **THEN** `claude-plugins/commander/skills/commander-normalize/SKILL.md` SHALL exist with valid YAML frontmatter
- **AND** the skill SHALL appear in the available skills list as `commander:commander-normalize`

#### Scenario: Skill description mentions normalization

- **WHEN** reading the skill frontmatter
- **THEN** the `description` SHALL mention Commander, keywords, vocabulary, and normalization

---

### Requirement: Vocabulary Sidecar

The skill SHALL ship a `references/vocabulary.json` file at `claude-plugins/commander/skills/commander-normalize/references/vocabulary.json` containing three top-level keys:

- `canonical` (string[]): the closed set of terms permitted in persisted `keywords[]`.
- `synonyms` (object): map of non-canonical input terms to the list of canonical terms they expand into.
- `excludes` (string[]): terms that SHALL never appear in persisted `keywords[]` even when Haiku emits them.

#### Scenario: Vocabulary file exists

- **WHEN** the skill is loaded
- **THEN** `references/vocabulary.json` SHALL exist and parse as valid JSON
- **AND** SHALL contain `canonical`, `synonyms`, and `excludes` keys

#### Scenario: Synonyms expand to canonical

- **WHEN** `vocabulary.json#synonyms` is validated
- **THEN** every value (flattened) SHALL appear in `canonical`
- **AND** no synonym key SHALL appear in `canonical`

### Requirement: Vocabulary Entries Are Lowercase Kebab-Case

All entries of `references/vocabulary.json` SHALL be lowercase, kebab-case, and free of whitespace.

#### Scenario: Canonical terms are unique and lowercase

- **WHEN** `vocabulary.json#canonical` is validated
- **THEN** every entry SHALL be lowercase with no duplicates
- **AND** no entry SHALL appear in `excludes`

---

### Requirement: Normalization Pipeline

The skill SHALL define a six-step pipeline applied to a set of raw keyword inputs (from Haiku detection) plus optional `description` and `specialRules` fields. Steps SHALL execute in the order below.
1. **Synonym expansion**
2. **Vocabulary filter**
3. **Exclusion**
4. **Multi-monorepo aggregation**
5. **Promotion**
6. **Dedup + sort**

#### Scenario: Synonym expansion precedes filtering

- **WHEN** the raw input contains `"pnpm-workspace"` and `synonyms` maps it to `["pnpm","monorepo"]`
- **THEN** after step 1 the working set SHALL contain `"pnpm"` and `"monorepo"` instead of `"pnpm-workspace"`

### Requirement: Pipeline Steps 1 to 3 — Expansion, Filter and Exclusion

The first three steps of the normalization pipeline SHALL be:

1. **Synonym expansion**: each raw term present as a key in `synonyms` SHALL be replaced by the corresponding canonical terms. Non-synonym terms pass through unchanged.
2. **Vocabulary filter**: the working set SHALL be intersected with `canonical`. Terms absent from `canonical` are dropped.
3. **Exclusion**: any term in `excludes` SHALL be removed from the working set.

#### Scenario: Non-vocabulary terms dropped

- **WHEN** the raw input contains `"foobar"` that is neither in `canonical` nor in `synonyms`
- **THEN** `foobar` SHALL NOT appear in the output

#### Scenario: Excluded terms removed even if canonical

- **WHEN** a term such as `"eslint"` appears in both `canonical` (hypothetically) and `excludes`
- **THEN** the pipeline SHALL remove it before returning
- **AND** the output SHALL NOT contain `"eslint"`

### Requirement: Pipeline Step 4 — Multi-Monorepo Aggregation

The aggregation step SHALL be applied only when the caller indicates `repoType == "multi-monorepo"`. The skill SHALL accept `subprojects: [{ name, keywords, description?, specialRules? }]` alongside the top-level inputs in the SAME invocation. It SHALL apply steps 1–3 to each subproject's raw `keywords` independently, producing that subproject's normalized list, and SHALL compute the top-level `keywords` as the set-union of those already-normalized lists.

#### Scenario: Multi-monorepo aggregation is a union

- **WHEN** `repoType == "multi-monorepo"` and two subprojects have normalized keywords `["react","typescript"]` and `["vue","typescript"]`
- **THEN** the top-level `keywords` SHALL equal `["react","typescript","vue"]`

### Requirement: Pipeline Step 5 — Promotion

In the promotion step, for each canonical term present in `description` (case-insensitive, matched on word boundaries) or in any `specialRules` entry, the term SHALL be added to the working set. For multi-monorepo, promotion SHALL run per-subproject against that subproject's own `description`/`specialRules` when present, else against the top-level values.

#### Scenario: Promotion recovers prose-only terms

- **WHEN** Haiku emits `keywords: []` but `description` contains "Inversify-based clean architecture" and `"inversify"` + `"clean-architecture"` are in `canonical`
- **THEN** the pipeline output SHALL include `"inversify"` and `"clean-architecture"`

### Requirement: Pipeline Step 6 — Dedup and Sort

In the last step, the working set SHALL be deduplicated and sorted alphabetically ascending.

#### Scenario: Output is deterministically ordered

- **WHEN** the same raw inputs are normalized twice
- **THEN** both outputs SHALL be byte-identical
- **AND** the output SHALL be sorted alphabetically ascending with no duplicates

### Requirement: Normalization Pipeline Output

The pipeline SHALL return an object with the following shape:

- `keywords` (string[]) — lowercase, canonical, deduplicated, alphabetically-sorted. For `repoType == "multi-monorepo"` this is the top-level union; otherwise the normalized whole-tree list.
- `droppedTerms` (string[]) — see the "Dropped-Term Reporting" requirement.

#### Scenario: Output for a single repository

- **WHEN** the pipeline runs for a `repoType` other than `"multi-monorepo"`
- **THEN** it returns `keywords` with the normalized whole-tree list and `droppedTerms`, and no `subprojects`

### Requirement: Normalized Subproject Lists in the Output

The pipeline SHALL also return `subprojects` (object[]) — present ONLY when `repoType == "multi-monorepo"`. One entry per input subproject as `{ name, keywords }`; `keywords` is that subproject's normalized (non-aggregated) list. Order matches the input `subprojects` order. Callers SHALL NOT issue per-subproject invocations to obtain subproject normalized lists; the skill emits them in one call so `droppedTerms` is deduplicated authoritatively at the skill boundary.

#### Scenario: Multi-monorepo returns per-subproject lists and top-level union in one call

- **WHEN** the skill is invoked once with `repoType == "multi-monorepo"` and `subprojects: [{name:"a", keywords:["reactjs"]}, {name:"b", keywords:["vuejs","foobar"]}]`
- **THEN** the output SHALL include `subprojects: [{name:"a", keywords:["react"]}, {name:"b", keywords:["vue"]}]`
- **AND** the top-level `keywords` SHALL equal `["react","vue"]`
- **AND** `droppedTerms` SHALL include `"foobar"` exactly once (deduplicated at the skill boundary)
- **AND** the caller SHALL NOT need to issue per-subproject invocations to obtain the per-subproject normalized lists

---

### Requirement: Dropped-Term Reporting

The skill SHALL return, alongside the normalized keyword list, a list of raw terms that were dropped by the vocabulary filter (step 2) and are NOT in `excludes`.

This list enables the caller to surface vocabulary gaps to the user (see the `commander-add-command` capability's vocabulary suggestion flow).

Terms dropped because they are in `excludes` SHALL NOT appear in this list (they are intentional drops, not gaps).

#### Scenario: Gap is reported

- **WHEN** raw input contains `"weirdlib"` that is neither in `canonical` nor `excludes`
- **THEN** the skill SHALL include `"weirdlib"` in the dropped-term report

#### Scenario: Excluded term is not a gap

- **WHEN** raw input contains `"eslint"` that is in `excludes`
- **THEN** the skill SHALL NOT include `"eslint"` in the dropped-term report

### Requirement: Dropped Terms Across Subprojects

For `repoType == "multi-monorepo"`, `droppedTerms` SHALL be the deduplicated union of step-2 drops that are NOT in `excludes`, across the top-level input AND every subproject input, computed within the single skill invocation. Callers SHALL NOT merge `droppedTerms` across multiple invocations.

#### Scenario: Term dropped in two subprojects

- **WHEN** for `repoType == "multi-monorepo"`, step 2 drops the same term, which is not in `excludes`, in two subprojects
- **THEN** `droppedTerms` holds that term once, computed within the single skill invocation
