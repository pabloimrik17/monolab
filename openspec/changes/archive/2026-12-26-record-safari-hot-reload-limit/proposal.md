# Proposal

## Why

The `local-dev-urls` spec promises hot reload through the HTTPS URL for qup-web in any browser. Safari blocks its plain `ws://localhost` socket (README "Hot reload"), a limitation accepted but unrecorded.

## What Changes

- Record it: qup-web has no hot reload in Safari; investlab and green-beard keep it in Chrome and Safari; Firefox untested.
- Spec only; behavior unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `local-dev-urls`: "Hot reload works through the URL" states the browsers it covers.

## Impact

- `openspec/specs/local-dev-urls/spec.md`, on archive.
