# Design

## Context

See proposal.md (Why) for the symptom. These findings come from reading Nx 23.3.2's `dist` and from a reproduction in scratch repositories:

- **Hook environment.** A commit in a linked worktree exports `GIT_INDEX_FILE=<common-dir>/worktrees/<name>/index` and `GIT_DIR` to the hook, both as absolute paths. In a main checkout, `GIT_INDEX_FILE` is the relative `.git/index`. A clone run from there resolves that path inside the new repository, so it does no harm. This is why the bug shows up in worktrees.
- **Reproduction.** A pre-commit hook in a linked worktree that runs `git clone --depth 1 <repo>` leaves the worktree's `git ls-files` listing the cloned repository's files. `git status` then fails with `fatal: unable to read <sha>`. These are the reported symptoms exactly.
- **Where the clone runs.** `getAiConfigRepoPath()` (`src/ai/clone-ai-config-repo.js`) runs `git ls-remote`, and on a cache miss `git clone`, through `execSync` with the inherited environment. It is called only to compute the AI-agent status: daemon startup primes that status when the daemon is not in CI, and a task run asks for it after it ends (`printConfigureAiAgentsDisclaimer`). Both paths go through the daemon, which loads the `nx@latest` copy of that code.
- **How the daemon gets the hook's environment.**
  1. Spawn: `getDaemonSpawnEnv()` copies the client's environment.
  2. Reflection: a client's first message sends `getDaemonEnv()`, which `applyDaemonEnvFromClient` writes into the daemon's `process.env`.
  
  `GIT_INDEX_FILE` and `GIT_DIR` are on neither exclusion list. Nx's own comment calls `GIT_DIR` a functional input. So a clean daemon also takes on the hook's variables on the next hook commit.
- **Why it is intermittent.** It needs a daemon status computation while the daemon holds the hook's variables, and a clone cache under `/tmp/nx-ai-agents-config` (when the daemon has no TMPDIR, as observed) that misses upstream's current hash. A retry finds the cache warm.

## Goals / Non-Goals

**Goals:**

- No Nx process started by the hook can write the commit's index.
- Every other hook step keeps behaving exactly as it does now.

**Non-Goals:**

- Turning off Nx's AI-agent features in general.
- Fixing Nx upstream. That would be worth reporting, but it is outside this repository.
- Changing the recovery steps the task describes (`git read-tree`, then dropping the backup stash).

## Decisions

### Strip git's repository-local variables from the Nx calls only

`affected()` in `lint-staged.config.ts` builds both Nx commands, so it is the only place to change. It will prefix the command with `env -u VAR …` for each name `git rev-parse --local-env-vars` prints, read once when the config loads. lint-staged runs commands without a shell, and `env` is an ordinary binary, so the prefix works.

- **Why git's list:** git itself clears exactly these variables before it runs commands in another repository (submodules). That makes the list complete for repository location and correct for future git versions, without a hand-kept list. It covers `GIT_INDEX_FILE`, `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR`, `GIT_OBJECT_DIRECTORY`, `GIT_CONFIG_PARAMETERS` and more.
- **Reflection also cleans up.** The daemon deletes non-excluded variables that a client does not send. So the first scrubbed client also clears the variables a dirty, already running daemon holds.

Alternatives considered:

- **Unset in `.husky/pre-commit` for the whole hook.** Rejected. For `git commit -a` or `git commit <paths>`, `GIT_INDEX_FILE` points to a temporary index. lint-staged's re-staging and `gitleaks --staged` must use that index, or a partial commit loses the fixers' changes or scans the wrong content.
- **`NX_DAEMON=false` for the hook's Nx calls.** This also avoids the clone, because `printConfigureAiAgentsDisclaimer` returns early without a daemon and no daemon is spawned. Rejected as the fix: each commit would compute the project graph twice without the daemon's cache. It also leaves any other git subprocess that Nx or a plugin starts exposed. It stays a valid stopgap.
- **Turn off the clone through Nx settings.** No such switch exists. `NX_AI_FILES_USE_LOCAL` and `NX_USE_LOCAL` only choose where the AI code is loaded from. `isCI()` would skip it, but setting `CI=true` changes far more than this, so it is rejected.
- **Hard-code `-u GIT_INDEX_FILE -u GIT_DIR`.** Rejected in favour of git's list, which is complete and follows git versions.

## Risks / Trade-offs

- [Nx reads git state under the hook, for example to resolve its base] → `nx affected --files=…` takes the file list explicitly and needs no git base. Implementation checks that the hook's Nx steps still select the same projects.
- [`env` is not available on Windows] → The hooks already need a POSIX shell (`sh`, `mise`). Windows outside a POSIX environment is unsupported today and stays so.
- [A daemon that an older hook started keeps the variables until a scrubbed client connects] → Reflection clears them on the first commit after the merge. The PR notes `pnpm nx daemon --stop` as the immediate cleanup.
- [Another tool in the hook (fallow, knip, pnpx) runs a git subprocess of its own] → Out of scope. Only Nx starts an unrelated clone, and the other tools need the real index.

## Deviations found during implementation

- The clone cache path is `/tmp/nx-ai-agents-config/<hash>`, not under `$TMPDIR`. The Nx daemon's environment had no TMPDIR (seen with `ps eww` on the daemon during the reproduction), so the reproduction deleted that path.

## Assumptions (AFK, made without a human)

- The daemon's missing TMPDIR is taken as observed Nx behaviour and not investigated further; the fix does not depend on where the cache lives.
- The clone of `nrwl/nx-ai-agents-config` is the only trigger. The fix is generic anyway: it strips the variables for every git subprocess Nx starts.
- The hook's Nx steps need none of git's repository-local variables. The implementation verifies this with the reproduction and the partial-commit check.
- No unit test for `affected()`. ADR 0008 asks for the fewest tests that run the most real code, and a string-shape test would not cover the bug. The verification is the end-to-end reproduction recorded in tasks.md.
- Exposure of other repositories was checked by grepping the hook and lint-staged configs of the sibling repositories in the workspace. Only monolab checkouts run Nx from a hook. Earlier hits in two other repositories matched `bunx`/`pnpx`, not Nx.
