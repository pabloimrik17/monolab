# qup-web Specification

## Purpose
The qup SolidStart web app: hybrid rendering, MVVM view-models on an Inversify container, server functions as the BFF, guest and admin flows, and Solid UI with Tailwind.

## Requirements

### Requirement: SolidStart application with hybrid rendering

The system SHALL create a SolidStart application in `apps/qup-web` with file-based routing, Tailwind CSS, and Solid UI components. The application SHALL use SSR for initial page loads and client-side hydration for interactivity.

#### Scenario: Application starts in dev mode
- **WHEN** the dev server is started
- **THEN** the SolidStart application serves on the configured port with hot reload

### Requirement: MVVM pattern with ViewModels

All page-level state and logic SHALL be managed by ViewModel classes (extending `BaseViewModel` from `solid-clean`). Page components SHALL be pure render functions that consume signals from ViewModels. ViewModels SHALL be decorated with `@injectable()` and resolved from the Inversify container.

#### Scenario: Page uses ViewModel
- **WHEN** a page component renders
- **THEN** it creates a ViewModel via `useViewModel(() => container.get(TOKEN))` and renders based on the VM's signals

#### Scenario: ViewModel manages state
- **WHEN** data needs to be loaded or state needs to change
- **THEN** the ViewModel handles it internally and exposes results via Solid signals

### Requirement: Inversify singleton container

The system SHALL create a singleton Inversify container in `qup-web/src/container.ts` that loads a `webModule` binding all frontend services. The container SHALL be exported directly — no Context Provider wrapper.

#### Scenario: Import container in ViewModel
- **WHEN** a ViewModel or page needs to resolve a dependency
- **THEN** it imports the container directly from the container module

### Requirement: Server functions as BFF

The system SHALL use SolidStart `"use server"` functions for data loading and mutations. Server functions SHALL call the Hono API internally, handle auth (PIN from httpOnly cookie), and return typed results using neverthrow `Result`. The browser SHALL never call the Hono API directly except for SSE connections.

#### Scenario: Data loading via server function
- **WHEN** a page needs to load session orders
- **THEN** a server function fetches from the Hono API and returns the data

#### Scenario: Mutation via server function
- **WHEN** the admin changes an order status
- **THEN** a server function sends the PATCH to Hono with the PIN from the cookie

#### Scenario: Server function returns typed Result
- **WHEN** the Hono API returns an error response
- **THEN** the server function returns `Err<ApiErrorDto>` (not throws)

### Requirement: Guest flow routes

The system SHALL provide these guest-facing routes:
- `/` — landing page (SSR)
- `/session/:code` — session menu view (SSR + hydration). Displays the menu for the session, guest enters their name.
- `/session/:code/order` — order creation (CSR). Guest selects items, customizations, submits.
- `/session/:code/status` — order status (CSR + SSE). Guest sees their orders and real-time status updates.

#### Scenario: Guest joins session
- **WHEN** a guest navigates to `/session/ABC123`
- **THEN** the session menu is displayed with available items, rendered via SSR

#### Scenario: Guest places order
- **WHEN** a guest selects items and submits from `/session/ABC123/order`
- **THEN** the order is created via server function and guest is redirected to status page

#### Scenario: Guest sees real-time status
- **WHEN** a guest is on `/session/ABC123/status` and the host marks their order as PREPARING
- **THEN** the status updates in real-time via SSE without page reload

### Requirement: Admin flow routes

The system SHALL provide these admin-facing routes:
- `/admin` — admin login (SSR). PIN entry form.
- `/admin/dashboard` — active session dashboard (SSR + hydration). Shows current session and order queue.
- `/admin/session/:id` — session order management (CSR + SSE). Real-time order queue with status controls.
- `/admin/menu` — menu management (SSR + hydration). CRUD for menu items.

#### Scenario: Admin enters PIN
- **WHEN** the admin enters a valid PIN on `/admin`
- **THEN** a server function validates it and sets an httpOnly cookie, redirecting to dashboard

#### Scenario: Admin manages order queue
- **WHEN** the admin views `/admin/session/:id`
- **THEN** orders are displayed in real-time, grouped by status, with buttons to advance status or cancel

#### Scenario: Admin manages menu
- **WHEN** the admin visits `/admin/menu`
- **THEN** all menu items are listed with options to create, edit, delete, and toggle availability

### Requirement: Frontend services via Inversify

The system SHALL provide injectable frontend services in the web container:
- `HttpClient` — wraps fetch with base URL and error handling
- `ApiClient` — typed methods for each API endpoint, uses server functions internally
- `EventSourceService` — wraps browser EventSource for SSE, provides typed callbacks and cleanup

#### Scenario: ApiClient resolves from container
- **WHEN** `container.get(TOKENS.ApiClient)` is called
- **THEN** an ApiClient instance is returned with HttpClient injected

### Requirement: Solid UI + Tailwind integration

The system SHALL use Solid UI (shadcn-solid / Kobalte) for accessible UI primitives and Tailwind CSS for styling. Components SHALL be mobile-friendly (guests use phones).

#### Scenario: Mobile-responsive menu
- **WHEN** a guest views the menu on a phone-sized screen
- **THEN** the layout is responsive and usable with touch interactions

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
