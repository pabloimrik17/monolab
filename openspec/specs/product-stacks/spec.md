# product-stacks Specification

## Purpose

TBD - created by archiving change add-qup-api-image-and-stack. Update Purpose after archive.

## Requirements

### Requirement: Each product has one Stack compose file

Each product SHALL have one compose file that starts its Stack, next to its API, or next to its app while the product has no API: the qup Stack is `apps/qup-api/docker-compose.yml`. The file SHALL start the product's services, a one-shot `migrate` service and its apps, and SHALL default to development mode.

#### Scenario: Start the qup Stack

- **WHEN** `docker compose up --watch` runs in `apps/qup-api` with `API_ADMIN_PIN` set in `apps/qup-api/.env`
- **THEN** postgres starts and becomes healthy
- **AND** `migrate` applies qup-data's migrations and exits successfully
- **AND** qup-api starts from its `dev` target and serves on port 3001

#### Scenario: Missing admin PIN

- **WHEN** `API_ADMIN_PIN` is set neither in the environment nor in `apps/qup-api/.env`
- **THEN** `docker compose` refuses to start and names the missing variable

### Requirement: Migrations run as a one-shot service

The Stack SHALL run its database migrations in a `migrate` service built from the Image's build stage. The service SHALL wait for the database to be healthy, and the API SHALL start only after `migrate` completes successfully.

#### Scenario: Migration fails

- **WHEN** `migrate` exits with a non-zero code
- **THEN** the API does not start
- **AND** postgres keeps running

#### Scenario: Restart with no new migration

- **WHEN** the Stack is started again with every migration already applied
- **THEN** `migrate` exits successfully without changing the schema and the API starts

### Requirement: Compose Watch drives the development loop

In development mode, the API service SHALL declare Compose Watch rules: its own sources are synced into the running container, which reloads; a change to a workspace package it depends on, to a `package.json` or to the lockfile rebuilds and recreates the service. The Stack SHALL NOT bind-mount the repository or `node_modules`.

#### Scenario: Edit an API source file

- **WHEN** a file under `apps/qup-api/src` changes while `docker compose up --watch` runs
- **THEN** the change is synced into the API container and qup-api restarts with it, without an Image rebuild

#### Scenario: Edit a workspace dependency

- **WHEN** a file under `packages/qup-domain/src`, `packages/qup-data/src` or `packages/qup-shared/src` changes while the Stack is watched
- **THEN** the API's `dev` Image is rebuilt and the service recreated with the change

#### Scenario: Dependency change

- **WHEN** `pnpm-lock.yaml` or a `package.json` the API depends on changes while the Stack is watched
- **THEN** the API's `dev` Image is rebuilt and the service recreated

### Requirement: A prod overlay runs the Stack in production mode

Each Stack SHALL have a `compose.prod.yaml` overlay, next to its compose file, that switches every app to its `prod` target. The services, the `migrate` service and the start order SHALL stay the same in both modes.

#### Scenario: Start in production mode

- **WHEN** `docker compose -f docker-compose.yml -f compose.prod.yaml up` runs in `apps/qup-api`
- **THEN** postgres and `migrate` run as in development
- **AND** qup-api runs from its `prod` target, as user `node`

#### Scenario: No watch in production mode

- **WHEN** the Stack runs with `compose.prod.yaml`
- **THEN** no source is synced into the API container
