# Proposal

## Why

Git hooks can be skipped (`--no-verify`, bots, merges on GitHub), so a check that blocks only in a hook does not protect `develop`. Several checks are in that position, and one CI check does not block at all (beads:agentic-task-v0if.1):

- The Renovate validator runs outside the required `main` check. #444 merged with it failing and #491 had to repair the result.
- Nothing in CI checks branch names, commit messages or pull request titles. 5 of the last 120 commits on `develop` break commitlint.
- CI checks formatting in 7 projects and never in root files. Pushes skip the whole-repository knip check.
- Nothing validates the 4 plugins and the marketplace manifest.
- The job that formats the release pull request stops at the pre-commit hook, because its runner has no mise. The last release pull request (#471) kept a badly formatted file, and nothing reported it.

Separately, a breaking change would take the two plugins at 0.2.0 straight to 1.0.0.

## What Changes

**CI**, all as steps of the `lint` job, which `main` needs:

- Check the pull request's branch name, its commits and its title. The branch pattern accepts `backmerge/*`.
- Check the formatting of the whole repository from the root, on pull requests and pushes. The per-project `lint:oxfmt` scripts go away.
- Run the whole-repository knip check on pushes too.
- Run the Renovate validator when a file it depends on changes. Its own workflow is deleted.
- Run `claude plugin validate --strict`, pinned, on the marketplace manifest and on each plugin.

**Hooks:**

- knip moves from pre-commit to pre-push.
- pre-push also runs typecheck and unit tests of the affected projects. It needs neither 1Password nor Docker.
- Everything else that blocks today keeps blocking. The pre-push CVE scan stays report-only.

**Releases:**

- `bump-minor-pre-major`: below 1.0.0, a breaking change bumps the minor version.
- The release pull request's formatting job commits without the Git hooks.

**Out of scope:** projects without an ESLint target, `lint:publint`, concurrency groups, rulesets, SARIF for the Workflow audit, and how Renovate re-serializes YAML files.

## Capabilities

### New Capabilities

- `commit-conventions`: which branch names, commit messages and pull request titles are accepted, and where they are checked.

### Modified Capabilities

- `ci-job-layout`: whatever blocks in a Git hook also blocks under `main`.
- `ci-task-caching`: the root formatting target joins the uncached targets.
- `claude-code-plugins`: CI validates the marketplace and plugin manifests.
- `claude-plugin-release`: a breaking change below 1.0.0 is a minor bump; the release pull request is formatted before it is merged.
- `code-formatting`: CI checks the whole repository from the root.
- `codebase-intelligence`: knip runs in pre-push and in every CI run, no longer in lint-staged.
- `package-release`: the same 0.x rule for npm packages.
- `project-config`: what pre-push runs, and in which environment.
- `renovate-config-validation`: the validator runs inside the CI workflow, under `main`.

## Impact

- Workflows: `.github/workflows/ci.yml`, `.github/workflows/release-please.yml`; `.github/workflows/renovate-config-validator.yml` is deleted.
- Hooks: `.husky/pre-push`, `lint-staged.config.ts`, `validate-branch-name.config.cjs`.
- Configuration: `nx.json`, the root `package.json`, the `package.json` of 7 packages (scripts only), `release-please-config.json`.
- Docs: `README.md`, `RELEASE.md`.
- No package export, dependency or peer dependency changes.
- Contributors: pushes take longer. Pull requests with a non-conforming branch, commit or title turn red.
- Beads: the implementation stage records the check matrix and the rollout verdicts there, not in this repository.
