# app-images Specification

## Purpose

TBD - created by archiving change add-qup-api-image-and-stack. Update Purpose after archive.

## Requirements

### Requirement: Each app has one Dockerfile with dev and prod targets

An app with an Image SHALL have one `apps/<app>/Dockerfile`, built with the repository root as its context. It SHALL define a `dev` target and a `prod` target, and `prod` SHALL be the default target. qup-api is the first app with an Image.

#### Scenario: Build the default target

- **WHEN** `docker build -f apps/qup-api/Dockerfile .` runs at the repository root with no `--target`
- **THEN** it builds the `prod` target of the qup-api Image

#### Scenario: Build the dev target

- **WHEN** the same command runs with `--target dev`
- **THEN** it builds an Image whose default command starts qup-api's `dev` script

### Requirement: Base images are pinned by tag and digest

Every `FROM` and every `COPY --from` that names an external image SHALL name it by tag and `@sha256` digest. Node SHALL come from the official `node` Debian slim image, and pnpm SHALL come from the official `ghcr.io/pnpm/pnpm` image.

#### Scenario: Dockerfile inspection

- **WHEN** `apps/qup-api/Dockerfile` is read
- **THEN** every external image reference has the form `<image>:<tag>@sha256:<digest>`
- **AND** no line installs Node or pnpm from npm, corepack or a download script

### Requirement: Image toolchain matches the Node toolchain

The Node version in a base image tag SHALL equal `.nvmrc` and the root `engines.node`, and the pnpm image tag SHALL equal the root `packageManager` pnpm version. Renovate SHALL propose a Node update to the base image in the same pull request as `.nvmrc` and `engines.node`, and a pnpm update to the pnpm image in the same pull request as `packageManager` and `engines.pnpm`.

#### Scenario: New Node release

- **WHEN** Renovate finds a new Node version that passes the release age and schedule
- **THEN** it opens one pull request that changes `.nvmrc`, `engines.node` and the `node` image tag and digest together

#### Scenario: New pnpm release

- **WHEN** Renovate finds a new pnpm version that passes the release age and schedule
- **THEN** it opens one pull request that changes `packageManager`, `engines.pnpm` and the `ghcr.io/pnpm/pnpm` image tag and digest together

#### Scenario: Digest-only update

- **WHEN** a base image tag is re-published with a new digest
- **THEN** Renovate opens a pull request that changes only that digest

### Requirement: The prod target carries only what the app runs

The `prod` target SHALL contain the app's built output and its production dependencies, pruned by `pnpm deploy --prod`, and SHALL start the app with `node` directly. It SHALL run as the non-root `node` user and SHALL NOT contain pnpm, dev dependencies such as `drizzle-kit`, the app's sources or tests.

#### Scenario: Running user

- **WHEN** a container starts from the qup-api `prod` Image
- **THEN** its process runs as user `node`, not root

#### Scenario: No build tooling

- **WHEN** the qup-api `prod` Image is inspected
- **THEN** `pnpm` is not on its `PATH` and no `drizzle-kit` package is in its `node_modules`

#### Scenario: Workspace dependencies resolve

- **WHEN** the qup-api `prod` Image starts with a reachable database and the required environment
- **THEN** qup-api serves requests, with `@m0n0lab/qup-domain`, `@m0n0lab/qup-data` and `@m0n0lab/qup-shared` resolved from their built output

### Requirement: No secret or env file enters an Image

The build context SHALL exclude every `.env` file except committed templates such as `.env.example` and `.env.schema`, and no Image layer SHALL hold a token, password or other secret. Secrets SHALL reach a container only as environment variables at run time.

#### Scenario: Local env file present

- **WHEN** `apps/qup-api/.env` exists on the developer's machine and the Image is built
- **THEN** no layer of either target contains that file

#### Scenario: Build in CI

- **WHEN** CI builds an Image
- **THEN** no CI secret, such as `CODECOV_TOKEN` or the Nx Cloud token, is passed to the build

### Requirement: docker:build builds an app's Image

Each app with an Image SHALL have a `docker:build` script in its `package.json` that builds the `dev` and `prod` targets of its Image with local tags and pushes nothing. The Nx target SHALL be cached, with inputs covering the app and its workspace dependencies, the Dockerfile, the root `.dockerignore`, the lockfile, the workspace settings and `patches/`.

#### Scenario: Build locally

- **WHEN** `pnpm nx run @m0n0lab/qup-api:docker:build` runs with Docker available
- **THEN** both targets of the qup-api Image build and are tagged locally
- **AND** nothing is pushed to any registry

#### Scenario: Dependency change

- **WHEN** a source file of `@m0n0lab/qup-domain` changes
- **THEN** `docker:build` of qup-api is no longer served from the Nx cache
