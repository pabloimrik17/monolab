# Spec Delta

## MODIFIED Requirements

### Requirement: Client-side SSE consumption

The system SHALL consume SSE events in `qup-web` using the browser's native `EventSource` API. An `EventSourceService` class SHALL be provided (injectable via Inversify in the web container) that wraps EventSource, adds typed event listeners, and exposes a cleanup function for use with ViewModel's `addCleanup`.

#### Scenario: Subscribe to session events
- **WHEN** the EventSourceService subscribes to a session code
- **THEN** it creates an EventSource connection to `{API_URL}/events/sessions/{code}`

#### Scenario: Receive and parse event
- **WHEN** an SSE event arrives
- **THEN** the service parses the JSON data and invokes the typed callback

#### Scenario: Auto-reconnect
- **WHEN** the SSE connection drops
- **THEN** the browser's native EventSource reconnects automatically

#### Scenario: Connection answered with an error
- **WHEN** the event stream of the public order board, host queue or guest status screen gets an answer that closes the EventSource for good, such as an error status
- **THEN** the screen requests the stream URL with `fetch` every 3 seconds until it answers 200, then opens a new EventSource
- **AND** reads its data again once the stream is open
- **AND** stops retrying if the answer is a 4xx the browser can read, and the public order board then shows the session as ended

#### Scenario: Cleanup on unmount
- **WHEN** the cleanup function is called (via ViewModel willUnmount)
- **THEN** the EventSource connection is closed
- **AND** any pending retry, including a `fetch` in flight, is cancelled
