# Proposal

## Why

`apps/qup-api/docker-compose.yml` builds `apps/qup-api/Dockerfile`, which does not exist. No monolab app has an Image. The hadolint pilot (beads `agentic-task-6c2p.80`) needs a real Dockerfile, and the trivy pilot (beads `agentic-task-6c2p.93`) needs a real Image. qup-api goes first, so this change also sets the conventions that qup-web, investlab-api, investlab and green-beard copy in their own subtasks. Task: beads `agentic-task-6c2p.67.1`, under the Docker pilot beads `agentic-task-6c2p.67`.

## What Changes

- **qup-api Image.** Add `apps/qup-api/Dockerfile`, built from the repository root, with a `dev` and a `prod` target:
    - Base `node:26.13.1-trixie-slim`, pinned by tag and digest. pnpm is copied from `ghcr.io/pnpm/pnpm:12.21.0`, also digest-pinned.
    - A build stage installs the workspace offline from the lockfile, builds qup-api through Nx, and prunes it with `pnpm deploy --prod`.
    - `prod` holds only the deployed output. It runs as the `node` user, with no pnpm, no `drizzle-kit` and no `.env`.
    - `dev` runs qup-api's `dev` command.
- **Root `.dockerignore`.** Shared by every app's build context. It keeps `.env` files, `node_modules`, build output, caches and VCS data out of the context.
- **`docker:build` script** in `apps/qup-api/package.json`, which builds both targets. Shared Nx inputs and cache for the target go in `nx.json` `targetDefaults`, so later apps add only the script.
- **CI.** The build job runs `docker:build` for affected projects on pull requests and for every project on pushes. It pushes no Image.
- **qup Stack.** `apps/qup-api/docker-compose.yml` becomes the qup Stack:
    - postgres.
    - A one-shot `migrate` service that runs qup-data's `db:migrate` from the build stage.
    - The API, which starts only once `migrate` succeeds.
    - Compose Watch for the dev loop, started with `docker compose up --watch`.
    - A `compose.prod.yaml` overlay that switches the API to its `prod` target.
- **Renovate.** Renovate's `group:nodeJs` (from `config:best-practices`) already updates the Node base image together with `.nvmrc` and `engines.node`. A new package rule groups `ghcr.io/pnpm/pnpm` with `packageManager` and `engines.pnpm`.
- **`files` field.** `apps/qup-api`, `packages/qup-domain` and `packages/qup-data` gain a `files` field, so `pnpm deploy` copies their `dist`. This changes no export and no published package.

## Capabilities

### New Capabilities

- `app-images`: how an app's Image is built and kept current: Dockerfile location and targets, base-image pinning, the `prod` target's contents and user, what never enters an Image, the `docker:build` script, and Renovate updates kept in step with the Node toolchain.
- `product-stacks`: how a product's Stack runs through compose: development by default with Compose Watch, a `compose.prod.yaml` overlay for production mode, and migrations as a one-shot service before the API starts.

### Modified Capabilities

- `ci-task-caching`: `docker:build` joins the cached targets.
- `ci-job-layout`: the build job also builds the Images of affected apps, and pushes none. This is an added requirement; the job list is left to `add-workflow-lint-and-audit`, which modifies it.
- `developer-toolchain`: Node and pnpm are also pinned by each app's Dockerfile base images, beside `.nvmrc`, `packageManager` and `engines`.

## Impact

- New files:
    - `apps/qup-api/Dockerfile`
    - `apps/qup-api/compose.prod.yaml`
    - `.dockerignore`
- Changed files:
    - `apps/qup-api/docker-compose.yml`
    - `apps/qup-api/package.json` (`docker:build`, `files`)
    - `packages/qup-domain/package.json` and `packages/qup-data/package.json` (`files`)
    - `nx.json` (`docker:build` target default)
    - `.github/workflows/ci.yml` (build job step)
    - `renovate.json` (pnpm group)
    - `apps/qup-api/.env.example` (how to start the Stack)
- `ci.yml` is an Nx shared global, so this pull request's CI marks every project affected and builds the qup-api Image.
- Developers need Docker with Compose 2.24.7 or later for `up --watch`. Nothing changes for anyone who runs qup outside Docker.
- No package export, peer dependency or published package changes.
- Terms: Image and Stack, in the Tooling section of the [Workspace glossary](../../../docs/GLOSSARY.md).
