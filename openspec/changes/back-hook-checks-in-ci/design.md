# Design

## Context

See proposal.md (Why) for the gaps. Facts that shape the approach, checked on `develop` at 191a796f on 2026-12-30:

- `main` needs `lint`, `tests`, `build`, `cve`, `secrets` and `workflows`. The `lint` job already has the full history, the installed dependencies and `pull-requests: write`.
- The root Nx project includes only the scripts in `includedScripts`. `lint:oxfmt` and `lint:knip` are not there, so `nx run-many` never runs them for the root.
- `oxfmt --check` over the repository passes and takes 0.1 s. `pnpm run lint:knip` takes about 12 s.
- A squash merge takes the title of the pull request, or the commit's title when there is only one, and appends the number.
- Commitlint passes on the 15 `renovate/*` branches of the remote. It fails on the back-merge of #472, which carries the commit `develop (#470)` from `main`. With the number appended, 3 of the last 200 merged titles fail, all by length.
- Git exports `GIT_DIR` to a pre-push hook in a linked worktree. `check-source-untouched.test.mjs` runs `git init`, `git add` and `git commit` with the inherited environment, so from such a hook it would commit to the developer's repository.
- The `prettify-pr` job of the last release run failed with "pre-commit: install mise". `continue-on-error` hid it, and `plugin.json` stayed badly formatted on #471.

## Goals / Non-Goals

**Goals:**

- Each new check is one step in the `lint` job, with a command a developer can run locally.
- A check is never green because it matched no project or read a stale cache.

**Non-Goals:**

- New jobs, a new action, or a new trigger for `ci.yml`.
- Stopping Renovate and pnpm from re-serializing `pnpm-workspace.yaml` (agentic-task-i2bn.2 keeps that).
- Making the CVE scan of pre-push block.

## Decisions

### D1. Steps in the `lint` job

The naming checks go right after the install, because they are the cheapest. No job is added, so `main.needs` and the open deltas on `ci-job-layout` do not change. Alternative: a `conventions` job. It would isolate the failures but repeat the checkout and install.

### D2. Naming checks

All three run only on pull requests and take event values through `env`.

| Check | Command | Skipped for |
| --- | --- | --- |
| Branch | `pnpm exec validate-branch-name --test="$HEAD_REF"` | nothing |
| Commits | `pnpm exec commitlint --from "origin/$BASE_REF" --to "$HEAD_SHA" --verbose` | `develop` → `main`, `backmerge/*` → `develop` |
| Title | the title, with ` (#N)` appended, piped to `pnpm exec commitlint` | `develop` → `main` |

- The range starts at the fetched base branch. `pull_request.base.sha` can be stale and would bring in old commits of `develop` when a branch merges it. It ends at the head commit, because `HEAD` is GitHub's merge commit.
- The title comes from `gh api "repos/$REPO/pulls/$PR_NUMBER" --jq .title`. A re-run replays the old event, so reading the title from the event would keep a corrected title red.
- `ci.yml` does not listen to `edited`: every change to a description would run the whole CI, and skipping the other jobs on that event would let `main` go green over a failed run.
- The pattern gains `backmerge/` and `revert-<number>-`.

### D3. Formatting and knip run from the root, uncached

CI calls `pnpm run lint:oxfmt` and `pnpm run lint:knip` with no `if:`. `lint:oxfmt` and `lint:oxfmt:fix` join `includedScripts`, as the `code-formatting` spec already asks, and the scripts of the 7 packages and their `targetDefaults` go away. The `lint` target loses `^lint:oxfmt`.

The root target gets no cache. The files of nested projects do not belong to the root project, so a cached result with the `default` inputs could stay green after a package file changed. It takes 0.1 s, so a wider input list is not worth it.

`lint:knip` of single projects stays in the push step. It adds findings under its own limits; removing it is a separate decision.

### D4. Renovate validator

One step, on pull requests: `git diff --name-only "origin/$BASE_REF...HEAD"` over the paths of the deleted workflow, with `ci.yml` in place of the workflow file. No match ends the step with success, and a failing `git diff` fails it. The base is the fetched branch, as in D2, and not `pull_request.base.sha`: GitHub can leave that one at an old commit, so the diff would include what others merged into `develop`.

The pin stays in the `pnpx --package renovate@<version>` form, which the Renovate managers already read in workflows and in `lint-staged.config.ts`.

### D5. Plugin manifests

A root script, `lint:claude-plugins`, loops over `.` and `claude-plugins/*/` and stops at the first failure. Each turn runs `pnpx --package @anthropic-ai/claude-code@<version> claude plugin validate --strict <path>`. The manager for `package.json` scripts keeps the pin current, provided nothing comes between `pnpx` and `--package`. CI runs it on every event: about 20 s for the download, then 1 s per path.

Checked with 2.1.355 and 2.1.356: no login is needed, the 5 paths pass, and an unknown field in a `plugin.json` exits 1. Alternative: a devDependency. It would add a large binary to every install.

### D6. Pre-push

Order: mise, Gitleaks, knip, then

```sh
env $(git rev-parse --local-env-vars | sed 's/^/-u /') APP_ENV=ci \
    nx affected --base=origin/develop --head=HEAD -t typecheck test:unit || exit 1
```

and the report-only CVE scan last. #492 uses the same list of variables for the Nx calls of pre-commit; the two changes do not depend on each other. `origin/develop` is the base because a local `develop` is often old. Every `typecheck` and `test:unit` task, uncached, passed with `APP_ENV=ci` in 81 s; a normal push runs only the affected ones and reads the rest from cache.

### D7. Releases

`bump-minor-pre-major: true` goes at the top level of `release-please-config.json`, so it covers every package, new ones included. Only `commander` and `prompt-presets` are below 1.0.0 today. The `prettify-pr` job sets `HUSKY=0`, which turns off both the hooks on commit and the new pre-push checks. CI still checks the result. Alternative: install mise in that job. It is slower and would lint a commit that only formats.

### D8. Spec overlaps

- `add-workflow-lint-and-audit` modifies two requirements of `ci-job-layout`. This change only adds one there, so the archive order does not matter.
- `align-renovate-validator-pnpx-managers` modifies "Pinned validator version SHALL be auto-maintained by Renovate". This change leaves that requirement alone: "the validator workflow" it names is `ci.yml` from now on. Its task 1.2 names the deleted file and is corrected here.
- #492 and #495 only add requirements to `project-config` and `ci-task-caching`.

## Deviations from the task's definition

- **Back-merge commits are not linted.** The definition exempts only `develop` → `main`, but also asks that `backmerge/*` passes. With real history both cannot hold.
- **`release-please.yml` changes.** Without the `prettify-pr` fix, a release pull request fails the new formatting check.
- **The "make `openspec validate --all --strict` pass" task is not created.** #527 did it (agentic-task-lkolf.4), and CI now runs that command.
- **The `--sinceLastRun` task shrinks.** #523 added the scripts and their README text. What is left is telling agents to use them.

## Deviations from the proposal

Decided during the implementation, without a human:

- **D4 compares with `origin/$BASE_REF`, not with `pull_request.base.sha`.** On #512 the event kept the base of 2026-12-26 after `develop` was merged in, and the CVE job, which uses it, scanned for a lockfile change that came from `develop`.
- **A push of `openspec/` files still type-checks the root project.** Those files belong to it, and `affected.legacy` in `nx.json` selects whole projects. It is one task of about 3 s, cached afterwards, so the spec scenario allows it. #495 removes that setting.
- **Only this repository's branches are exempt from the naming checks.** A fork can name its branch `develop` or `backmerge/x`.
- **The loop of `lint:claude-plugins` runs inside `sh -c`.** With a bare `for`, fallow reported three unlisted binaries.
- **The formatting command fails on the original head of #472.** It carries the badly formatted `plugin.json` of #471. After `oxfmt`, which the repaired `prettify-pr` job runs, it passes.

Decided during the verification, without a human:

- **The pattern also accepts `revert-<number>-<branch>`**, the head branch of GitHub's Revert button. The hook never runs for that button, so before this change nothing rejected those pull requests; commitlint's default ignores already pass their title and commit.

## Test runs

Each negative case held one violation, in a draft pull request based on this branch, created through the GitHub API with a human's approval. All are closed and their branches deleted. In each one only `lint` failed, on the step named here, and `main` with it.

| Case | Pull request | Failed step | Run |
| --- | --- | --- | --- |
| Branch `my-change` | #534 | Check the branch name | [run 52763101627](https://github.com/pabloimrik17/monolab/actions/runs/52763101627) |
| Commit `fixed stuff` | #535 | Check the commit messages | [run 52763115471](https://github.com/pabloimrik17/monolab/actions/runs/52763115471) |
| `nx.json` badly formatted | #536 | Check the formatting of the whole repository | [run 52763133876](https://github.com/pabloimrik17/monolab/actions/runs/52763133876) |
| Unknown option in `renovate.json` | #537 | Validate the Renovate config | [run 52763155813](https://github.com/pabloimrik17/monolab/actions/runs/52763155813) |
| Unknown field in a `plugin.json` | #538 | Validate the Claude Code plugins and marketplace | [run 52763176122](https://github.com/pabloimrik17/monolab/actions/runs/52763176122) |
| Title `Fix the hooks` | #512 | Check the pull request title | [run 52747965654](https://github.com/pabloimrik17/monolab/actions/runs/52747965654), attempt 2 |

- The title step passed in attempt 3 of that run, after the title was corrected without a commit. `main` was also red in every attempt because of `cve`.
- #533 touched no Renovate file: the validator was skipped and `main` was green ([run 52763086333](https://github.com/pabloimrik17/monolab/actions/runs/52763086333)).
- #512 is green since `develop` brought #529 and #531 ([run 52764665197](https://github.com/pabloimrik17/monolab/actions/runs/52764665197)). The CVE job skipped the scan in that run: its base was up to date again and the diff has no lockfile change. The stale base of run 52747965654 is what agentic-task-haw7g fixes.
- The commands also passed locally on a Renovate branch, #471 after `oxfmt`, #472 and #530. The exemptions of #472 and #530 were checked by evaluating their `if:` expressions.

## Assumptions

Made without a human:

- A1. The title is linted with its number appended, because that is the header that lands.
- A2. The Renovate validator does not run on pushes: a config change reaches `develop` through a pull request.
- A3. `pullfrog/*` and `claude/*` branches stay invalid, as they are in the hook today.
- A4. Negative tests may use throwaway branches and draft pull requests, created through the GitHub API so that no hook is skipped, and closed afterwards.
- A5. "Unit tests" means the `test:unit` target as each project defines it, browser projects included.
- A6. Claude Code is pinned at 2.1.356, 7 days old when it was added. That passes Renovate's 3-day rule for patches and the minimum of pnpm, not the 14 days for minors.
- A7. A type error in a test file that a project's `typecheck` leaves out, as in `http-client`, passes pre-push. CI runs the same target, so the hook and CI agree; widening the target is not part of this change.
- A8. pre-commit still reads 1Password when `investlab` is affected (agentic-task-clbo). The commits of this change ran every hook with `APP_ENV=ci`.
- A9 (made during the verification). Titles that commitlint ignores by default, such as `fixup!` or `Merge branch … into …`, pass the title check. It keeps the rules of the `commit-msg` hook; without those ignores it would reject the Revert button's title. Of 480 pull request titles, one matches, on a `develop` → `main` pull request, which is exempt.

## Risks / Trade-offs

- [A title edited after a green run is not checked] → The next run catches it only if there is one. Accepted: `edited` costs a full CI run for each edit.
- [A one-commit pull request lands with the commit's title, whose length is checked without the number] → At most 7 characters over the limit. Accepted.
- [Open pull requests with a long title or an odd commit turn red after the merge] → The log names the rule. Titles are fixed without a commit.
- [Pushes get slower: knip always, Nx for what is affected] → Integration, browser-platform and mutation tests stay in CI.
- [A developer without Chromium cannot push a change to a project with browser unit tests] → README names `pnpm run setup:browsers`.
- [knip and Nx read the working tree, so uncommitted edits can change the result of a push] → CI checks the commit.
- [Renovate re-serializes `pnpm-workspace.yaml` in a security update, and formatting fails on that pull request] → Today's branches pass. agentic-task-i2bn.2 covers the cause.
- [npm is unavailable when CI downloads Claude Code] → The job fails and is re-run, as with OpenSpec and Renovate.

## Migration Plan

One pull request. Rollback is a revert. The `prettify-pr` fix and the 0.x rule take effect on the next push to `main`, so that release is their last check.
