---
id: 5
type: story
title: "Users select a parcel on the map or in the table"
parent: epic-map-explorer
covers: ["E01-REQ-17", "E01-REQ-18", "E01-REQ-19", "E01-REQ-20", "E01-REQ-21"]
invariants: ["INV-1", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/b-edit-boundaries.feature", "tests/e2e/features/c-agricultural-data.feature", "tests/e2e/features/e-insurance-coverage.feature", "tests/e2e/features/f-farmer-access.feature"]
after: [4]
refined: true
hitl: false
risk: medium
---

# Users select a parcel on the map or in the table

## Description

A sortable, searchable table lists the visible parcels with crop, area and coverage status, and shares one selection with the map. The right panel shows a summary of the selected parcel.

**Story 1.5. Scenario steps made possible:** B1, C1, E3, F2, F5. This completes the first scenario F.

## Requirements

- **E01-REQ-17 — Select on the map:** WHEN the user clicks a parcel, the table shall highlight and scroll to its row.
- **E01-REQ-17 — Highlight one row:** The table shall highlight only the row of the selected parcel.
- **E01-REQ-17 — Reveal a hidden row:** IF the table's search or filters hide the clicked parcel, THEN the table shall clear its search and filters.
- **E01-REQ-17 — Keep the map still:** WHEN the user clicks a parcel on the map, the map shall keep its centre and zoom.
- **E01-REQ-17 — Open the table later:** WHEN the user opens the collapsed table panel, the table shall scroll to the row of the selected parcel.
- **E01-REQ-18 — Select in the table:** WHEN the user selects a row, the map shall highlight the parcel and bring it into view.
- **E01-REQ-18 — Zoom to the parcel:** WHEN the user selects a row, also the selected one, the map shall fit its view to that parcel.
- **E01-REQ-18 — Turn the layer on:** IF the parcel layer is off when the user selects a row, THEN the application shall turn the layer on.
- **E01-REQ-18 — Keep it visible:** The parcel highlight shall be visible on both base maps, on the plain background and beside neighbouring parcels.
- **E01-REQ-18 — Clear with the layer:** WHEN the user turns the parcel layer off, the application shall clear the parcel selection.
- **E01-REQ-18 — Clear with the client filter:** WHEN the client filter excludes the selected parcel, the application shall clear the parcel selection.
- **E01-REQ-19 — Sort and search:** The table shall sort by any column and filter rows by text, county, crop and coverage status.
- **E01-REQ-19 — Follow the client filter:** WHILE a client filter is active, the table shall list only the parcels under that client.
- **E01-REQ-19 — Combine filters:** The table shall list only the rows that match the search text and every chosen filter.
- **E01-REQ-19 — Ignore accents:** The text search shall ignore upper case, lower case and diacritics.
- **E01-REQ-19 — Leave the map alone:** WHEN the user searches or filters the table, the map shall keep its parcels, its view and the parcel selection.
- **E01-REQ-19 — Match nothing:** IF no row matches, THEN the table shall show a message with a button that clears the search and filters.
- **E01-REQ-19 — Start clean:** WHEN the user switches the account or resets the demo data, the table shall clear its search and filters.
- **E01-REQ-20 — Show a summary:** WHEN a parcel is selected, the right panel shall show its number, owner, RO identifier, area, crop and coverage status.
- **E01-REQ-20 — Open the panel:** WHEN the user selects a parcel while the right panel is collapsed, the right panel shall open.
- **E01-REQ-20 — Miss a crop:** IF a parcel has no crop, THEN the table and the summary shall show a dash as its crop.
- **E01-REQ-21 — Hide foreign parcels:** IF a parcel is outside the user's scope, THEN the table shall not list or find it.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document. Exception: the parcel summary (Decision in Notes).
- Must not change: one selection at a time, a click on empty map, and the block selection rules (story 1.4).
- Must not change: an account switch and a demo reset clear the selection (story 1.1).
- Must not change: what the browser stores (AD-10). A page reload clears the selection, the search, the filters and the sort order.
- Not in this story: the six detail tabs (story 2.1), crop colours (story 2.2), the coverage layer (story 2.5) and the Excel export (story 5.3).

## Verification

Every case starts as administrator at 1440 x 900, with satellite view, both layers on, all panels open, no client filter and nothing selected, unless it says otherwise. Before a click on a parcel on the map, select its RO identifier in the tree, unless the case names another way to zoom. The values come from the demo data of 40 parcels.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-17 | Zoom to "RO900000007"; click parcel 001 on the map; then click parcel 003 | Only row 001, then only row 003, is highlighted and in view; the map does not move | E2E |
| E01-REQ-17, hidden row | Search "Nuci"; click parcel 001 on the map | The search is empty; row 001 is highlighted and in view | E2E |
| E01-REQ-17, row not hidden | Search "Moara"; click parcel 001 on the map | The search stays "Moara"; row 001 is highlighted | E2E |
| E01-REQ-17, collapsed table | Select "Teleorman Cereale SRL (demo)" and collapse the table; click parcel 033 on the map; open the table | The table stays collapsed after the click; row 033 is in view after opening | E2E |
| E01-REQ-18 | Select row 030 | Parcel 030 is highlighted and completely in view; the scale bar reads "500 m" | E2E |
| E01-REQ-18, same row | Select row 030; drag the map away; select row 030 again | Parcel 030 is completely in view again | E2E |
| E01-REQ-18, layer off | Parcels off; select row 030 | The "Parcele" box is checked; parcel 030 is highlighted | E2E |
| E01-REQ-18, visible | Select row 017 on satellite, street and off | Parcel 017 differs from parcels 016 and 018 each time | By eye |
| E01-REQ-18, clear with the layer | Select row 030; parcels off; parcels on | No highlighted row, no highlight and no summary at each step; the table still lists 40 rows | E2E, unit |
| E01-REQ-18, client filter excludes | Select row 030; select "Agro Farm SRL (demo)"; clear the client filter | No selection at each step | E2E, unit |
| E01-REQ-18, client filter includes | Select row 030; select "RO900000008" | Parcel 030 is still selected | E2E, unit |
| E01-REQ-19 | Search "Amara"; sort by area, smallest first; then largest first | 5 rows: 020, 019, 018, 017, 016; then the reverse | E2E |
| E01-REQ-19, every column | Sort by each column in both directions | Area sorts by value, parcel number "9" comes before "10", text follows the Romanian alphabet | Unit |
| E01-REQ-19, filters | County "Ialomița"; then crop "Grâu"; then the status that needs attention | 10 rows; 016, 019, 023, 025; then 016 and 025 | E2E |
| E01-REQ-19, client filter | Select "Agro Farm SRL (demo)" | 10 rows, the same parcels as on the map | E2E |
| E01-REQ-19, accents | Search "STEFAN voda" | 013, 014 and 015 | E2E |
| E01-REQ-19, map unchanged | Search "Amara" | The map still shows 40 parcels and does not move | E2E |
| E01-REQ-19, selection kept | Select row 030; search "Amara"; clear the search | Parcel 030 keeps its highlight and its summary; its row is highlighted again | E2E |
| E01-REQ-19, no match | County "Ilfov", search "Amara"; press the button in the message | A message and no rows; then 40 rows | E2E |
| E01-REQ-19, account switch | County "Constanța"; switch to the farmer | The farmer's 4 rows | E2E |
| E01-REQ-20 | Select parcel 001 | "001", "Maria Ionescu (demo)", "RO900000007", "30,90 ha", "Porumb", "Asigurată" | E2E |
| E01-REQ-20, collapsed panel | Collapse the right panel; select a parcel on the map; collapse it again; select a row | The panel opens both times | E2E |
| E01-REQ-20, edited boundary | A parcel with an edited boundary | Table and summary use the area of the edited boundary (AD-8) | Unit |
| E01-REQ-20, no crop | A parcel without a crop record | A dash in the table and the summary; the crop filter hides the row | Unit |
| E01-REQ-21 | Farmer account; search "001" | 4 rows before the search: 019, 020, 024, 025; then no rows | E2E |
| Boundary, block and empty map | Select row 017; click block IL-0001 on the road between parcels 016 and 017; select row 017; click empty map | The row loses its highlight each time | E2E |
| Boundary, return | Select row 030; open "Clienți", then "Hartă" | Parcel 030 is still selected; its row is in view | E2E |
| First scenario F | Run it without `@pending` | It passes | E2E |

Verify: Select five parcels alternately on the map and in the table; the two views always agree.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-7, AD-8, AD-10, AD-11
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B1
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C1
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E3
- scenario — tests/e2e/features/f-farmer-access.feature, steps F2, F5

## Notes

- Decision: 2026-12-13, owner — turning the parcel layer off clears the parcel selection, as for blocks. Selecting a row turns the layer on again.
- Decision: 2026-12-13, owner — the table's search and filters narrow the table only. A click on a parcel that they hide clears them.
- Decision: 2026-12-13, owner — when the table's search or filters hide the row of the selected parcel, the parcel stays selected on the map and in the right panel.
- Decision: 2026-12-13, owner — the client filter clears the selection of a parcel that it excludes. Clearing the filter does not bring the selection back.
- Decision: 2026-12-13, owner — selecting a row always zooms the map to the parcel, at the scale where the scale bar reads "500 m". A parcel under 300 m long takes about half of the map, and one too large for that view is shown whole.
- The epic Notes hold two owner decisions that this story shares with story 1.4: one selection at a time, and a collapsed right panel opens on a selection. The second one also applies to a selection in the table.
- Decision: 2026-12-13, owner — the columns are number, owner, RO identifier, county, locality, area, crop and coverage status. The first sort order is by number.
- Decision: 2026-12-13, owner — the text search finds the typed text anywhere in number, owner, RO identifier or locality, so "001" also finds RO900000001. It does not tolerate typos, because codes and parcel numbers differ by one character. County, crop and status have their own filters.
- Decision: 2026-12-13, owner — the status names are "Asigurată" (fixed by scenario E), "Neasigurată" and "Necesită atenție".
- Decision: 2026-12-13, owner — a click on the map does not open a collapsed table panel.
- Decision: 2026-12-13, owner — the search, the filters and the sort order last until the user leaves the map screen. The selection survives a change of screen, like a block selection.
- Decision: 2026-12-13, owner — this story may fill the parcel summary and its texts in the parcel details feature, although the file ownership table gives that folder to epic 2. Story 2.1 replaces the summary with the tabs.
- The county and crop filters list only the values found in the parcels in the user's scope, also while a client filter is active. Story 1.7 extends the lists to 42 counties and 10 crops.
- The unit checks for an edited boundary and a missing crop cover the values that the table and the summary share. The project has no component tests, and the demo data has neither case.
- One browser test of story 1.4 clicks a parcel and expects the empty text in the right panel. This story changes that expectation to the parcel summary without block details (E01-REQ-20).
- Step C1 works only for a parcel in the user's scope. Scenario C itself names a parcel outside it; story 2.1 handles that.
- A parcel number is unique only within one import. Two rows can show the same number.
- Crop and status names are shared texts: stories 2.2 and 2.5 use the same names in the legend.
- The coverage layer of story 2.5 lies above the parcels and takes their clicks, and epic 2 does not own the map explorer files. Treat a click on that layer as a click on the parcel now, and send it the selection too.
- The table panel is 176 pixels high, which leaves about three rows under the search and the column names. The builder may make it higher.
- This story removes `@pending` from the first scenario F and writes its steps, the farmer sign-in included. Story 1.7 completes the common steps (E01-REQ-26).
- No UX design exists (Decision of 2026-12-13 in the initiative Notes). The builder chooses the highlight style and the layout of the table and the summary.
