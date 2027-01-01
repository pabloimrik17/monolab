# Tasks

No nx target covers these files, and no export changes.

## 1. Renovate config

- [x] 1.1 In `renovate.json`, add `branchConcurrentLimit: 20` and `vulnerabilityAlerts.branchConcurrentLimit: 0`, and set the patch, minor and major schedules to `* * 1-7 * *`, `* * 8-14 */2 *` and `* * 15-21 */3 *`; verify the diff changes nothing else
- [x] 1.2 Read the bot's Renovate version from the `renovate-debug` blob of a recent Renovate PR and run its `renovate-config-validator --strict --no-global` as design.md says; verify it exits zero
- [x] 1.3 Run the repository's pinned `renovate-config-validator --strict` (the version in `lint-staged.config.ts` or the validator workflow); verify it exits zero
- [x] 1.4 Run `pnpx @fission-ai/openspec@2.4.2 validate --all --strict` (the version CI pins); verify it passes

## 2. Leftover branches

- [ ] 2.1 For each branch design.md lists for deletion, verify the tip is unchanged, it has no open PR and its commits are Renovate's only, then delete it; keep any that fails a check
- [ ] 2.2 Recheck the other `renovate/*` branches for new leftovers with the same checks; verify each has an open PR or a recorded reason
- [ ] 2.3 Record on the task the branches deleted (with tip SHAs) and kept, and any divergence from the policy with its reason; verify the comment is there
