---
id: 8
type: story
title: "The table says when a client has no parcels"
parent: epic-map-explorer
covers: ["E01-REQ-36"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [5]
refined: true
hitl: false
risk: low
---

# The table says when a client has no parcels

## Description

A user who selects a client without parcels reads that there are none, instead of "no match" with a button that does nothing. This lands before epics 2, 3 and 4 start, because the parcel table is frozen for them.

**Story 1.8. Scenario steps made possible:** none. It removes a dead end between steps A2 and A7.

## Requirements

"Client selection" means the node selected in the client tree, or all the user's clients when no node is selected.

- **E01-REQ-36 — Say there are no parcels:** IF the client selection has no parcels, THEN the table shall show the message "Nu există parcele pentru selecția curentă."
- **E01-REQ-36 — Offer no dead button:** IF the client selection has no parcels, THEN the table shall not offer the button that clears the search and filters.
- **E01-REQ-36 — Ignore the search and filters:** WHILE a search or table filter is active, the table shall show the same message for a client selection without parcels.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: the "no match" message and its button when the client selection has parcels but the search or filters hide them all (story 1.5).
- Must not change: the search, the filters and the column names stay visible and keep their values when the user selects a client without parcels.
- Must not change: the demo data and what the browser stores (AD-10).
- Not in this story: a button or link beside the message. The "clear filter" button above the client tree stays the way back.
- Not in this story: an explanation on the map or the dashboard for a client without parcels.

## Verification

The demo data has no client without parcels, so each test adds one to the browser's stored data: the independent company "Companie Goală (demo)" with the RO identifier "RO900000099". Every case starts as administrator on the map screen with no client filter, unless it says otherwise.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-36, company | Select "Companie Goală (demo)" | The new message; no rows; no "Șterge căutarea și filtrele" button | E2E |
| E01-REQ-36, RO identifier | Select "RO900000099" | The same | E2E |
| E01-REQ-36, active search | Search "Amara"; select "Companie Goală (demo)"; then clear the client filter | The new message without the button; then the 5 rows for "Amara" | E2E |
| E01-REQ-36, user without parcels | The company user's only client is "Companie Goală (demo)"; no client filter | The new message without the button | E2E |
| Boundary, no match under a client | Select "Agro Farm SRL (demo)"; search "xyz"; press the button | "No match" with the button; then 10 rows | E2E |
| Boundary, no match | The existing test of story 1.5 | Passes without a change | E2E |

Verify: After story 4.1, create a company and select it in the map explorer tree. The table says that there are no parcels and shows no button.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.3 and 13 (no dead-end buttons)
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-10, File ownership
- related — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-parcel-table.md, E01-REQ-19 "Match nothing"

## Notes

- Decision: 2026-12-15, owner — a separate story before epics 2 to 4, not part of story 4.1 or 5.3.
- Decision: 2026-12-15, owner — a message only, without a "clear client filter" button or an import link.
- This is the coordinated story that the freeze of 2026-12-14 asks for. It changes the frozen `ParcelTable.tsx` and the `locale.ro.ts` beside it. Both stay frozen for epics 2, 3 and 4.
- Reproduced on 2026-12-15 on the development server with an added company: the table showed "no match", and the button changed nothing.
- A user can reach this from story 4.1 on: the client tree lists a new company before it has an RO identifier. Story 4.2 adds the RO identifier and the user whose clients have no parcels.
- The last rule of story 1.5 for E01-REQ-19, "Match nothing", now applies only when the client selection has parcels.
