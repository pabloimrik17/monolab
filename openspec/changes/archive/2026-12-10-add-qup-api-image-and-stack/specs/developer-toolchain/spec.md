## MODIFIED Requirements

### Requirement: Only External tools are managed by mise

`mise.toml` SHALL list only External tools. A command-line tool distributed as an npm package SHALL stay a dev dependency in `package.json`. Node and pnpm SHALL stay pinned by `.nvmrc`, `packageManager` and `engines`, and, inside an Image, by the base images of the app's Dockerfile at the same versions. They SHALL NOT appear in `mise.toml`.

#### Scenario: A tool published on npm

- **WHEN** a check needs a tool that is published as an npm package
- **THEN** it is added as a dev dependency, not to `mise.toml`

#### Scenario: Node toolchain untouched

- **WHEN** `mise.toml` is read
- **THEN** it declares neither `node` nor `pnpm`
- **AND** CI keeps reading the Node version from `.nvmrc`

#### Scenario: Node toolchain inside an Image

- **WHEN** an app's Dockerfile is read
- **THEN** its `node` base image tag carries the version in `.nvmrc`
- **AND** its `ghcr.io/pnpm/pnpm` image tag carries the pnpm version in `packageManager`
