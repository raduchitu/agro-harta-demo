---
id: 2
type: story
title: "Users filter the map with the client tree"
parent: epic-map-explorer
covers: ["E01-REQ-05", "E01-REQ-06", "E01-REQ-07", "E01-REQ-08"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/f-farmer-access.feature"]
after: [1]
refined: false
hitl: false
risk: low
---

# Users filter the map with the client tree

## Description

An expandable tree shows holdings, companies, farmers and RO identifiers with parcel counts, and filters the map and the table.

**Story 1.2. Scenario steps made possible:** F2.

## Requirements

- **E01-REQ-05 — Show hierarchy:** The client tree shall show holdings, their companies, independent companies, farmers and RO identifiers with parcel counts.
- **E01-REQ-06 — Filter by client:** WHEN the user selects a tree node, the map shall show and fit only the parcels under that node.
- **E01-REQ-07 — Clear filter:** WHEN the user clears the filter, the map shall show every parcel in the user's scope.
- **E01-REQ-08 — Scope the tree:** The client tree shall omit clients outside the user's scope.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-05 | Administrator account | 2 holdings, 4 companies, 3 farmers, 8 RO identifiers | E2E |
| E01-REQ-06 | Select "Agro Farm SRL (demo)" | 10 parcels on the map | E2E |
| E01-REQ-07 | Clear the filter | 40 parcels for the administrator | E2E |
| E01-REQ-08 | Farmer account | One farmer, no companies | E2E |

Verify: As administrator, select a holding, a company and an RO identifier; the parcel count changes each time.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.1 and 7, screen 3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-11
- scenario — tests/e2e/features/f-farmer-access.feature, steps F2

## Notes

- Decision: the filter is applied inside the store hooks, so the map, the table and later the dashboard agree.
