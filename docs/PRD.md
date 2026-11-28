# Catraca

## 1. Executive Summary

Catraca is a local event and ticketing platform. Visitors browse published events, participants buy individual tickets, partners sell through a fixed HTTP API, and organizers manage their own events. Both sales channels share capacity, payment outcomes, check-in, cancellation and reporting.

## 2. Problem and Opportunity

Organizers need a consistent view of tickets sold through the storefront and partners. A pending payment must reserve a seat immediately, and an event cancellation must remain effective even when a gateway response arrives later. Catraca gives both sales channels the same ticket lifecycle and gives organizers one management page per event.

## 3. Target Audience

| Actor | Use |
| --- | --- |
| Visitor | Browse the public event storefront without signing in. |
| Participant | Self-register with name, email and password, sign in and out, buy and review personal tickets. |
| Organizer | Sign in with a seeded account and manage owned events. |
| Partner system | List events, buy tickets and query tickets using the documented API key. |

## 4. Objectives

- Verify every rule from R01 through R13 and the three fixed partner routes.
- In each of two separate five-seat events, accept exactly five of 30 concurrent purchases.
- Apply fast simulated gateway outcomes within five seconds and reconcile tickets within ten seconds of event cancellation.
- Demonstrate a clean-clone start, stop and restart through the harness, and complete one parallel wave with overlapping commit intervals in merged PRs.

## 5. User Stories

| Feature | Story |
| --- | --- |
| F01 | As an evaluator, I can start a seeded clone, run gates and stop all project services using documented commands. |
| F02 | As a participant, I can create an account and sign in and out. As an organizer, I can access the organizer area with my seeded credentials. |
| F03 | As an organizer, I can create, edit and publish my events and open each management page directly. As a visitor, I can see public events. |
| F04 | As a buyer, my purchase immediately reserves a seat while the gateway processes payment. |
| F05 | As a participant, I can buy through the storefront and see the event, status and code of my tickets. |
| F06 | As a partner, I can list available events, buy tickets and query their status through the fixed API. |
| F07 | As an organizer, I can check in guests, monitor my event and cancel it permanently. |

## 6. Functionalities

| ID | Feature | Provides | Consumes |
| --- | --- | --- | --- |
| F01 | Local harness | Reproducible startup, teardown, migrations, seed entry point, health checks and gates. | None. |
| F02 | Accounts and sessions | Participant registration, login/logout, session identity and role checks. Seeded organizer A, organizer B and participant. | F01 runtime and seed entry point. |
| F03 | Event management and storefront | Event lifecycle and ownership, public event read model, stable management URL and base validation. | F02 identity and organizer role. |
| F04 | Ticketing and payments | Shared reservation, capacity invariant and availability, price snapshot, gateway state machine, ticket lookup by ID or code and by participant, and atomic cancellation/reconciliation operation for F07. | F03 event data, ownership and lifecycle. |
| F05 | Storefront checkout and personal tickets | Participant checkout, sold-out message, and the personal ticket list. | F02 participant identity. F04 reservation, availability and participant ticket lookup. |
| F06 | Partner API | Key validation and three fixed public routes, a second sales channel and cross-channel ticket query. | F03 public event metadata. F04 reservation, availability and ticket lookup. |
| F07 | Organizer operations | Prioritized check-in, cancellation action and dashboard on the event management page. | F03 owned event route and authorization. F04 ticket states, codes, prices, availability and atomic cancellation operation. |

F04 owns seat-sensitive writes and payment transitions. The F03 event edit flow must use that invariant once ticketing is present. Cancellation and payment settlement must coordinate with the same state so that a late outcome cannot reverse a terminal cancellation. F05 and F06 share the F04 reservation operation and can implement their respective surfaces concurrently.

User-visible ticket labels are `pendente`, `confirmado`, `recusado`, `cancelado` and `estornado`. API values are `pending`, `confirmed`, `declined`, `cancelled` and `refunded`. Check-in is a separate boolean, `checkedIn`.

## 7. Out of Scope

Deployment and nonlocal environments, a real payment gateway, email and notifications, a mobile app and visual design grading, self-registration for organizers, multiple tickets per purchase, seat maps, participant cancellations or transfers, real-time updates and a fixed product time zone. Page reload is sufficient to observe payment and dashboard changes.

## 8. Dependency Graph

Arrows run from provider to consumer.

```mermaid
graph TD
  F01 --> F02
  F02 --> F03
  F03 --> F04
  F02 --> F05
  F04 --> F05
  F03 --> F06
  F04 --> F06
  F03 --> F07
  F04 --> F07
```

| ID | Feature | Dependencies | Wave | Priority |
| --- | --- | --- | --- | --- |
| F01 | Local harness | — | 1 | 1 |
| F02 | Accounts and sessions | F01 | 2 | 1 |
| F03 | Event management and storefront | F02 | 3 | 1 |
| F04 | Ticketing and payments | F03 | 4 | 1 |
| F05 | Storefront checkout and personal tickets | F02, F04 | 5 | 1 |
| F06 | Partner API | F03, F04 | 5 | 1 |
| F07 | Organizer operations | F03, F04 | 5 | 1 |

- Wave 1 prepares the runtime and gates.
- Wave 2 establishes identities and seeded roles.
- Wave 3 delivers the organizer event lifecycle and storefront catalog.
- Wave 4 establishes the shared ticketing and payment behavior.
- Wave 5 delivers the participant, partner and organizer surfaces. F05 and F06 are the designated parallel pair. Begin from the same integrated F04 base and agree on module and route ownership before branching.

## 9. Acceptance Criteria

### F01 · Local harness

- **AC-F01-01** A documented command starts a clean clone, runs migrations and invokes the seed entry point before serving the product. Rerunning the seed entry point succeeds without duplicates. F02 supplies the required demo accounts and verifies their presence after startup.
- **AC-F01-02** The documented stop command ends every service started by the project. Its ports stop responding, no project containers remain running, and a fresh start works.
- **AC-F01-03** A documented gates command runs automated tests and passes on `main`. The root AGENTS.md lists the commands, working rules and artifact map.
- **AC-F01-04** The default environment runs the simulated payments configuration with no real gateway credentials.

### F02 · Accounts and sessions

- **AC-F02-01** A new participant can register with name, email and password, sign in and sign out. Organizer accounts come from seed and public registration cannot assign the organizer role.
- **AC-F02-02** The seed provides two distinct organizer accounts and one participant. Each can sign in with its documented credentials after restart.

### F03 · Event management and storefront

- **AC-F03-01 (R01)** Create and edit require a name, future start date and time, location, integer capacity of at least one, and a positive BRL price. Attempts using past start times are rejected.
- **AC-F03-02 (R02, R04)** A new event starts as a draft and stays out of the public storefront. Publishing shows it in the storefront. An owned event has its own management URL for editing and publication, extended with operations by F07.
- **AC-F03-03 (R13)** Organizer B cannot see or operate organizer A's event from the organizer list, by direct URL or through event mutations. A participant and a signed-out visitor cannot access the organizer area. Restricted responses expose no event data.

### F04 · Ticketing and payments

- **AC-F04-01 (R02, R05, R06, R09)** Only published, non-cancelled events accept purchases. A valid purchase creates exactly one pending ticket with a unique code and immediately occupies one seat. The response completes before gateway settlement. Occupancy is pending plus confirmed, including checked-in confirmed tickets. Availability is capacity less occupancy, or zero when cancelled.
- **AC-F04-02 (R07)** In each of two separate events of capacity five, 30 simultaneous requests to reserve seats produce exactly five accepted purchases and 25 sold-out outcomes. The database never holds more occupied seats than capacity.
- **AC-F04-03 (R08)** A card with fewer or more than 16 digits or a non-digit is rejected before a ticket exists. The simulator approves suffix `0001` and declines `0002` or any unrecognized suffix within 2–5 seconds. Suffix `0003` approves and `0004` declines within 30–40 seconds. A decline releases its seat.
- **AC-F04-04 (R03, R12)** Each reservation keeps the purchase-time price. Changing the event price affects future purchases. Decreasing capacity below occupancy is rejected, and an eligible increase succeeds.
- **AC-F04-05 (R11)** Cancellation makes a published event unavailable and irreversible. Within ten seconds, confirmed tickets become refunded and pending tickets become cancelled. A later approval or decline leaves those terminal states intact.

### F05 · Storefront checkout and personal tickets

- **AC-F05-01 (R06, R08, R09)** A signed-in participant can buy one ticket from the storefront and see its event, localized status and code under “Meus ingressos”. A `0001` purchase appears pending then confirmed within five seconds. The list contains only that participant's purchases.
- **AC-F05-02 (R05, R07)** While pending and confirmed tickets fill an event, the storefront displays “Ingressos esgotados” in place of purchase or in response to the attempt. After a decline the released seat is available again.

### F06 · Partner API

- **AC-F06-01** The three routes require `X-Api-Key` with the README demo key. Missing or invalid keys return HTTP 401 and `{"error":"unauthorized"}` before other validation.
- **AC-F06-02 (R02, R05)** `GET /api/partner/events` returns 200 and an array of published, non-cancelled events with string `id`, `name`, ISO date-time `startsAt`, integer `priceCents` and integer `availableSeats`.
- **AC-F06-03 (R06, R07)** `POST /api/partner/events/{eventId}/purchases` takes JSON `buyerEmail` and a 16-digit `cardNumber`. After the key, errors are evaluated in order: invalid body → 422 `{"error":"invalid_request"}`; missing, draft or cancelled event → 404 `{"error":"event_not_available"}`; no capacity → 409 `{"error":"sold_out"}`. Success is 202 with string `ticketId`, unique `code` and `status:"pending"`. A partner ticket has no participant account association.
- **AC-F06-04 (R09)** `GET /api/partner/tickets/{ticketId}` returns 200 for a ticket from either channel, with string `ticketId`, `code`, string `eventId`, API `status` and boolean `checkedIn`. Unknown tickets return 404 `{"error":"ticket_not_found"}`.
- **AC-F06-05 (R07)** In two rounds on new events at capacity five, 30 simultaneous partner purchases yield exactly five responses 202 and 25 responses 409 in each round.

### F07 · Organizer operations

- **AC-F07-01 (R04, R10, R13)** From the owned management page, check-in evaluates the following conditions in order. A missing code or code from another event yields “Ingresso inválido para este evento”. A cancelled event yields “Evento cancelado”. An unconfirmed ticket yields “Ingresso não confirmado”. A used ticket yields “Ingresso já utilizado”. Otherwise it records check-in and yields “Entrada liberada”. A cancelled event may show “Evento cancelado” in place of the form.
- **AC-F07-02 (R04, R11, R13)** The owner can cancel a published event from its management page. It disappears from the storefront and partner list, refuses new purchases, and cannot be edited or republished. The ticket reconciliation deadline and terminal states match AC-F04-05.
- **AC-F07-03 (R04, R12, R13)** The dashboard on the owned management page aggregates both channels. Confirmados counts confirmed tickets including those checked in. Pendentes counts pending tickets. Check-ins counts checked-in confirmed tickets. Vagas disponíveis follows R05. Receita sums the purchase-time prices of confirmed tickets. Estornados counts refunded tickets. Refunds and cancelled pending tickets contribute zero to revenue.

### Cross-Feature Integration

| Criterion | Dependency | Observable behavior | Contract owner |
| --- | --- | --- | --- |
| XF-01 | F01 → F02 | Starting from a clean clone makes all three seeded accounts usable; restarting preserves valid logins. | F02 |
| XF-02 | F02 → F03 | Organizer A creates an event. Organizer B, a participant and a signed-out visitor cannot see its organizer data from the management URL. | F03 |
| XF-03 (R03, R05) | F03 → F04 | A draft rejects reservations, publication enables them, and the edit flow rejects a capacity below current occupancy while retaining prior purchase prices. | F04 |
| XF-04 | F02 → F05 | A newly registered participant can buy, sign out, sign back in and see only their own tickets. | F05 |
| XF-05 (R05, R07) | F04 → F05 | A pending reservation consumes the final storefront seat. Its simulated decline makes the purchase available again. | F05 |
| XF-06 (R02) | F03 → F06 | A draft is absent from partner events and produces 404 on purchase. Publishing exposes the event and its current price in the list. | F06 |
| XF-07 (R05–R09) | F04 → F06 | The partner routes read the shared availability and ticket state. Pending purchases occupy seats, declines free them and simultaneous purchases honor the exact capacity. | F06 |
| XF-08 (R04, R10, R13) | F03 → F07 | The event's own URL exposes check-in, dashboard and cancellation only to its owner. A valid code from another event fails the check-in. | F07 |
| XF-09 (R10–R12) | F04 → F07 | Tickets produced by the shared reservation flow count toward dashboard totals and can be checked in. Event cancellation refunds confirmed tickets, cancels pending tickets and neutralizes late gateway results. | F07 |

### Integrated release

- **REL-01** On integrated `main`, execute the brief's full evaluator flow from a clean clone. Verify partner sales count toward capacity, check-in, cancellation and the dashboard exactly as storefront sales do. Inspect the API and storefront after cancellation, query a storefront ticket through the API, reproduce R$ 350,00 revenue from two R$ 100,00 tickets and one R$ 150,00 ticket, then repeat the concurrent partner purchase check and confirm five confirmed tickets and zero seats in each new event.
- **REL-02** Confirm every feature has a spec, plan and contract. Contracts map all feature criteria and the cross-feature criteria assigned in the table. The latest immutable report per feature passes every contract item and records date, evaluated SHA, tool, model and evidence. The progress file marks every feature done and points to its latest report.
- **REL-03** The public GitHub repository contains the integrated result on `main`. PRs for the designated wave are merged and linked in the README. In each pair of PRs used to demonstrate parallel work, the first commit of each is earlier than the other's last.
- **REL-04** The README documents setup, start/stop/gates, web and API addresses, demo credentials, partner key, artifact and PR links, stack rationale, concurrency control, asynchronous payment design and evaluator isolation.
