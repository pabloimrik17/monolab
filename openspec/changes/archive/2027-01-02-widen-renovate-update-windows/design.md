# Design

## Context

See proposal.md. The limits and windows were decided in agentic-task-k70.2; this change applies them here. The bot runs Renovate 45.47.1 (`renovate-debug` blob of PRs #532 and #542, 2027-01-01). The repository pins 44.239.1 for its own validator.

## Goals / Non-Goals

**Goals:** the policy values in `renovate.json`, specs that match them, leftover branches cleared.

**Non-Goals:** grouping, release ages, the validator pin, other rules.

## Decisions

- **Cron schedules**, not later.js text: a day range per month is what week-long windows need. Months stay as today (`*/2`: Jan, Mar, …; `*/3`: Jan, Apr, …).
- **Explicit `vulnerabilityAlerts.branchConcurrentLimit: 0`**: security branches are unlimited today only because the unset branch limit inherits `vulnerabilityAlerts.prConcurrentLimit: 0`. A top-level 20 would cap them.
- **20 branches, 10 PRs, 2 per hour**: room for branches without a PR, with the same review load.
- **No ADR, no glossary entry**: easy to revert, no new term.
- **Validate twice**: with the bot's version (the acceptance criterion) on a copy of the file outside the repository, with install scripts disabled and a Node that version supports; and with the repository's pinned version, which CI runs.

### Leftover branches (state on 2027-01-01)

Delete in the implement stage, after rechecking:

| Branch | Tip | Why |
| --- | --- | --- |
| `renovate/chrome-devtools-mcp-1.x` | `287c51a` | No open PR, one Renovate commit, its version (1.12.0) is already on `develop` through #401 |
| `renovate/upstash-context7-mcp-4.x` | `262d827` | No open PR, one Renovate commit, its version (4.4.4) is already on `develop` through #400 |

The Dependency Dashboard lists newer versions of both under the same branch names, awaiting schedule. Renovate creates those branches again from `develop`, so it does not need the stale ones.

Keep:

- `renovate/deep-patch-2026-05-24` (`bcefe5e`): holds a commit by a person that is not on `develop`. A person decides.
- Every other `renovate/*` branch: it has an open PR.

## Assumptions

No human was asked; review these.

1. No README or other document edit: none states the schedule or the limits.
2. The stagger requirement keeps its "at least 14 days" release age, although `renovate-config-hardening` and `renovate.json` set 3 days for patches. So does the other `ci-github-actions-pinning` requirement that the npm release age window not go below 14 days. Both mismatches predate this change, and release ages are out of scope.
3. "Only inside the window" covers Renovate's own scheduled runs: a Dependency Dashboard request or a security update is not bound.
4. `openspec/changes/add-workflow-lint-and-audit/design.md` mentions "the 8th, every 2 months". It records another change's reasoning, so it stays.
5. A "human commit" is a commit by a person on the branch that is not on `develop`.
6. `develop` was merged into this branch during implementation: the CVE gate failed on the older lockfile, and `develop` already had the fix.
7. Chromium was installed with the repository's `setup:browsers` script so the browser tests could run.

## Risks / Trade-offs

- [Renovate's real behaviour cannot be seen from validation] → The values were checked when the policy was decided; the change is easy to revert.
- [Renovate reuses a branch listed for deletion] → Recheck its tip and open PRs right before deleting; if it moved, keep it and record why.

## Migration Plan

Merge to `develop`, the base branch Renovate reads. Rollback: revert the commit. The patch, minor and major windows all open in January 2027 (1-7, 8-14, 15-21), so an earlier merge gains more of them.
