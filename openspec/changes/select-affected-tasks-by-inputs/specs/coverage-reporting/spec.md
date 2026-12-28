## MODIFIED Requirements

### Requirement: Coverage uploads MUST maintain consistent affected detection with test execution

The affected packages detected for coverage upload MUST include every package tested by `nx affected -t test:coverage`. Because `nx affected` selects tasks by their inputs, a detected package can have no `test:coverage` task in the run; such a package has no coverage report and its upload MUST NOT fail the CI run.

#### Scenario: Coverage uploads align with test execution

**Given** `nx affected -t test:coverage` ran tests for react-hooks and react-clean
**When** the detection step runs `nx show projects --affected`
**Then** the affected list includes react-hooks and react-clean
**And** coverage exists for those packages (because tests ran)
**And** coverage upload succeeds for both packages
**And** no coverage files exist for non-tested packages

#### Scenario: Detected package whose tests were not selected

**Given** a pull request changes only `eslint.config.ts`
**When** `nx affected -t test:coverage` runs no test task and the detection step lists every package as affected
**Then** the upload job of each listed package finds no coverage report
**And** the CI run does not fail

#### Scenario: Nx base SHA is consistent

**Given** the `nx-set-shas` action ran before tests
**When** tests execute with `nx affected`
**Then** Nx uses the determined base SHA
**And** when the detection step runs `nx show projects --affected`
**Then** it uses the same base SHA

#### Scenario: Coverage includes every kind of test

**Given** a package has unit and integration tests
**When** `nx affected -t test:coverage` runs it
**Then** the uploaded lcov report covers the lines executed by both kinds
