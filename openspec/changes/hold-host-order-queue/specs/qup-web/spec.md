# Spec Delta

## ADDED Requirements

### Requirement: Order queue holds its position when another screen changes an order

When an order is finished, cancelled or started on another host screen and that happens out of view, the cards in view on the order queue SHALL stay where they were. Out of view means that the place the order leaves, and the place it joins in Preparing if it is started, are both fully outside the visible part. With Finished open and in view, this SHALL hold for the open orders' cards.

#### Scenario: Order finished above the visible part

- **WHEN** 4 orders are preparing and 12 pending, the page is scrolled to the Pending title, and the first preparing order is marked done elsewhere
- **THEN** the second pending order's card does not move, and a press at a point noted on it before the change acts on that order

#### Scenario: Any change out of view

- **WHEN** an order above or below the visible part is finished, cancelled or started elsewhere, out of view
- **THEN** no open order's card in view moves

#### Scenario: Near the bottom of the page

- **WHEN** the page is scrolled to its end and an order above the visible part is finished or cancelled elsewhere
- **THEN** no open order's card in view moves

#### Scenario: Several changes in a row

- **WHEN** two orders are finished elsewhere out of view, one after the other, and the host does not scroll between them
- **THEN** both changes appear and no open order's card in view moves

#### Scenario: Order finished elsewhere while Finished is open and in view

- **WHEN** Finished is open and in view together with pending cards, and an order above the visible part is finished elsewhere
- **THEN** the pending cards do not move, and the order appears first in Finished

### Requirement: Changes from elsewhere wait for the end of a scroll

Where the browser reports the end of a scroll, a change from elsewhere that arrives while the page is scrolling SHALL be applied when the scroll ends, not before and with no fixed delay. A page that is hidden SHALL NOT wait. Where the browser does not report it, the change SHALL be applied at once. The first read of the orders SHALL never wait.

#### Scenario: Change during a swipe's glide

- **WHEN** an order is finished elsewhere while the page is still gliding after a swipe
- **THEN** the queue does not change until the glide ends, and then it shows the change

#### Scenario: Out of view when the scroll ends

- **WHEN** such a change is out of view at the moment the scroll ends
- **THEN** no open order's card in view moves when it is applied

#### Scenario: Page hidden during a scroll

- **WHEN** the page becomes hidden before the end of a scroll is reported and an order changes elsewhere
- **THEN** the host sees the change on returning to the page, without having to scroll

#### Scenario: Browser without end-of-scroll reports

- **WHEN** the browser does not report the end of a scroll and an order changes elsewhere during one
- **THEN** the change is applied at once

### Requirement: Changes from elsewhere leave the host's own actions alone

The queue SHALL NOT scroll the page to make up for the host's own "Start preparing", "Mark done" or "Cancel", whichever reaches the screen first: the response to the click or a re-read. The browser may still lower the scroll position when the page gets shorter at its end. A re-read that started before an own change was shown SHALL NOT undo it on the screen.

#### Scenario: Re-read before the response

- **WHEN** the host clicks "Start preparing" on the first Pending order, a re-read brings that change before the response, and the host clicks the same point again 150 to 500 ms after the first click
- **THEN** the page does not scroll by itself and the second click changes nothing

#### Scenario: Own change and another screen's in one re-read

- **WHEN** one re-read brings both that start and a change made elsewhere out of view, and the host clicks the same point again
- **THEN** the second click changes nothing

#### Scenario: Own action while a change waits

- **WHEN** a change from elsewhere is waiting for the end of a scroll and the host's own change is shown meanwhile
- **THEN** the own change stays on the screen when the scroll ends, and the change from elsewhere appears too
