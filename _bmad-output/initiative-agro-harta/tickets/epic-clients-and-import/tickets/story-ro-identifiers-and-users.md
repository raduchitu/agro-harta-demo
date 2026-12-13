---
id: 2
type: story
title: "Administrators add RO identifiers and set user access"
parent: epic-clients-and-import
covers: ["E04-REQ-05", "E04-REQ-06", "E04-REQ-07", "E04-REQ-08", "E04-REQ-09"]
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

- **E04-REQ-05 — Add RO identifier:** WHEN an administrator adds an RO identifier, the client shall list it with its parcel count.
- **E04-REQ-06 — Keep codes unique:** IF the code exists or does not match `RO` plus nine digits, THEN the form shall save nothing.
- **E04-REQ-07 — Set access:** WHEN an administrator changes a user's clients or permissions, the new access shall apply at the next switch to that user.
- **E04-REQ-08 — Show assigned users:** The clients screen shall show the users assigned to each client.
- **E04-REQ-09 — Keep one administrator:** IF a change removes `users.manage` from the last user who has it, THEN the store shall refuse it.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-05 | Add RO900000099 | Listed with 0 parcels | E2E |
| E04-REQ-06 | RO900000001; "ABC" | A message for each | Unit, E2E |
| E04-REQ-07 | Give the company user a second company | The user sees both companies | Unit, E2E |
| E04-REQ-08 | Agro Farm SRL | "Mihai Agro Farm (demo)" | E2E |
| E04-REQ-09 | Remove it from the administrator | Message; data unchanged | Unit |

Verify: Give the company user a second company, switch to that user and see both companies.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 2.1, 3.1 and 7, screen 2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2
- scenario — tests/e2e/features/a-register-and-import.feature, steps A4

## Notes

- Assumption: the RO code format is `RO` plus nine digits. Confirm it with a real example.
