# Changelog

## [2.0.1](https://github.com/pabloimrik17/monolab/compare/ts-types-v2.0.0...ts-types-v2.0.1) (2026-11-29)


### Code Refactoring

* purge comment noise from source and test files ([#464](https://github.com/pabloimrik17/monolab/issues/464)) ([0ff2cea](https://github.com/pabloimrik17/monolab/commit/0ff2ceac83b3926f20a19cfb966a01a33e823d75))

## [2.0.0](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.1.2...ts-types-v2.0.0) (2026-11-15)


### ⚠ BREAKING CHANGES

* **investlab:** watchlists saved under the old key no longer load.

### Features

* **investlab:** clean architecture layout and per-product layer lint ([#375](https://github.com/pabloimrik17/monolab/issues/375)) ([1565cec](https://github.com/pabloimrik17/monolab/commit/1565cec7c08c952dee56db451be67de21edb663c))


### Bug Fixes

* **deps:** update knip to 6.43.0 and simplify its config ([#371](https://github.com/pabloimrik17/monolab/issues/371)) ([1463f6a](https://github.com/pabloimrik17/monolab/commit/1463f6a3c3a71e0dc005a6758f5f3acb7bd059cf))
* **investlab:** return failures as Result values instead of throwing ([#395](https://github.com/pabloimrik17/monolab/issues/395)) ([61d57a5](https://github.com/pabloimrik17/monolab/commit/61d57a5282f25a12204b6878604a504648888330))

## [1.1.2](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.1.1...ts-types-v1.1.2) (2026-10-17)


### Bug Fixes

* **test:** include type tests in Vitest typechecking ([#324](https://github.com/pabloimrik17/monolab/issues/324)) ([e1d19c0](https://github.com/pabloimrik17/monolab/commit/e1d19c0a49f6de05bb3e1be398f03651169a8d61))

## [1.1.1](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.1.0...ts-types-v1.1.1) (2026-10-04)


### Code Refactoring

* **nx:** keep commands in package scripts ([31f5f8a](https://github.com/pabloimrik17/monolab/commit/31f5f8a2ed5117bd53e866eefa0af63f1e2dda0c))

## [1.1.0](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.7...ts-types-v1.1.0) (2026-07-12)


### Features

* **tooling:** adopt fallow codebase intelligence (MON-204) ([#256](https://github.com/pabloimrik17/monolab/issues/256)) ([30070f1](https://github.com/pabloimrik17/monolab/commit/30070f1c4a73cb34805ea63d3fd4e9fd636e41cd))

## [1.0.7](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.6...ts-types-v1.0.7) (2026-05-17)


### Documentation

* archived add-common-utility-types spec ([7958cc1](https://github.com/pabloimrik17/monolab/commit/7958cc1a1a858811c77477194332eac9d5847c8f))

## [1.0.6](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.5...ts-types-v1.0.6) (2025-11-15)


### Bug Fixes

* **@m0n0lab/ts-types:** fix nx package name ([d885bd6](https://github.com/pabloimrik17/monolab/commit/d885bd6badb6d1d3289ebfd27dfbf00f20599b54))
* standardize package naming to [@m0n0lab](https://github.com/m0n0lab) ([ee735c0](https://github.com/pabloimrik17/monolab/commit/ee735c0816789529377c4fde8886ac9225161b89))

## [1.0.5](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.4...ts-types-v1.0.5) (2025-11-15)


### Bug Fixes

* remove --allow-dirty and --no-git-checks flags ([68c1518](https://github.com/pabloimrik17/monolab/commit/68c1518df82597b4a0ff3fbd5b75282878cde548))

## [1.0.4](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.3...ts-types-v1.0.4) (2025-11-15)


### Documentation

* add well documented badge to all packages ([46b624a](https://github.com/pabloimrik17/monolab/commit/46b624a9d68aa17f362320ace4095d86c2f84662))

## [1.0.3](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.2...ts-types-v1.0.3) (2025-11-15)


### Documentation

* **@m0n0lab/ts-types:** updated README ([f357148](https://github.com/pabloimrik17/monolab/commit/f357148abe1af532fdaea802a61c4a1affa95154))

## [1.0.2](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.1...ts-types-v1.0.2) (2025-11-15)


### Documentation

* **@m0n0lab/ts-types:** updated README ([33c2436](https://github.com/pabloimrik17/monolab/commit/33c2436c69bf0a754c10bc1b35ca32585f49e35e))

## [1.0.1](https://github.com/pabloimrik17/monolab/compare/ts-types-v1.0.0...ts-types-v1.0.1) (2025-11-15)


### Documentation

* **@m0n0lab/ts-types:** updated README ([b14c6e4](https://github.com/pabloimrik17/monolab/commit/b14c6e44bec5fd42aed82938552071d5f256832b))

## 1.0.0 (2025-11-15)


### Features

* **@m0n0lab/ts-types:** renamed package and added utility types ([#90](https://github.com/pabloimrik17/monolab/issues/90)) ([1ecf78c](https://github.com/pabloimrik17/monolab/commit/1ecf78c502d133b99f1089983ea79b2d57f1522d))
  * `Nullable<T>`, `NonNullable<T>` - null handling types and guards
  * `Undefinable<T>`, `NonUndefinable<T>` - undefined handling types and guards
  * `Nullish<T>`, `NonNullish<T>` - null | undefined handling types and guards
  * `StrictOmit<T, K>` - omit with compile-time key validation
  * `StringKeyOf<T>` - extract string keys from object types
* migrate to Deno workspaces for JSR publishing ([3a987ac](https://github.com/pabloimrik17/monolab/commit/3a987acbd7dd66e58f08f430ff741a6ead2d3919))


### Bug Fixes

* stryker should not mutate test files ([4af7ad7](https://github.com/pabloimrik17/monolab/commit/4af7ad7c246fa47fe8183d8ee856003d1129e8e6))
* trigger release-please to process pending releases ([14df820](https://github.com/pabloimrik17/monolab/commit/14df82060ff59932bb3ec28d094f3feffee96ac9))

## Changelog
