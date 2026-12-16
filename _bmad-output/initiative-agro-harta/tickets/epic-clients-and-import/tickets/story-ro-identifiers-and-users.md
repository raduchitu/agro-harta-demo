---
id: 2
type: story
title: "Administrators add RO identifiers and set user access"
parent: epic-clients-and-import
covers: ["E04-REQ-04", "E04-REQ-05", "E04-REQ-06", "E04-REQ-07", "E04-REQ-08", "E04-REQ-09", "E04-REQ-43", "E04-REQ-44"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: [1]
refined: false
hitl: false
risk: medium
---

# Administrators add RO identifiers and set user access

## Description

A client gets one or more RO identifiers, and an administrator sets what each user may see and do.

**Story 4.2. Scenario steps made possible:** A4.

## Requirements

- **E04-REQ-04 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse a change of a client or an RO identifier.
- **E04-REQ-05 — Add RO identifier:** WHEN an administrator adds an RO identifier, the client shall list it with its parcel count.
- **E04-REQ-06 — Keep codes unique:** IF the code exists or does not match `RO` plus nine digits, THEN the form shall save nothing.
- **E04-REQ-07 — Set access:** WHEN an administrator changes a user's clients or permissions, the new access shall apply at the next switch to that user.
- **E04-REQ-07 — Own access:** WHEN an administrator changes their own access, the new access shall apply at once.
- **E04-REQ-08 — Show assigned users:** The clients screen shall show the users assigned to each client.
- **E04-REQ-08 — Leave out general access:** The list of assigned users shall leave out users with access to all clients.
- **E04-REQ-09 — Keep one administrator:** IF a change removes `users.manage` from the last user who has it, THEN the store shall refuse it.
- **E04-REQ-43 — Keep managers unlimited:** IF a user without access to all clients would hold `clients.manage` or `users.manage`, THEN the access form shall save nothing.
- **E04-REQ-43 — Say why:** IF the access form refuses a change, THEN it shall say why.
- **E04-REQ-44 — Refuse access changes:** IF the user lacks `users.manage`, THEN the store shall refuse a change of a user's access.
- **E04-REQ-44 — Offer no controls:** IF the user lacks `users.manage`, THEN the clients screen shall offer no control to change access.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except an existing test that this story names.
- Not in this story: creating or deleting users, and changing a user's role.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-04 | Company user: add an RO identifier to the own company | `AccessDeniedError`; data unchanged; no control on the screen | Unit, E2E |
| E04-REQ-05 | Add RO900000099 to a company, and another code to a farmer | Each is listed with 0 parcels, also in the map's tree | E2E |
| E04-REQ-06 | RO900000001, which another client has; "ABC"; `RO` plus eight digits | A message for each; data unchanged | Unit, E2E |
| E04-REQ-07 | Give the company user a second company, then switch to that user | The user sees both companies and their parcels | Unit, E2E |
| E04-REQ-07, permission | Take `shp.import` from the company user, then switch | No import in the navigation; `/import` opens the dashboard | E2E |
| E04-REQ-07, own access | The administrator takes `insurance.edit` from the own account | The policy form is gone without a switch | E2E |
| E04-REQ-08 | Agro Farm SRL | "Mihai Agro Farm (demo)" only | E2E |
| E04-REQ-09 | Take `users.manage` from the only administrator | Message; data unchanged | Unit, E2E |
| E04-REQ-43 | Give the company user `clients.manage`; limit the administrator to one company | A message for each; data unchanged. With access to all clients, the first is saved | Unit, E2E |
| E04-REQ-44 | Company user: change the own access to all clients | `AccessDeniedError`; data unchanged; no control on the screen | Unit, E2E |

Verify: Give the company user a second company, switch to that user and see both companies.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 2.1, 3.1 and 7, screen 2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2
- scenario — tests/e2e/features/a-register-and-import.feature, step A4

## Notes

- The RO code format, `RO` plus nine digits, was confirmed with a real file on 2026-12-13.
- Decision: 2026-12-16, owner — managing clients or users needs access to all clients. Otherwise a user could create a client and not see it.
- Assumption: a user may have no client at all. Every screen is then empty for that user.
- Story 4.4 writes the scenario steps A2 to A4 in `epic-4.steps.ts`, which story 4.3 creates. This story adds its own browser tests only.
- The current user is read from the stored users at each change, so a change of the own access cannot wait for a switch.
- `RefusedError` has the reasons `duplicate` and `lastAdministrator`, and its file is frozen. It has none for E04-REQ-43, so the access form checks that rule.
- From the build of story 4.1: the client form finds duplicates only among the clients that the user sees, and the client actions check the permission but not the scope, so E04-REQ-43 must hold. A user whose access is empty gets a blank clients screen without a message.
