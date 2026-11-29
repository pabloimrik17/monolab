# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1](https://github.com/pabloimrik17/monolab/compare/http-client-v1.0.0...http-client-v1.0.1) (2026-11-29)


### Code Refactoring

* purge comment noise from source and test files ([#464](https://github.com/pabloimrik17/monolab/issues/464)) ([0ff2cea](https://github.com/pabloimrik17/monolab/commit/0ff2ceac83b3926f20a19cfb966a01a33e823d75))

## [1.0.0](https://github.com/pabloimrik17/monolab/compare/http-client-v0.2.4...http-client-v1.0.0) (2026-11-15)


### ⚠ BREAKING CHANGES

* **investlab:** watchlists saved under the old key no longer load.

### Features

* **investlab:** clean architecture layout and per-product layer lint ([#375](https://github.com/pabloimrik17/monolab/issues/375)) ([1565cec](https://github.com/pabloimrik17/monolab/commit/1565cec7c08c952dee56db451be67de21edb663c))


### Bug Fixes

* **deps:** update knip to 6.43.0 and simplify its config ([#371](https://github.com/pabloimrik17/monolab/issues/371)) ([1463f6a](https://github.com/pabloimrik17/monolab/commit/1463f6a3c3a71e0dc005a6758f5f3acb7bd059cf))
* **investlab:** return failures as Result values instead of throwing ([#395](https://github.com/pabloimrik17/monolab/issues/395)) ([61d57a5](https://github.com/pabloimrik17/monolab/commit/61d57a5282f25a12204b6878604a504648888330))

## [0.2.4](https://github.com/pabloimrik17/monolab/compare/http-client-v0.2.3...http-client-v0.2.4) (2026-10-17)


### Bug Fixes

* **test:** include type tests in Vitest typechecking ([#324](https://github.com/pabloimrik17/monolab/issues/324)) ([e1d19c0](https://github.com/pabloimrik17/monolab/commit/e1d19c0a49f6de05bb3e1be398f03651169a8d61))

## [0.2.3](https://github.com/pabloimrik17/monolab/compare/http-client-v0.2.2...http-client-v0.2.3) (2026-10-04)


### Code Refactoring

* **nx:** keep commands in package scripts ([31f5f8a](https://github.com/pabloimrik17/monolab/commit/31f5f8a2ed5117bd53e866eefa0af63f1e2dda0c))

## [0.2.2](https://github.com/pabloimrik17/monolab/compare/http-client-v0.2.1...http-client-v0.2.2) (2026-05-23)


### Bug Fixes

* **release:** idempotent publish + ts-configs entry point ([c5309dd](https://github.com/pabloimrik17/monolab/commit/c5309ddd9f877f37aa73576431769ee826466786))

## [0.2.1](https://github.com/pabloimrik17/monolab/compare/http-client-v0.2.0...http-client-v0.2.1) (2026-05-17)


### Bug Fixes

* **http-client:** enable Deno sloppy-imports for JSR publish ([6940bae](https://github.com/pabloimrik17/monolab/commit/6940bae2c53e6cd507dfde2168f639e68753e824))
* **http-client:** enable Deno sloppy-imports for JSR publish ([fd4499d](https://github.com/pabloimrik17/monolab/commit/fd4499db908ebe8fe69111d45c9af70d329251d1))

## [0.2.0](https://github.com/pabloimrik17/monolab/compare/http-client-v0.1.0...http-client-v0.2.0) (2026-05-17)


### Features

* **http-client:** add package foundation ([#100](https://github.com/pabloimrik17/monolab/issues/100)) ([b31d658](https://github.com/pabloimrik17/monolab/commit/b31d6583c00067e413c68718f5adedfe70e07a88))
* **http-client:** define contract types and interfaces ([#101](https://github.com/pabloimrik17/monolab/issues/101)) ([a4e6c33](https://github.com/pabloimrik17/monolab/commit/a4e6c33ca29ce280712a4b093a5e99eacbe3091a))


### Bug Fixes

* **http-client:** add stryker config, retry tests, remove redundant name assignments ([3a418ff](https://github.com/pabloimrik17/monolab/commit/3a418fffb37c07eb5c21918e2189b9596cbc3957))
* trigger release-please to process pending releases ([14df820](https://github.com/pabloimrik17/monolab/commit/14df82060ff59932bb3ec28d094f3feffee96ac9))

## [Unreleased]

### Added

-   Initial package foundation and infrastructure
-   TypeScript configuration with composite builds
-   Vitest testing setup with coverage reporting
-   CI/CD integration with GitHub Actions
-   Codecov integration for coverage tracking
-   JSR publishing configuration
