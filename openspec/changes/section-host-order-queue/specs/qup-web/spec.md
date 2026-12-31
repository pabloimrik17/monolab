# Spec Delta

## ADDED Requirements

### Requirement: Order queue sections

The order queue at `/admin/session/:id` SHALL group orders by status into three visibly separated sections in one column, at every screen width: Preparing, then Pending, then Finished. Finished SHALL hold both done and cancelled orders. Each section title SHALL show its number of orders. The sections SHALL appear once the orders have been read for the first time.

#### Scenario: Orders in every status

- **WHEN** the host opens the order queue of a session with orders in every status
- **THEN** Preparing, Pending and Finished appear in that order, separated, each with its number of orders

#### Scenario: Empty sections

- **WHEN** the orders have been read and none is preparing or pending
- **THEN** Preparing and Pending are still shown, each with a count of zero

#### Scenario: Orders not read yet

- **WHEN** the first read of the orders is still in progress or has failed
- **THEN** no section and no count is shown, only the loading or error message

#### Scenario: Card content and controls

- **WHEN** an order with notes and customizations is shown
- **THEN** its card shows both, a pending order offers "Start preparing" and "Cancel", a preparing order offers "Mark done", and a finished order offers no control

### Requirement: Open orders keep a stable order

Preparing SHALL be ordered by when each order started being prepared, oldest first. Pending SHALL be ordered by arrival, oldest first. A difference between the browser's clock and the server's SHALL NOT change the position of any order.

#### Scenario: Order just started

- **WHEN** the host activates "Start preparing" on a pending order that arrived before an order already preparing
- **THEN** the order is last in Preparing as soon as it leaves Pending

#### Scenario: Position after reading again

- **WHEN** the queue reads its orders again, or the page is reloaded, after an order was started
- **THEN** the order is still last in Preparing

#### Scenario: Browser clock differs from the server's

- **WHEN** the browser's clock is minutes ahead of or behind the server's and the host starts two orders one after the other
- **THEN** both are at the end of Preparing, in the order they were started, before and after the queue reads its orders again

#### Scenario: New order from a guest

- **WHEN** a guest places an order while the order queue is open
- **THEN** it appears at the end of Pending without a reload

### Requirement: Finished orders are collapsed

The Finished section SHALL start collapsed. Opened, it SHALL list the finished orders, most recently finished first, each with its status. It SHALL stay as the host left it when orders change.

#### Scenario: Collapsed at first

- **WHEN** the order queue opens
- **THEN** Finished shows its title and count, and none of its orders

#### Scenario: Opened

- **WHEN** the host opens Finished
- **THEN** done and cancelled orders are listed together, told apart by their status, the most recently finished first

#### Scenario: Orders change while it is open

- **WHEN** Finished is open and an order is placed, started, completed or cancelled
- **THEN** Finished stays open, and an order just finished is its first

### Requirement: Open orders show their age

Each card in Preparing and Pending SHALL show how long ago the order arrived, in place of its status. The value SHALL keep up with the time while the screen stays open, without any order changing.

#### Scenario: Age advances

- **WHEN** the order queue stays open for several minutes and no order changes
- **THEN** each open order's age advances, never more than a minute behind

#### Scenario: Age after starting

- **WHEN** the host starts an order that arrived 10 minutes ago
- **THEN** its card in Preparing still counts from its arrival

#### Scenario: Arrival ahead of the browser's clock

- **WHEN** an order's arrival time is later than the browser's current time
- **THEN** its card shows it as just arrived, never a negative age

### Requirement: Second click after Start preparing changes nothing

After "Start preparing" on the first Pending order has moved it to Preparing, no order control SHALL lie at the point that was clicked, at phone and desktop widths and at any scroll position. An error message appearing or disappearing SHALL NOT move the sections.

#### Scenario: Second click at the same point

- **WHEN** an order that arrived later is already preparing, the host clicks "Start preparing" on the first Pending order and clicks the same point again 150 to 500 ms later
- **THEN** the second click changes neither another order nor the one just started

#### Scenario: Pending at the top of the screen

- **WHEN** the page is scrolled so that the Pending title or its first card is the first thing visible, and the host clicks twice as above
- **THEN** the page does not scroll by itself and the second click changes nothing

#### Scenario: Nothing preparing yet

- **WHEN** Preparing is empty and the host clicks twice as above
- **THEN** the second click changes nothing

#### Scenario: Error between the two clicks

- **WHEN** an error message appears or disappears between the two clicks
- **THEN** the list does not move and the second click changes nothing
