---
id: 2
type: story
title: "Users filter the map with the client tree"
parent: epic-map-explorer
covers: ["E01-REQ-05", "E01-REQ-06", "E01-REQ-07", "E01-REQ-08"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/f-farmer-access.feature"]
after: [1]
refined: true
hitl: false
risk: low
---

# Users filter the map with the client tree

## Description

An expandable tree shows holdings, companies, farmers and RO identifiers with parcel counts, and filters the parcels on the map. The table of story 1.5 reads the same filtered parcels.

**Story 1.2. Scenario steps made possible:** F2 (tree and map; story 1.5 adds the table).

## Requirements

- **E01-REQ-05 — Show hierarchy:** The client tree shall show holdings, their companies, independent companies, farmers and RO identifiers with parcel counts.
- **E01-REQ-05 — Collapse a node:** WHEN the user collapses a tree node, the client tree shall hide the nodes under it.
- **E01-REQ-05 — Expand a node:** WHEN the user expands a tree node, the client tree shall show the nodes directly under it.
- **E01-REQ-06 — Filter by client:** WHEN the user selects a tree node, the map shall show and fit only the parcels under that node.
- **E01-REQ-06 — Keep the tree whole:** WHILE a filter is active, the client tree shall show the same nodes and parcel counts as without a filter.
- **E01-REQ-06 — Match nothing:** IF the filter matches no parcel in the user's scope, THEN the store shall return no parcels.
- **E01-REQ-07 — Clear filter:** WHEN the user clears the filter, the map shall show every parcel in the user's scope.
- **E01-REQ-08 — Scope the tree:** The client tree shall omit clients outside the user's scope.
- **E01-REQ-08 — Scope the counts:** The client tree shall count only the parcels in the user's scope.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document. Exception: the tree's texts (Decision in Notes).
- Must not change: an account switch and a demo reset clear the filter (story 1.1).
- Must not change: what the browser stores (AD-10). A page reload clears the filter.
- Must not change: the `@pending` tag of the first scenario in the scenario file. Story 1.5 completes steps F2 and F5.

## Verification

Counts come from the demo data: 40 parcels in 17 tree nodes. Every case starts with every node expanded and no filter, unless it says otherwise.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-05, hierarchy | Administrator account, every node expanded | 2 holdings, 4 companies, 3 farmers, 8 RO identifiers; "Teleorman Cereale SRL (demo)" is under no holding | E2E |
| E01-REQ-05, counts | Same | "Agro Group Câmpia (demo)" 16, "Dobrogea Agri Holding (demo)" 7; "Agro Farm SRL (demo)" 10, "Green Fields SRL (demo)" 6, "Terra Dobrogea SRL (demo)" 7, "Teleorman Cereale SRL (demo)" 6; "Ion Popescu (demo)" 4, "Maria Ionescu (demo)" 5, "Vasile Dumitru (demo)" 2; RO900000001 to RO900000008: 6, 4, 6, 7, 6, 4, 5, 2 | E2E |
| E01-REQ-05, collapse and expand | Collapse, then expand "Agro Group Câmpia (demo)" | Its 2 companies disappear, then return | E2E |
| E01-REQ-06, filter | Select "Agro Group Câmpia (demo)", "Agro Farm SRL (demo)", "RO900000002" and "Maria Ionescu (demo)" in turn | 16, 10, 4 and 5 parcels on the map | E2E |
| E01-REQ-06, fit | Select "RO900000008" | The map moves to its 2 parcels in Teleorman | By eye |
| E01-REQ-06, tree whole | "Agro Farm SRL (demo)" is selected | The tree shows the same 17 nodes and counts | E2E |
| E01-REQ-06, no match | Farmer account; the filter names "Agro Farm SRL (demo)" | The store returns no parcels | Unit |
| E01-REQ-07 | Select "Agro Farm SRL (demo)", then press the "clear filter" button | 40 parcels for the administrator | E2E |
| E01-REQ-08, farmer | Farmer account | Only "Ion Popescu (demo)" and RO900000006, each with 4 parcels | E2E |
| E01-REQ-08, company user | Company user account | "Agro Group Câmpia (demo)" 10, "Agro Farm SRL (demo)" 10, RO900000001 6, RO900000002 4; no "Green Fields SRL (demo)", no farmer | E2E |
| Boundary, account switch | Administrator selects "Agro Farm SRL (demo)", switches to the farmer, then back | 4 parcels, then 40 | E2E |
| Boundary, reload | Select "Agro Farm SRL (demo)", reload the page | 40 parcels | E2E |

Verify: As administrator, select "Agro Group Câmpia (demo)", then "Agro Farm SRL (demo)", then "RO900000002"; the map shows 16, 10 and 4 parcels. Press the "clear filter" button; the map shows 40.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.1 and 7, screen 3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-10, AD-11
- scenario — tests/e2e/features/f-farmer-access.feature, steps F2

## Notes

- Decision: the filter is applied inside the store hooks, so the map, the table and later the dashboard agree.
- Open question: does the tree filter also narrow the two dashboard figures of story 1.6? E01-REQ-22 says "the parcels in the user's scope"; the line above says the dashboard follows the filter. Radu leans towards yes (2026-12-13) and decides before story 1.6 is refined. This story is the same either way.
- Decision: 2026-12-13, owner — a company user's tree starts at the parent holding and shows only the user's own company under it.
- Decision: 2026-12-13, owner — the user clears the filter with a "clear filter" button beside the tree title.
- Decision: 2026-12-13, owner — this story may add the tree's texts to `src/features/clients/locale.ro.ts`, although the file ownership table gives that folder to epic 4.
- Open question: how is the selected node marked, and which levels start expanded? No UX design exists (Decision of 2026-12-13 in the initiative Notes). The builder decides during the work unless Radu supplies the answers.
