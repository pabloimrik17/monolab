# Changelog

## [2.0.1](https://github.com/pabloimrik17/monolab/compare/experiments--v2.0.0...experiments--v2.0.1) (2026-11-29)


### Code Refactoring

* purge comment noise from source and test files ([#464](https://github.com/pabloimrik17/monolab/issues/464)) ([0ff2cea](https://github.com/pabloimrik17/monolab/commit/0ff2ceac83b3926f20a19cfb966a01a33e823d75))

## [2.0.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.7.0...experiments--v2.0.0) (2026-11-15)


### ⚠ BREAKING CHANGES

* **investlab:** watchlists saved under the old key no longer load.

### Features

* **investlab:** clean architecture layout and per-product layer lint ([#375](https://github.com/pabloimrik17/monolab/issues/375)) ([1565cec](https://github.com/pabloimrik17/monolab/commit/1565cec7c08c952dee56db451be67de21edb663c))

## [1.7.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.6.0...experiments--v1.7.0) (2026-10-04)


### Features

* **experiments:** add knowledge commands and knowledge_root config ([f66b02a](https://github.com/pabloimrik17/monolab/commit/f66b02ac52346bcb8290b6dd6f09151a9a91324c))
* **experiments:** add persist and recall run knowledge skills ([8f244f1](https://github.com/pabloimrik17/monolab/commit/8f244f191217a9298bfacbacd3fff20ea24e5293))
* **experiments:** add run knowledge scripts ([c7dcb7b](https://github.com/pabloimrik17/monolab/commit/c7dcb7b0f143558d946c73fa9fad1fcf81c22f99))
* **experiments:** persist applied deep runs as a reusable knowledge base ([9dc2aa2](https://github.com/pabloimrik17/monolab/commit/9dc2aa2d3ee1e0cf09da300bb0d8a93d05458e51))
* **experiments:** wire run knowledge into the deep update flow ([8e4e528](https://github.com/pabloimrik17/monolab/commit/8e4e52827f6323f2194fc734dd14bf32b66105f1))


### Bug Fixes

* apply CodeRabbit auto-fixes ([73d1da5](https://github.com/pabloimrik17/monolab/commit/73d1da58262cf712f6159be9c1b3d189c5060d55))
* apply CodeRabbit auto-fixes ([0076c96](https://github.com/pabloimrik17/monolab/commit/0076c96f18d427b57cf36ef7dbdb5dce6a1ad81f))
* apply CodeRabbit auto-fixes ([507455c](https://github.com/pabloimrik17/monolab/commit/507455cac1490188da4cc00959febef66c0abeb8))
* **experiments:** harden run knowledge workflow ([68931d1](https://github.com/pabloimrik17/monolab/commit/68931d10473492760211dabc1850a4246a77390d))


### Documentation

* **experiments:** clarify knowledge root setting ([91677d6](https://github.com/pabloimrik17/monolab/commit/91677d6ba80878a5631a20bd6c42bc15aecf79f3))


### Code Refactoring

* **experiments:** trim knowledge comments ([833fad2](https://github.com/pabloimrik17/monolab/commit/833fad22f2f49c6e57bbb7889d3799e20581ea61))

## [1.6.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.5.0...experiments--v1.6.0) (2026-09-16)


### Features

* **experiments:** comment discipline skills and purge command ([#288](https://github.com/pabloimrik17/monolab/issues/288)) ([0145297](https://github.com/pabloimrik17/monolab/commit/0145297bd1f6b1dc2833d8e357e17b4d46f9351b))

## [1.5.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.4.0...experiments--v1.5.0) (2026-07-12)


### Features

* **experiments:** clamp scan-npm-updates targets to policy invariants ([#247](https://github.com/pabloimrik17/monolab/issues/247), [#251](https://github.com/pabloimrik17/monolab/issues/251)) ([#262](https://github.com/pabloimrik17/monolab/issues/262)) ([2a9ad73](https://github.com/pabloimrik17/monolab/commit/2a9ad7366711c0217a72ed5d3dc56f3c1ce97291))
* **experiments:** improve deep update family performance ([#265](https://github.com/pabloimrik17/monolab/issues/265)) ([5dfae1d](https://github.com/pabloimrik17/monolab/commit/5dfae1db8208dc8dba73ba726185c4ba18d26f6c))
* **experiments:** recognize .dvmrc Deno runtime surface in engines tooling ([#260](https://github.com/pabloimrik17/monolab/issues/260)) ([c56f1f5](https://github.com/pabloimrik17/monolab/commit/c56f1f5bb562e0164dd300c19e07aded3229def8))
* support pnpm named catalogs in npm-update scan/apply ([a567925](https://github.com/pabloimrik17/monolab/commit/a567925da1271394c60a69eb7f3b0324bbcb039c))


### Bug Fixes

* **experiments:** relax update hard-rule tests/lint/build ban ([#263](https://github.com/pabloimrik17/monolab/issues/263)) ([c2135e9](https://github.com/pabloimrik17/monolab/commit/c2135e9ac9e5faf1e4024bdb5653cd4abb3e09f8))

## [1.4.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.3.0...experiments--v1.4.0) (2026-07-06)


### Features

* **experiments:** support Bun catalogs in npm-update scan/apply ([1b69004](https://github.com/pabloimrik17/monolab/commit/1b690041a53142b95a0c48e42c1f7eb8a2c4dd0a))
* **experiments:** support Bun catalogs in npm-update scan/apply ([58ed285](https://github.com/pabloimrik17/monolab/commit/58ed285a6e638777b1d752652ed28fefaf659bd7)), closes [#228](https://github.com/pabloimrik17/monolab/issues/228)


### Bug Fixes

* **experiments:** address CodeRabbit review on bun-catalog PR ([ed4716c](https://github.com/pabloimrik17/monolab/commit/ed4716c9ed52cec8dd9d1dd23cefdf8b9dbf8eb7))


### Documentation

* **experiments:** fix commander-update empty-registry hint and registry-contract link ([cb71e1b](https://github.com/pabloimrik17/monolab/commit/cb71e1b7cf907503879de184bc2d044834f77f25))

## [1.3.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.2.0...experiments--v1.3.0) (2026-06-14)


### Features

* **experiments:** add /experiments:commander-config-add command ([#235](https://github.com/pabloimrik17/monolab/issues/235)) ([2afee99](https://github.com/pabloimrik17/monolab/commit/2afee9935274b764d7d2b37b04a724ec025bcbc8))
* **experiments:** engines update cascade — npm/commander update-engines ×4 (MON-201) ([#234](https://github.com/pabloimrik17/monolab/issues/234)) ([95de57d](https://github.com/pabloimrik17/monolab/commit/95de57de62c6393a2a1a67af1df7688cda8873b1))
* **experiments:** major update cascade — npm/commander update-major ×4 (MON-202) ([#230](https://github.com/pabloimrik17/monolab/issues/230)) ([23bc105](https://github.com/pabloimrik17/monolab/commit/23bc10513f55acf70f21d887785cd91a6c36dffa))

## [1.2.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.1.0...experiments--v1.2.0) (2026-06-07)


### Features

* **experiments:** minor update cascade + shared apply-npm-updates skill ([202f188](https://github.com/pabloimrik17/monolab/commit/202f1881710c216cd2aaca61be196827f80ccc1a))
* **experiments:** minor update cascade + shared apply-npm-updates skill ([cb6ffbd](https://github.com/pabloimrik17/monolab/commit/cb6ffbdca97dc9c6e353fdf8b8cfd42491353c87))


### Documentation

* **experiments:** apply CodeRabbit review fixes (PR [#229](https://github.com/pabloimrik17/monolab/issues/229)) ([12807f1](https://github.com/pabloimrik17/monolab/commit/12807f14f49679bc30c9bc3a820ecf80a862b0ae))

## [1.1.0](https://github.com/pabloimrik17/monolab/compare/experiments--v1.0.0...experiments--v1.1.0) (2026-05-24)


### Features

* **commander:** graduate commander to its own plugin ([#221](https://github.com/pabloimrik17/monolab/issues/221)) ([fad82da](https://github.com/pabloimrik17/monolab/commit/fad82da0c866bf9fbaf355c433e1c9035eaaf6d8))

## [1.0.0](https://github.com/pabloimrik17/monolab/compare/experiments--v0.8.0...experiments--v1.0.0) (2026-05-17)


### ⚠ BREAKING CHANGES

* **plugins:** experiments:plugin-version-bump skill removed. Plugin bumps now driven by conventional commits via release-please.

### Features

* added new experiments plugin ([#124](https://github.com/pabloimrik17/monolab/issues/124)) ([2164e85](https://github.com/pabloimrik17/monolab/commit/2164e85b2c3449ed9a06af710d89df15c7da535f))
* added ralph loop scaffolding ([#127](https://github.com/pabloimrik17/monolab/issues/127)) ([674a329](https://github.com/pabloimrik17/monolab/commit/674a329545ce705086cf46444ff8747db76015e4))
* **experiments:** /experiments:commander-update command (MON-131) ([#205](https://github.com/pabloimrik17/monolab/issues/205)) ([c8aad20](https://github.com/pabloimrik17/monolab/commit/c8aad20475c04ed04f71ffb8151a8b7ca56dad64))
* **experiments:** /experiments:commander-update-deep-patch command (MON-199) ([#206](https://github.com/pabloimrik17/monolab/issues/206)) ([09f0249](https://github.com/pabloimrik17/monolab/commit/09f0249c0aff742a4547ae9c4de09a3f8c4a3f49))
* **experiments:** /experiments:commander-update-patch command (MON-194) ([#202](https://github.com/pabloimrik17/monolab/issues/202)) ([54de303](https://github.com/pabloimrik17/monolab/commit/54de3039d372bb9a81a660d023d9d6b6bd47301b))
* **experiments:** /experiments:npm-update-deep-patch command (MON-145) ([#200](https://github.com/pabloimrik17/monolab/issues/200)) ([2cce62f](https://github.com/pabloimrik17/monolab/commit/2cce62f482633eed7bf839f6121e8c9153c162fe))
* **experiments:** add /experiments:commander-list (MON-132) ([#198](https://github.com/pabloimrik17/monolab/issues/198)) ([c156bfd](https://github.com/pabloimrik17/monolab/commit/c156bfdf5c3886f295f04b94e08d55bc645d09f7))
* **experiments:** add hookify skill ([#156](https://github.com/pabloimrik17/monolab/issues/156)) ([84c4466](https://github.com/pabloimrik17/monolab/commit/84c44665ca22afab8f6e8a731b57c143cdc1b7f8))
* **experiments:** add plugin-version-bump skill ([#159](https://github.com/pabloimrik17/monolab/issues/159)) ([ceb5936](https://github.com/pabloimrik17/monolab/commit/ceb59369c4450c79e7bb2dc88c70eb313508007b))
* **experiments:** add skill-terraformer skill ([#157](https://github.com/pabloimrik17/monolab/issues/157)) ([9a0e854](https://github.com/pabloimrik17/monolab/commit/9a0e854325ece18a68b9bf210300b6953d3706c0))
* **experiments:** add skills-update-check skill ([#158](https://github.com/pabloimrik17/monolab/issues/158)) ([c417583](https://github.com/pabloimrik17/monolab/commit/c417583894f7713c83f889f45ac5b171c0f84869))
* **experiments:** bump plugin version ([e1f143e](https://github.com/pabloimrik17/monolab/commit/e1f143e2d572f1f1dff4ecda7b7fe752b06f6f6f))
* **experiments:** commander-delete command (MON-130) ([#199](https://github.com/pabloimrik17/monolab/issues/199)) ([5f7ca29](https://github.com/pabloimrik17/monolab/commit/5f7ca29dabf74b1a7944ebb945ea6b2b5c9aa790))
* **experiments:** commander-normalize skill + registry v2 ([#193](https://github.com/pabloimrik17/monolab/issues/193)) ([d14a97f](https://github.com/pabloimrik17/monolab/commit/d14a97fac5b291ecd6fcf0208587463d6a31fcf1))
* **experiments:** delegate npm-update-patch apply to ncu + override registry ([#195](https://github.com/pabloimrik17/monolab/issues/195)) ([d5e186a](https://github.com/pabloimrik17/monolab/commit/d5e186af24fa866908aa047a760e1f189727490c))
* **experiments:** monorepo-aware npm-changelog + tagFormat cache ([#192](https://github.com/pabloimrik17/monolab/issues/192)) ([d923494](https://github.com/pabloimrik17/monolab/commit/d92349440836269d630c8ef384c04ec22b80fe21))
* **experiments:** npm-changelog skill ([#165](https://github.com/pabloimrik17/monolab/issues/165)) ([5ef82f8](https://github.com/pabloimrik17/monolab/commit/5ef82f87b5960e2d1a0f904fea021bd5cd63d071))
* **plugins:** adopt claude-plugin-tag release flow ([#197](https://github.com/pabloimrik17/monolab/issues/197)) ([3ea84bd](https://github.com/pabloimrik17/monolab/commit/3ea84bd010330b4f6d42517638f58045cc8c155e))
* **skills:** propose npm-update-patch command and shared scan skill ([#186](https://github.com/pabloimrik17/monolab/issues/186)) ([a5bec80](https://github.com/pabloimrik17/monolab/commit/a5bec808e96975bb945f92d5a5609b87fc20a476))


### Bug Fixes

* **experiments:** improve skill descriptions for trigger activation ([93d7a51](https://github.com/pabloimrik17/monolab/commit/93d7a515b23b4dab136755c4d8bcf5c5db167cd7))
* **experiments:** ralph outputs to current dir, not subdirectory ([#129](https://github.com/pabloimrik17/monolab/issues/129)) ([2b68111](https://github.com/pabloimrik17/monolab/commit/2b68111e009d0c5c503201fe6f73a017f1f99c77)), closes [#128](https://github.com/pabloimrik17/monolab/issues/128)
* trigger release-please to process pending releases ([14df820](https://github.com/pabloimrik17/monolab/commit/14df82060ff59932bb3ec28d094f3feffee96ac9))


### Documentation

* **openspec:** add commander-add command change proposal ([#188](https://github.com/pabloimrik17/monolab/issues/188)) ([c28d8fa](https://github.com/pabloimrik17/monolab/commit/c28d8fa39f19cc6478e597dbbc2ebca7fcad0bf3))
* **openspec:** archive npm-changelog-skill, sync specs, fix step cross-refs ([0fcbf89](https://github.com/pabloimrik17/monolab/commit/0fcbf89986ebb3976d006ac7db78ccc37686d250))
