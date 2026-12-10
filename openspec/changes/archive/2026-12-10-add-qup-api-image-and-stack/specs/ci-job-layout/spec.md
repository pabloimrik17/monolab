## ADDED Requirements

### Requirement: The build job builds app Images without pushing

The build job SHALL run `docker:build` for the affected projects on a pull request and for every project on a push, with Docker available on the runner. It SHALL NOT log in to a registry or push an Image.

#### Scenario: Pull request touching qup-api or a dependency

- **WHEN** a pull request changes `apps/qup-api` or a workspace package qup-api depends on
- **THEN** the build job builds the qup-api Image
- **AND** a build failure fails the build job and the `main` check

#### Scenario: Pull request touching no app with an Image

- **WHEN** a pull request changes only a project that neither has an Image nor is a dependency of one
- **THEN** no Image is built

#### Scenario: No publishing

- **WHEN** `.github/workflows/ci.yml` is read
- **THEN** no step runs `docker login` or `docker push`, or passes `--push` to a build
