---
id: 1
type: story
title: "Administrators create and edit clients"
parent: epic-clients-and-import
covers: ["E04-REQ-01", "E04-REQ-02", "E04-REQ-03", "E04-REQ-04", "E04-REQ-41", "E04-REQ-42"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: ["1.7"]
refined: false
hitl: false
risk: low
---

# Administrators create and edit clients

## Description

The clients screen creates and edits holdings, companies and farmers in the tree.

**Story 4.1. Scenario steps made possible:** A1, A2, A3.

## Requirements

- **E04-REQ-01 — Create clients:** WHEN an administrator saves a new holding, company or farmer, the client tree shall show it.
- **E04-REQ-02 — Edit clients:** WHEN an administrator changes a company's holding, the client tree shall move the company.
- **E04-REQ-02 — Edit the other fields:** WHEN an administrator saves a changed client, every screen shall show the new values.
- **E04-REQ-03 — Require fields:** IF the name is empty or already used by the same client type, THEN the form shall save nothing.
- **E04-REQ-04 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse a change of a client or an RO identifier.
- **E04-REQ-04 — Offer no controls:** IF the user lacks `clients.manage`, THEN the clients screen shall offer no control to add or edit.
- **E04-REQ-41 — Require CUI and county:** IF a company's CUI is empty or already used, or a company or farmer has no county, THEN the form shall save nothing.
- **E04-REQ-42 — Show the hierarchy:** The clients screen shall show the user's holdings, companies, farmers and RO identifiers as an expandable tree with parcel counts.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except an existing test that this story names.
- Not in this story: RO identifiers, assigned users and access (story 4.2).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-01 | Create one of each | All three appear on the clients screen and in the map's tree; the company is under its holding | E2E |
| E04-REQ-02 | Set the independent company "Teleorman Cereale SRL (demo)" to a holding; then set it back to none | The company moves with its 6 parcels, and back | Unit, E2E |
| E04-REQ-02, fields | Rename a farmer | The new name is in both trees and in the parcel table | E2E |
| E04-REQ-03 | Empty name; spaces only; the name of another client of the same type, in capital letters | A message for each; data unchanged | Unit, E2E |
| E04-REQ-03, allowed | Save a client with its own name; a farmer with the name of a company | Both are saved | Unit |
| E04-REQ-04 | Company user: save a holding, a company and a farmer | `AccessDeniedError` each time; data unchanged | Unit |
| E04-REQ-04, controls | Company user; farmer | Only their own clients; no control to add or edit | E2E |
| E04-REQ-41 | Empty CUI; the CUI `DEMO-0001` for a new company; no county, for a company and for a farmer | A message for each; data unchanged | Unit, E2E |
| E04-REQ-41, demo data | Change only the county of "Agro Farm SRL (demo)" | Saved; the CUI `DEMO-0001` is accepted | Unit |
| E04-REQ-42 | Administrator; collapse and expand a holding | 2 holdings, 4 companies, 3 farmers and 8 RO identifiers; 40 parcels in total | E2E |

Verify: Create a holding with one company and find both in the map explorer tree.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.1 and 7, screen 2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-12
- scenario — tests/e2e/features/a-register-and-import.feature, steps A1, A2, A3

## Notes

- Decision: 2026-12-16, owner — the CUI is required and unique. Its format is not checked, because the demo companies have codes such as `DEMO-0001`.
- Assumption: names and CUIs are compared without outer spaces and without a difference between capital and small letters.
- Story 4.4 writes the scenario steps A2 to A4 in `epic-4.steps.ts`, which story 4.3 creates. This story adds its own browser tests only.
- A refused duplicate uses the reason `duplicate` of `RefusedError`, which story 1.7 prepared.
- The tree of the map filters the map with a click, so the clients screen must not set `clientFilter`.
- The manual check of story 1.8 becomes possible here: a new client without parcels shows the message of the parcel table.
