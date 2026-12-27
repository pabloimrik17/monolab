# Spec Delta

## ADDED Requirements

### Requirement: One class composition module

`apps/qup-web` SHALL compose classes through a `cn` function exported by `src/cn.ts`, backed by the `cn` package at an exact version. No other file SHALL import that package.

#### Scenario: Single importer

- **WHEN** the sources of `apps/qup-web` are searched for imports of the `cn` package
- **THEN** the only match is `src/cn.ts`

#### Scenario: Exact version

- **WHEN** `apps/qup-web/package.json` is read
- **THEN** `cn` is a dependency with an exact version, no range

### Requirement: Dynamic classes are composed with cn

A class value that is not a fixed string (a condition, a variable, a class received from outside) SHALL be composed with `cn`, whether or not it conflicts today. Fixed strings SHALL stay plain.

#### Scenario: Class picked at run time

- **WHEN** a component builds a class from a prop, a condition or a lookup table
- **THEN** the `class` attribute receives the result of `cn`

#### Scenario: Fixed string

- **WHEN** a class is a string literal
- **THEN** it is written directly, without `cn`

### Requirement: Lint rejects dynamic classes that skip cn

`lint:eslint` of `apps/qup-web` SHALL report an error for a `class` or `className` attribute whose value is a template literal with expressions, a ternary, a logical expression or a concatenation.

#### Scenario: Planted template literal

- **WHEN** a `class` attribute in `apps/qup-web` holds a template literal with an expression and `lint:eslint` runs
- **THEN** the target fails with `no-restricted-syntax`

#### Scenario: Other dynamic expressions

- **WHEN** the value is a ternary, a logical expression or a concatenation
- **THEN** `lint:eslint` fails the same way

#### Scenario: Composed or fixed value

- **WHEN** the value is a `cn(...)` call, a string literal or a template literal without expressions
- **THEN** the rule reports nothing

#### Scenario: Other projects

- **WHEN** `lint:eslint` runs in `apps/investlab`, which has dynamic classes and no Tailwind
- **THEN** the rule reports nothing there

### Requirement: qup-web is linted like the other apps

`apps/qup-web` SHALL declare the `lint:eslint` and `lint:eslint:fix` scripts the other apps declare, and SHALL pass them with no errors and no warnings.

#### Scenario: CI and hook coverage

- **WHEN** CI or the pre-commit hook runs the affected ESLint targets for a qup-web change
- **THEN** `@m0n0lab/qup-web` is among the linted projects
