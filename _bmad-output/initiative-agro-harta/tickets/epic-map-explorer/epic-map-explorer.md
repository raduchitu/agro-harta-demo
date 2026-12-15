---
type: epic
title: "Users explore clients, parcels and blocks on one map"
parent: initiative-agro-harta
covers: [CAP-1]
invariants: ["INV-1", "INV-3", "INV-4"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: []
status: done
refined: true
risk: medium
---

# Users explore clients, parcels and blocks on one map

## Description

Phase 1 (P0). Turns the skeleton into a usable map explorer: demo accounts, client tree, layers, block details and a table in step with the map. It also completes the shared contracts that Phases 2 to 4 build on.

## Outcome

An administrator, a company user and a farmer each explore exactly their own parcels on the map and in the table.

## Requirements

- **E01-REQ-01 — Switch account:** WHEN the reviewer selects a demo account, the application shall show only the data in that account's scope.
- **E01-REQ-02 — Hide unavailable screens:** The navigation shall show the import screen only to a user with the `shp.import` permission.
- **E01-REQ-03 — Reset demo data:** WHEN the reviewer confirms "reset demo data", the store shall replace every table with a new seed.
- **E01-REQ-04 — Cancel reset:** IF the reviewer cancels the reset, THEN the store shall keep the current data.
- **E01-REQ-05 — Show hierarchy:** The client tree shall show holdings, their companies, independent companies, farmers and RO identifiers with parcel counts.
- **E01-REQ-06 — Filter by client:** WHEN the user selects a tree node, the map shall show and fit only the parcels under that node.
- **E01-REQ-07 — Clear filter:** WHEN the user clears the filter, the map shall show every parcel in the user's scope.
- **E01-REQ-08 — Scope the tree:** The client tree shall omit clients outside the user's scope.
- **E01-REQ-09 — Toggle layers:** WHEN the user toggles a layer, the map shall change only that layer.
- **E01-REQ-10 — Switch base map:** WHEN the user selects satellite or street view, the map shall change the base map and keep all layers.
- **E01-REQ-11 — Explain styles:** The map shall show a legend entry for each visible layer.
- **E01-REQ-12 — Collapse panels:** WHEN the user collapses a panel, the map shall fill the free space.
- **E01-REQ-13 — Show block details:** WHEN the user clicks a visible physical block, the application shall show its id, locality and county.
- **E01-REQ-14 — Highlight block:** The map shall highlight the selected block.
- **E01-REQ-15 — Respect the top layer:** WHEN a parcel covers the clicked point and parcels are visible, the map shall report the parcel.
- **E01-REQ-16 — Clear selection:** WHEN the user clicks an empty part of the map, the application shall clear the selection.
- **E01-REQ-17 — Select on the map:** WHEN the user clicks a parcel, the table shall highlight and scroll to its row.
- **E01-REQ-18 — Select in the table:** WHEN the user selects a row, the map shall highlight the parcel and bring it into view.
- **E01-REQ-19 — Sort and search:** The table shall sort by any column and filter rows by text, county, crop and coverage status.
- **E01-REQ-20 — Show a summary:** WHEN a parcel is selected, the right panel shall show its number, owner, RO identifier, area, crop and coverage status.
- **E01-REQ-21 — Hide foreign parcels:** IF a parcel is outside the user's scope, THEN the table shall not list or find it.
- **E01-REQ-22 — Show area figures:** The dashboard shall show the insured and uninsured hectares of the parcels in the user's scope, narrowed by the client filter.
- **E01-REQ-23 — Count partial cover:** The dashboard shall count only the insured area of a parcel with partial cover as insured.
- **E01-REQ-24 — Follow changes:** WHEN a policy changes, the dashboard shall show the new figures without a page reload.
- **E01-REQ-25 — Provide components:** The component library shall provide button, text field, select, date field, tabs, dialog, confirmation and message components.
- **E01-REQ-26 — Share scenario steps:** The common step definitions shall cover sign-in and parcel selection.
- **E01-REQ-27 — Prove the edit session:** A throwaway trial shall drag a vertex with Terra Draw through `startEdit` on the fallback map.
- **E01-REQ-28 — Freeze contracts:** The architecture document shall record the date on which the shared files were frozen.
- **E01-REQ-29 — Know every county:** The domain shall list the 41 counties and Bucharest with their official codes.
- **E01-REQ-30 — Cover declared crops:** The domain crop types shall include two-row barley, fodder plants and uncultivated land.
- **E01-REQ-31 — Carry parcel data:** The import contract shall carry the number of each parcel and an optional crop with type, season and declared hectares.
- **E01-REQ-32 — Lock other controls:** WHILE a boundary edit is open, the application shall disable the parcel table, the client tree, the layer toggles and the account menu.
- **E01-REQ-33 — Keep clicks in the editor:** WHILE a boundary edit is open, the map shall report no click to the application.
- **E01-REQ-34 — Ask before leaving:** IF the user opens another screen while a boundary edit is open, THEN the application shall ask before it discards the draft.
- **E01-REQ-35 — Share form rules:** The shared code shall provide date formats, decimal input, the two-decimal area check, the policy term and typed refusal errors.
- **E01-REQ-36 — Say when there are no parcels:** IF the client selection has no parcels, THEN the table shall say so and shall not offer to clear the search and filters.
- **E01-REQ-37 — Protect unsaved input:** IF an action would discard unsaved input in a parcel form, THEN the application shall ask before it discards the input.
- **E01-REQ-38 — Name the active crop filter:** WHILE a crop filter is active, the filter shall show the chosen crop, also when no parcel has that crop.

## Story Coverage Matrix

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **1.1** | A reviewer switches demo accounts and resets the demo | E01-REQ-01 to 04 | INV-1, INV-4 | A1, F1, F2 |
| **1.2** | Users filter the map with the client tree | E01-REQ-05 to 08 | INV-1 | F2 |
| **1.3** | Users choose layers, base map and panel sizes | E01-REQ-09 to 12 | INV-3, INV-4 | D1, D4, D5 |
| **1.4** | Users inspect a physical block | E01-REQ-13 to 16 | INV-3 | D2, D3 |
| **1.5** | Users select a parcel on the map or in the table | E01-REQ-17 to 21 | INV-1, INV-3 | B1, C1, E3, F2, F5 |
| **1.6** | The dashboard shows insured and uninsured area | E01-REQ-22 to 24 | INV-1 | E6 |
| **1.7** | Shared components and contracts are ready for parallel work | E01-REQ-25 to 35 | INV-3 | none (enabler) |
| **1.8** | The table says when a client has no parcels | E01-REQ-36 | INV-1 | none |
| **1.9** | The map explorer is ready for the record forms | E01-REQ-37, E01-REQ-38 | INV-1 | none (enabler) |

## Done when

- Scenario D and the first scenario F run without `@pending` and pass.
- The dashboard shows insured and uninsured area, calculated from the store.
- The files listed as frozen in the architecture document need no change for epics 2, 3 and 4.

## Boundaries

- Non-goal: editing any parcel data; owner: epic-parcel-records and epic-boundary-editing.
- Non-goal: creating or editing clients; owner: epic-clients-and-import.
- Touch point: the current crop and coverage status columns read seeded records; owner of the records: epic-parcel-records.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, File ownership

## Notes

- Decision: 2026-12-13 — stories run in table order by one agent, because several share the map explorer files.
- Decision: 2026-12-13, owner — replan after a real parcel file arrived: story 1.7 extends the counties, the crop types and the import contract before the freeze (E01-REQ-29 to 31). See AD-13.
- Decision: 2026-12-13, owner — a block and a parcel are never selected together: selecting one clears the other (stories 1.4 and 1.5).
- Decision: 2026-12-13, owner — a collapsed right panel opens when the user selects a block (story 1.4) or a parcel (story 1.5).
- Decision: 2026-12-14, owner — the client filter also narrows the two dashboard figures, and the dashboard names the filtered client (E01-REQ-22). This answers the open question in story 1.2.
- Decision: 2026-12-14, owner — a boundary edit locks the other controls of the application, and opening another screen asks first (E01-REQ-32 to 34). Story 1.7 builds this, because epic 3 does not own those files.
- Decision: 2026-12-15, owner — story 1.8 gives a client without parcels its own table message, without a button (E01-REQ-36). It lands before epics 2, 3 and 4 start, because `ParcelTable.tsx` is frozen for them.
- Decision: 2026-12-15, owner — the application asks before unsaved input in a parcel form is lost, and an active crop filter always shows its crop (E01-REQ-37 and 38). Story 1.9 changes the frozen files for both, before epics 2, 3 and 4 start.
