# Proposal

Task: beads:agentic-task-k70.10. Policy and evidence: agentic-task-k70.2.

## Why

Renovate opens patch, minor and major updates on single scheduled days, with at most 10 open PRs. `branchConcurrentLimit` is unset, so it inherits that 10, and a branch without a PR also takes a slot: updates due that day can miss it and wait for the next window.

## What Changes

In `renovate.json`:

- Add `branchConcurrentLimit: 20`. Keep `prConcurrentLimit: 10` and `prHourlyLimit: 2`.
- Add `vulnerabilityAlerts.branchConcurrentLimit: 0`, so the new top-level 20 does not cap security branches.
- Make each window a week long, in the same months as today:

| Update type | Today | New `schedule` |
| --- | --- | --- |
| patch | `on the 1st day of the month` | `* * 1-7 * *` |
| minor | `on the 8th day of the month every 2 months` | `* * 8-14 */2 *` |
| major | `on the 15th day of the month every 3 months` | `* * 15-21 */3 *` |

Also: delete the leftover `renovate/*` branches that are safe to delete (see design.md).

Not in scope: grouping, release ages, other rules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ci-github-actions-pinning`: the staggered schedules become week-long windows.
- `renovate-config-hardening`: adds the branch limits, including the security exception, and stops stating that the schedules are unchanged.

## Impact

- `renovate.json` and the two specs above. No application code, package, export or peer dependency changes.
- No other documentation states the schedule or the limits.
- More updates can reach review inside one window. The PR limits that pace them do not change.
