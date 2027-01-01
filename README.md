![MonoLab](monolab-logo.png)
[![CI - Dev](https://github.com/pabloimrik17/monolab/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/pabloimrik17/monolab/actions/workflows/ci.yml)
[![CI - Main](https://github.com/pabloimrik17/monolab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pabloimrik17/monolab/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/pabloimrik17/monolab/branch/develop/graph/badge.svg?token=F5RXGDOQ8S)](https://codecov.io/gh/pabloimrik17/monolab)
[![Mutation testing badge](https://img.shields.io/endpoint?style=flat&url=https%3A%2F%2Fbadge-api.stryker-mutator.io%2Fgithub.com%2Fpabloimrik17%2Fmonolab%2Fdevelop)](https://dashboard.stryker-mutator.io/reports/github.com/pabloimrik17/monolab/develop)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Monorepo](https://img.shields.io/badge/Monorepo-Nx-blue)](https://nx.dev)
[![Nx Cloud](https://img.shields.io/badge/Nx%20Cloud-Enabled-blue?logo=nx)](https://nx.app/)
[![Node.js](https://img.shields.io/badge/Node.js-26.15.1-green?logo=node.js)](https://nodejs.org)
[![pnpm](https://img.shields.io/badge/pnpm-12.21.0-orange?logo=pnpm)](https://pnpm.io/)
![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/pabloimrik17/monolab?utm_source=oss&utm_medium=github&utm_campaign=pabloimrik17%2Fmonolab&labelColor=171717&color=FF570A&link=https%3A%2F%2Fcoderabbit.ai&label=CodeRabbit+Reviews)
[![Maintained with](https://img.shields.io/badge/Maintained%20with-❤️-red)](https://github.com/pabloimrik17/monolab)

## Published Packages

This monorepo publishes several packages to npm:

### React Hooks

**[@m0n0lab/react-hooks](https://www.npmjs.com/package/@m0n0lab/react-hooks)**

Collection of reusable React hooks.

```bash
npm install @m0n0lab/react-hooks
```

**[@m0n0lab/react-clean](https://www.npmjs.com/package/@m0n0lab/react-clean)**

Clean React components and patterns.

```bash
npm install @m0n0lab/react-clean
```

### Configuration Packages

**[@m0n0lab/ts-configs](https://www.npmjs.com/package/@m0n0lab/ts-configs)**

Shared TypeScript configurations for web and Node.js projects.

```bash
npm install -D @m0n0lab/ts-configs
```

### HTTP Clients

**[@m0n0lab/http-client](https://www.npmjs.com/package/@m0n0lab/http-client)**

Abstracted HTTP client for web and Node.js environments. Foundation package for future implementations with neverthrow and effect-ts wrappers.

```bash
npm install @m0n0lab/http-client
```

## Development Setup

### Node.js Installation

Install [nvm (Node Version Manager)](https://github.com/nvm-sh/nvm), then run this command from the repository root.

```bash
nvm install
```

The command reads `.nvmrc`, installs Node.js 26.15.1 if needed and selects it for the current shell.

### Package Manager Setup

This project uses pnpm as the package manager. To install pnpm version 12.21.0 with npm:

1. Install pnpm version 12.21.0 globally:

```bash
npm install -g pnpm@12.21.0
```

2. Verify the installation:

```bash
pnpm --version
```

The output should be `12.21.0`.

### Dev URLs

The dev servers are served over HTTPS at stable `.localhost` URLs by [portless](https://github.com/vercel-labs/portless), not on fixed ports.

| App           | URL                               | Start with                             |
| ------------- | --------------------------------- | -------------------------------------- |
| investlab     | `https://investlab.localhost`     | `pnpm investlab:dev`                   |
| investlab-api | `https://api.investlab.localhost` | `pnpm investlab:dev`                   |
| qup-web       | `https://qup.localhost`           | `pnpm qup:dev`                         |
| qup-api       | `https://api.qup.localhost`       | `pnpm qup:dev`                         |
| green-beard   | `https://green-beard.localhost`   | `pnpm nx run @m0n0lab/green-beard:dev` |

Each app's `dev` script runs its command through `portless run`.

#### One-time setup

Run these commands from the main checkout, not from a worktree that may be deleted. `pnpm install` brings portless itself, so run it first in a checkout that does not have it yet.

```bash
pnpm install
pnpm exec portless service install
pnpm exec portless trust
```

`service install` asks for your sudo password, installs the proxy as a system service on port 443 and trusts its local certificate authority. `trust` trusts that authority if it is not already trusted. Check both with `pnpm exec portless service status` and `pnpm exec portless doctor`.

The service stores absolute paths to that checkout's portless and to the Node.js that pnpm downloaded. The service runs them as root, but your user can write to them, so anything running as you (such as a malicious package's postinstall) could change them and run as root at the next restart. The private key of the local certificate authority, `~/.portless/ca-key.pem`, also belongs to your user, and the authority is not limited to `.localhost`, so anything running as you could use it, without any restart, to issue certificates that this Mac trusts for any website. Run `pnpm exec portless service install` again from the main checkout after a portless upgrade, a Node.js upgrade, or deleting `node_modules` (`pnpm monorepo:clean:hard`). When the service is down, a dev command in a terminal asks for your password ("Requesting sudo..."); without a terminal, or with Nx's terminal UI off, it fails with "Proxy is not running". On a very busy machine that error can appear although the service is up: if `pnpm exec portless service status` says it responds, run dev again instead of reinstalling.

#### Worktrees

A linked worktree gets its whole branch name in front of each URL, so that `feature/same` and `fix/same` do not share one. The name is lowercased, other characters than letters, digits and hyphens become hyphens, and repeated or outer hyphens are dropped. Branch `feature/foo` is served at `https://feature-foo.investlab.localhost`. The main checkout gets the plain URLs. This works with or without Worktrunk and needs no per-worktree configuration.

- A linked worktree on a detached HEAD, or on a branch named `main` or `master`, gets no prefix and competes for the plain URL. Use another branch or set `PORTLESS_PREFIX`.
- Two branches clash only when their names become the same after that conversion, such as `fix/a-b` and `fix/a/b`. A branch named just `api` takes the main checkout's API hostnames (`api.investlab.localhost`).
- A prefix longer than 63 characters, the DNS label limit, is cut to at most 63, ending in a short hash, so the URL still works but is harder to read.
- A dev run that was killed can leave its routes behind. `pnpm exec portless prune` removes them.
- `wt urls` lists the active URLs. Worktrunk asks you to approve the alias the first time. Without Worktrunk, run `pnpm exec portless list`.

#### Without the proxy

`PORTLESS=0 pnpm qup:dev` and `PORTLESS=0 pnpm investlab:dev` run without the proxy, on the ports used before portless: qup web 3000, qup-api 3001, investlab web 5173, investlab-api 3002.

qup-web then reads `QUP_API_URL` from `apps/qup-web/.env` (default `http://localhost:3001`). investlab reads `INVESTLAB_API_URL` from its `.env.schema` (`http://localhost:3002`). qup-web's event stream falls back to port 3001 on the page's host.

A phone on the LAN cannot open `*.localhost` URLs, including the qup session QR code. Use `PORTLESS=0` for phone testing.

#### Hot reload

Hot reload works through the URLs. Under portless, qup-web's hot-reload socket connects straight to `ws://localhost:<port>`.

Safari blocks that plain `ws://` socket from an HTTPS page, so qup-web has no hot reload in Safari. Use Chrome, or `PORTLESS=0`. investlab and green-beard hot reload works in Chrome and Safari. Firefox was not tested.

#### Rollback

`pnpm exec portless clean` stops the proxy, uninstalls the service and removes the `/etc/hosts` block. On macOS, when it says it could not remove the CA from the trust store, the CA stays trusted until you run the second command; the third then deletes the CA files that were kept.

```bash
pnpm exec portless clean
sudo security remove-trusted-cert -d ~/.portless/ca.pem
pnpm exec portless clean
```

Then revert the change. To use the URLs again instead, repeat the [one-time setup](#one-time-setup). `PORTLESS=0` is the immediate way out without a revert.

### Git hooks

`pnpm install` sets up the [husky](https://typicode.github.io/husky/) hooks. The first check that fails stops the commit or the push.

| Hook         | What it runs                                                                                                                                                                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pre-commit` | The branch name; oxfmt, markdownlint, the Renovate config validator, actionlint, zizmor and gitleaks on the staged changes; ESLint and Stylelint on the projects they affect; the fallow audit                                     |
| `commit-msg` | commitlint                                                                                                                                                                                                                         |
| `pre-push`   | gitleaks on the unpushed commits; knip on the whole repository; `typecheck` and `test:unit` of the projects affected since `origin/develop`; when `pnpm-lock.yaml` changed, OSV-Scanner, which reports advisories without blocking |

The pre-push tests need neither 1Password nor Docker. Some unit tests run in a browser: install Chromium once with `pnpm run setup:browsers`.

CI repeats these checks:

- On every pull request, the branch name, the commits and the title. A `develop` → `main` pull request skips the commits and the title, and a `backmerge/*` → `develop` one skips the commits. Both skips need the head branch in this repository. The title is checked with the pull request's number appended, as it lands on `develop`.
- On every pull request and push, oxfmt and knip on the whole repository, and `claude plugin validate --strict` on the plugin manifests.
- On pull requests that change a Renovate config file or a file that pins the validator's version (`ci.yml`, `lint-staged.config.ts`), the Renovate config validator.
- The rest of the hooks' checks: ESLint, Stylelint, markdownlint, fallow, `typecheck`, unit tests, gitleaks, actionlint, zizmor and the CVE scan.

The integration, integration-platform, type and mutation tests run only in CI.

### External tools

An external tool is a command-line program that a check runs and that is not an npm package. Node.js and pnpm are not external tools: they stay on `.nvmrc` and `packageManager`.

External tools are managed with [mise](https://mise.jdx.dev/getting-started.html). Install mise 2026.11.15 or newer.

Versions are pinned in `mise.toml` and checksums in `mise.lock`. Renovate keeps both current. The hooks run `mise install` in locked mode, check every lock platform with `mise lock --check` and resolve Gitleaks with `mise which gitleaks`. A failed install, check or lookup blocks the commit or push. CI installs all pinned tools and caches only downloads keyed by OS, architecture and the hash of `mise.lock`.

To run osv-scanner by hand:

```bash
mise install && scanner="$(mise which osv-scanner)" &&
    "$scanner" scan source -L pnpm-lock.yaml --config osv-scanner.toml
```

It exits with 1 when it finds advisories.

gitleaks runs the Secret scan. It scans staged changes in the pre-commit hook, the commits no remote has in the pre-push hook, and the full history in CI. Any finding blocks the commit, the push or the CI run.

To run it by hand:

```bash
mise install && mise lock --check && gitleaks_bin="$(mise which gitleaks)" &&
    "$gitleaks_bin" git --redact -v --no-banner --ignore-gitleaks-allow --log-opts="--remerge-diff HEAD"
```

To tell a False positive from a real credential, look at the matched line without `--redact`. A live token or key is a real credential. An identifier or test value that only fits the rule's pattern is a False positive. When in doubt, treat it as real.

To record a False positive:

- Add an `[[allowlists]]` entry to `.gitleaks.toml`.
- Set `targetRules` to the one rule that matched.
- Add a pattern for the matched text.
- Add a `description` saying why it is not a credential.

To handle a real credential found by a hook, remove it from the staged changes or the unpushed commits. That copy has not reached the remote. If the same value already appears in pushed history, treat it as exposed and follow the steps for pushed history below.

To handle a real credential found in pushed history:

- Revoke it at the provider first.
- Add its commit fingerprint (`<commit>:<file>:<rule>:<line>`) to `.gitleaksignore`, under a comment `# revoked YYYY-MM-DD: <provider, reason>`. Only that one commit is skipped, so the same credential added again fails the Secret scan.
- Remove it from the code in the same pull request. Squash and rebase merges create new commits the fingerprint does not name, so the credential must not reach `develop`.
- Never add a fingerprint without a commit (`<file>:<rule>:<line>`, as the pre-commit hook prints it): it skips that line in every commit.
- Never record a real credential as a False positive.

Pushed history is never rewritten.

actionlint runs the Workflow lint and zizmor runs the Workflow audit. Both check the workflow files staged in the pre-commit hook and every workflow in the `workflows` CI job. Any finding blocks the commit or the CI run.

The hook skips shellcheck for `run:` steps and zizmor's online audits. CI runs both.

To run them by hand from the repository root:

```bash
mise x -- actionlint -pyflakes=
GH_TOKEN=$(gh auth token) mise x -- zizmor .
```

Without a token, add `--offline` to the zizmor command. That skips the online audits, as the hook does.

On Apple Silicon, if actionlint hangs, add `-shellcheck=` to its command. CI still runs shellcheck.

Fix every finding except an Accepted finding. To record an Accepted finding, write the reason where the tool reads it:

- zizmor: add `# zizmor: ignore[<audit>] <reason>` on the line it reports.
- shellcheck: add `# shellcheck disable=SC<code> # <reason>` in the script, above the line.
- Any other actionlint finding: add an `ignore` pattern for the file path and the message to `.github/actionlint.yaml`, with a comment saying why.

## Testing

This project uses Vitest for testing with separate test types organized by purpose.

### Test Types

**Unit Tests** (`*.test.ts`, `*.test.tsx`)

- Fast, isolated tests for individual functions/components
- Run with: `pnpm run test:unit` or `pnpm run test:unit:affected`
- Watch mode: `pnpm run test:unit:watch`

**Integration Tests** (`*.integration.ts`, `*.integration.tsx`)

- Tests for module interactions and integration points
- Run with: `pnpm run test:integration` or `pnpm run test:integration:affected`
- Watch mode: `pnpm run test:integration:watch`

**Type Tests** (`*.test-d.ts`)

- Compile-time TypeScript type validation using `expectTypeOf`
- Prevents type regressions without runtime execution
- Run with: `pnpm run test:types` or `pnpm run test:types:affected`
- Watch mode: `pnpm run test:types:watch`

**Integration-platform Tests** (`*.integration-platform.ts`)

- Drive an app on its real platform (UI in a browser, or API requests)
- Run with: `pnpm run test:integration-platform` or `pnpm run test:integration-platform:affected`
- Watch mode: `pnpm run test:integration-platform:watch`

### Interactive UI Mode

Launch Vitest UI for visual test debugging:

```bash
pnpm run test:ui
```

Access the UI at `http://localhost:51204/__vitest__/`

### Running Tests

**All tests across monorepo:**

```bash
pnpm run test                # Every test type
pnpm run test:unit           # All unit tests
pnpm run test:integration    # All integration tests
pnpm run test:types          # All type tests
pnpm run test:integration-platform  # All integration-platform tests
```

**Affected tests only (based on git changes):**

```bash
pnpm run test:affected
pnpm run test:unit:affected
pnpm run test:integration:affected
pnpm run test:types:affected
pnpm run test:integration-platform:affected
```

**Per-package tests:**

Each test type a package has comes with `:changed` (only tests related to
uncommitted changes) and `:watch` variants, plus `:coverage` when it runs code
(not type tests), e.g. `test:integration:changed`. `test`, `test:changed`,
`test:coverage` and `test:watch` run every test type of the package at once.

- `:last-failed` reruns the tests that failed last, except type tests; exit 0 can mean no test ran.
- `:since-last-run` reruns the test files affected since they last ran. Browser and type tests always rerun, so react-hooks and react-clean have only the all-kinds `test:since-last-run`.

```bash
pnpm --filter @m0n0lab/react-hooks run test
pnpm --filter @m0n0lab/react-hooks run test:unit:changed
pnpm --filter @m0n0lab/react-hooks run test:integration
```

### Writing Tests

**Unit Test Example:**

```typescript
// src/hooks/use-mount.test.ts
import { renderHook } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { useMount } from "./use-mount.js";

test("calls callback on mount", () => {
    const callback = vi.fn();
    renderHook(() => useMount(callback));
    expect(callback).toHaveBeenCalledTimes(1);
});
```

**Type Test Example:**

```typescript
// src/hooks/use-mount.test-d.ts
import { expectTypeOf } from "vitest";
import { useMount } from "./use-mount.js";

expectTypeOf(useMount).parameter(0).toBeFunction();
expectTypeOf(useMount).returns.toBeVoid();
```

**Integration Test Example (React):**

```typescript
// src/hooks/use-mount.integration.tsx
import { render } from "@testing-library/react";
import { expect, test } from "vitest";

test("hook executes in real browser", () => {
    const { getByTestId } = render(<TestComponent />);
    expect(getByTestId("status")).toBeDefined();
    // Verify actual browser environment
    expect(typeof window).toBe("object");
});
```

### Configuration

- **Project configs**: `packages/*/vitest.config.ts`, `apps/*/vitest.config.ts`
- **Shared settings**: `@m0n0lab/vitest-config` (`restoreMocks`,
  `unstubEnvs`, `unstubGlobals`, `maxConcurrency: 10`), merged into every
  config with `mergeConfig(sharedConfig, ...)`
- **Browser mode**: `headlessChromium()` from `@m0n0lab/vitest-config/browser`
- **Type tests**: `typesProject()` from `@m0n0lab/vitest-config`

### CI Testing

Tests run automatically in CI via Nx Cloud distribution:

- Pull Requests: Affected tests only (coverage thresholds disabled)
- Main/Develop: All tests with full coverage enforcement
- Distributed across 3 agents for optimal performance

## Quality & Testing

### Recorded ESLint hits

Each package with a `lint:eslint` script records the ESLint hits it still has in `eslint-suppressions.json`, as a count per file and rule. Lint passes with those hits; a file with more hits of a rule than its count fails.

`lint:eslint`, `lint:eslint:fix` and the pre-commit hook lower the counts by themselves when you fix a recorded hit. The hook leaves the updated `eslint-suppressions.json` unstaged: commit it yourself, in a later commit. CI fails while a branch leaves a lowered count uncommitted.

### Mutation Testing

[![Mutation testing badge](https://img.shields.io/endpoint?style=flat&url=https%3A%2F%2Fbadge-api.stryker-mutator.io%2Fgithub.com%2Fpabloimrik17%2Fmonolab%2Fdevelop)](https://dashboard.stryker-mutator.io/reports/github.com/pabloimrik17/monolab/develop)

This project uses [Stryker Mutator](https://stryker-mutator.io/) for mutation
testing to validate the quality of our test suites. Mutation testing introduces
deliberate bugs (mutations) into the code and verifies that tests fail
appropriately, ensuring tests actually catch bugs beyond just achieving code
coverage.

#### Available Commands

Run mutation testing on all packages:

```bash
pnpm exec nx run-many -t test:mutation
```

Run mutation testing on affected packages only:

```bash
pnpm exec nx affected -t test:mutation
```

Run mutation testing on a specific package:

```bash
pnpm exec nx run @monolab/react-hooks:test:mutation
```

View HTML report for a package:

```bash
pnpm exec nx run @monolab/react-hooks:test:mutation:report
```

#### Mutation Score Interpretation

Mutation scores indicate the percentage of mutations that were detected
(killed) by tests:

- **High (80-100%)**: Excellent test quality, most edge cases covered
- **Medium (60-79%)**: Good test quality, some improvements possible
- **Low (0-59%)**: Weak test quality, significant gaps in test coverage

Each package has graduated thresholds based on complexity:

- **React packages** (react-hooks, react-clean): 80% high / 65% low / 60% break
- **Config packages** (ts-configs, ts-types): 70% high / 50% low / 50% break

#### CI Behavior

Mutation testing runs automatically in CI with the following behavior:

- **Execution**: Affected projects on every pull request; all projects on pushes to `main` and `develop`
- **Incremental Mode**: Reuses results from previous runs to minimize execution
  time
- **Caching**: Incremental cache is restored on every run with multi-level
  fallback strategy, and saved only on pushes to `main` and `develop`
- **Dashboard**: Results of pushes to `main` and `develop` are uploaded to
  [Stryker Dashboard](https://dashboard.stryker-mutator.io/reports/github.com/pabloimrik17/monolab/develop)
  for historical tracking
- **Artifacts**: Mutation reports are uploaded as CI artifacts for 30 days on
  pushes to `main` and `develop`

#### Local Development

First run initializes the incremental cache and may take 10-30 minutes per
package. Subsequent runs reuse the cache and only test changed code,
significantly reducing execution time.

Reports are generated at `packages/*/reports/mutation/index.html` and can be
viewed in your browser.

## Contributing

### Commit Message Convention

This project uses [Conventional Commits](https://www.conventionalcommits.org/)
to automatically generate changelogs and determine version bumps. All commits
must follow this format:

```text
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

#### Commit Types

- **feat**: A new feature (triggers MINOR version bump)
- **fix**: A bug fix (triggers PATCH version bump)
- **docs**: Documentation only changes
- **style**: Code style changes (formatting, missing semicolons, etc.)
- **refactor**: Code changes that neither fix a bug nor add a feature
- **perf**: Performance improvements
- **test**: Adding or updating tests
- **build**: Changes to build system or dependencies
- **ci**: Changes to CI configuration files and scripts
- **chore**: Other changes that don't modify src or test files

#### Breaking Changes

To trigger a MAJOR version bump, add `BREAKING CHANGE:` in the commit footer
or append `!` after the type/scope. Below 1.0.0, a breaking change bumps the
MINOR version instead (0.4.1 → 0.5.0). To release 1.0.0, land a commit that
touches only that package and ends with the footer `Release-As: 1.0.0` (see
[`RELEASE.md`](./RELEASE.md)).

```text
feat(api)!: remove deprecated endpoint

BREAKING CHANGE: The /v1/old-endpoint has been removed.
Use /v2/new-endpoint instead.
```

#### Scope

The scope should be the package name without the `@m0n0lab/` prefix:

- `react-hooks`
- `react-clean`
- `ts-configs`
- `ts-types`

#### Examples

```bash
# Feature addition (minor version bump)
feat(react-hooks): add useWillUnmount hook

# Bug fix (patch version bump)
fix(react-hooks): prevent memory leak in useDidMount

# Breaking change (major version bump, minor below 1.0.0)
feat(ts-configs)!: require Node.js 24.12.0 or higher

BREAKING CHANGE: Dropped support for Node.js versions below 24.12.0

# Documentation update (no version bump)
docs(react-clean): improve usage examples in README

# Multiple packages
feat(react-hooks,react-clean): add TypeScript 5.9 support
```

### Release Process

This project uses [release-please](https://github.com/googleapis/release-please)
to automate versioning and publishing.

> Plugin releases under `claude-plugins/` follow a separate but related flow
> (git tags formatted `{plugin-name}--v{version}` instead of registry
> publication). See [`RELEASE.md`](./RELEASE.md) for the plugin tag
> convention, conventional-commit mapping, and the `develop → main` cadence.

#### How It Works

1. **Develop & Commit**: Make changes and commit using conventional commits
2. **Automatic PR Creation**: release-please analyzes commits and
   creates/updates a "Release PR"
3. **Review Release PR**: The PR shows version bumps and changelog entries
   for affected packages
4. **Merge to Publish**: Merging the Release PR triggers automatic publishing
   to npm

#### Release PR

When commits are pushed to `main`, release-please automatically:

- Calculates version bumps based on conventional commits
- Updates `package.json` versions
- Generates/updates `CHANGELOG.md` for each package
- Updates `.release-please-manifest.json`
- Creates or updates a single Release PR with all changes

The Release PR title follows the pattern: `chore(main): release packages`

#### Publishing Workflow

When the Release PR is merged:

1. **npm Publishing**: Packages are built and published to npm
    - Build generates `dist/` artifacts
    - Uses `pnpm publish`, which automatically transforms `workspace:*` into
      semver ranges
    - Provenance attestation via OIDC authentication
    - Versions already on npm are skipped, so re-running the workflow is safe
2. **GitHub Releases**: release-please creates GitHub releases with changelogs
   and tags

**Important**:

- npm uses OIDC Trusted Publishers (no secrets/tokens needed once the
  package's trusted publisher is configured; see
  [First Release](#6-first-release))
- pnpm automatically transforms workspace protocol dependencies to proper semver

#### Workspace Protocol Dependencies

**For Internal Dependencies:**

Use the `workspace:*` protocol in `package.json` for dependencies on other
monorepo packages:

```json
{
    "dependencies": {
        "@m0n0lab/react-hooks": "workspace:*",
        "@m0n0lab/ts-types": "workspace:*"
    }
}
```

**Why this works:**

- **Development**: pnpm links packages locally for fast iteration
- **Publishing to npm**: pnpm automatically transforms `workspace:*` →
  `^X.Y.Z` (published version)
- **No manual updates**: Dependency versions stay in sync automatically

**Important**: Never manually update internal dependency versions - the
workspace protocol and publishing tools handle this automatically.

### Adding a New Package

To add a new package to the automated release system:

#### 1. Create Package Structure

```bash
# Create package directory
mkdir -p packages/my-package

# Initialize package.json
cd packages/my-package
```

#### 2. Configure package.json

```json
{
    "name": "@m0n0lab/my-package",
    "version": "0.0.0",
    "type": "module",
    "repository": {
        "type": "git",
        "url": "https://github.com/pabloimrik17/monolab.git",
        "directory": "packages/my-package"
    },
    "engines": {
        "node": ">=22.0.0"
    },
    "publishConfig": {
        "access": "public",
        "registry": "https://registry.npmjs.org/"
    }
}
```

**Important**: Set initial version to `0.0.0` (release-please will bump it
on first release).

#### 3. Update release-please-config.json

Add your package to the `packages` section:

```json
{
    "packages": {
        "packages/my-package": {
            "release-type": "node",
            "package-name": "@m0n0lab/my-package",
            "changelog-path": "CHANGELOG.md"
        }
    }
}
```

release-please bumps the `package.json` version and updates `CHANGELOG.md`.

#### 4. Update .release-please-manifest.json

Add the initial version:

```json
{
    "packages/my-package": "0.0.0"
}
```

#### 5. Configure Nx Project

Create or update `packages/my-package/project.json`:

```json
{
    "name": "@m0n0lab/my-package",
    "sourceRoot": "packages/my-package/src",
    "projectType": "library",
    "tags": ["type:library"]
}
```

#### 6. First Release

1. Commit your new package with a conventional commit:

    ```bash
    git add .
    git commit -m "feat(my-package): add new package"
    git push origin develop
    ```

2. Merge to `main` branch

3. Wait for release-please to create a Release PR

4. Bootstrap npm trusted publishing. npm only lets you configure a trusted
   publisher on a package that already exists, so CI cannot publish a
   brand-new package:
    - Publish an empty `0.0.0` placeholder while logged in to npm:
      `npx setup-npm-trusted-publish @m0n0lab/my-package`
    - Configure the trusted publisher with `publish` allowed (requires
      account-level 2FA on npm):
      `npx npm@latest trust github @m0n0lab/my-package --file release-please.yml --repo pabloimrik17/monolab --allow-publish`

5. Review and merge the Release PR to publish, within 2 days of step 4
   (unused trusted publisher configurations expire). The first real version
   is published from CI with provenance, like every later release.

6. Deprecate the placeholder:
   `npm deprecate @m0n0lab/my-package@0.0.0 "Placeholder for trusted publishing setup"`

### Manual Recovery Procedures

If publishing fails, follow these recovery steps:

#### Failed npm Publish

If npm publish fails for a package:

```bash
# 1. Verify the package version that failed
cat packages/<package>/package.json

# 2. Build the package
pnpm exec nx run @m0n0lab/<package>:build

# 3. Manually publish to npm using pnpm (transforms workspace:*)
cd packages/<package>
pnpm publish --access public
```

**Note**: Use `pnpm publish` (not `npm publish`) to ensure workspace:\*
dependencies are transformed correctly.

#### Complete Publish Failure

If every package fails to publish:

1. **Check workflow logs**: Review GitHub Actions logs for the specific
   error
2. **Verify authentication**: Ensure OIDC Trusted Publishers are configured
   correctly in npm
3. **Check package validity**: Run local builds and tests
4. **Manual publish**: Follow the steps above for each package
5. **Update manifest**: Manually update `.release-please-manifest.json` to
   reflect published versions

#### Rollback a Release

If you need to unpublish a bad release (npm allows it only within 72 hours):

```bash
npm unpublish @m0n0lab/<package>@<version>
```

**Important**: Avoid unpublishing if possible. Instead, revert the change and
publish a new patch/minor version with the fix:

```bash
git revert --no-commit <bad-commit>
# or, if the change landed via a merge commit:
git revert --no-commit -m 1 <bad-merge-commit>
git commit -m "fix(<package>): revert breaking change"
# Follow normal release process
```
