# Spec Delta

## MODIFIED Requirements

### Requirement: Hot reload works through the URL

investlab, qup-web and green-beard SHALL apply source edits to a page opened at its HTTPS URL without a manual reload, in Chrome and, except for qup-web, in Safari. Safari blocks the plain `ws://localhost` socket of qup-web's hot reload, an accepted limitation. Firefox is untested.

#### Scenario: Editing a component

- **WHEN** a developer edits a component of a page open at the web's HTTPS URL, in Chrome, or in Safari for investlab or green-beard
- **THEN** the change appears in the browser without a manual reload
- **AND** the console shows no failed hot-reload connection

#### Scenario: qup-web in Safari

- **WHEN** a developer edits a component of a qup-web page open at its HTTPS URL in Safari
- **THEN** the change does not appear until a manual reload
