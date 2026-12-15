---
id: 5
type: story
title: "Users see insurance coverage on the map"
parent: epic-parcel-records
covers: ["E02-REQ-15", "E02-REQ-16", "E02-REQ-17"]
invariants: ["INV-1", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: [2, "1.7"]
refined: true
hitl: false
risk: low
---

# Users see insurance coverage on the map

## Description

A coverage layer colours parcels green, red or orange, with a legend.

**Story 2.5. Scenario steps made possible:** E1, E2, E3.

## Requirements

- **E02-REQ-15 — Colour by status:** WHILE the coverage layer is on, the map shall colour parcels green, red or orange by coverage status.
- **E02-REQ-15 — Offer a toggle:** The layer controls shall offer a toggle for the coverage layer, which is off at the start.
- **E02-REQ-15 — Follow the client:** WHILE a client filter is active, the coverage layer shall show only the parcels under that client.
- **E02-REQ-15 — Stay readable over crops:** WHILE the parcel layer is also on, each coverage colour shall remain recognisable over every crop colour.
- **E02-REQ-15 — Outline each parcel:** The coverage layer shall draw every parcel outline in the outline colour of the parcel layer.
- **E02-REQ-15 — Use the boundary in use:** The coverage layer shall draw the edited boundary of a parcel that has one.
- **E02-REQ-16 — Explain colours:** WHILE the coverage layer is on, the map shall show a legend for the three statuses.
- **E02-REQ-17 — Select through the layer:** WHEN the user clicks a parcel in the coverage layer, the application shall select that parcel.
- **E02-REQ-17 — Highlight in the layer:** WHILE the coverage layer is on, the map shall highlight the selected parcel, also when the parcel layer is off.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: the status rules (AD-7) and the status names "Asigurată", "Neasigurată" and "Necesită atenție".
- Must not change: turning the coverage layer on or off keeps the parcel selection.
- Not in this story: filters and figures by insurance (story 5.2).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-15 | Administrator; turn "Asigurări" on | Parcel 001 is green, 002 is red and 004 is orange, as in the table column | Unit, E2E |
| E02-REQ-15, start | Open the map | The toggle exists and is off; no coverage colour or legend entry | E2E |
| E02-REQ-15, client | Layer on; select "Agro Farm SRL (demo)" | Only its 10 parcels have coverage colours | E2E |
| E02-REQ-15, over crops | Both layers on, on satellite, street and off; stored data with each of the 10 crop types and "no crop" under each status | The three statuses can be told apart over every crop colour | By eye |
| E02-REQ-15, outline | Parcels off, coverage on | Parcels of each status have an outline in the outline colour of the parcel layer | Unit, by eye |
| E02-REQ-15, edited boundary | A parcel with an edited boundary | The layer uses the edited boundary | Unit |
| E02-REQ-16 | Turn the layer on, then off | Three entries with the status names appear, then disappear | E2E |
| E02-REQ-16, missing status | Layer on; select "RO900000008", which has no orange parcel | Still three status entries | E2E |
| E02-REQ-16, space | Administrator, all layers on, all panels open, 1440 x 900; stored data with all 10 crop types and a parcel without a crop | The 15 legend entries are completely visible and cover no other label | E2E |
| E02-REQ-17 | Layer on; click parcel 002, which is red | Parcel 002 is selected in the table and the right panel | E2E |
| E02-REQ-17, parcel layer off | Parcels off, coverage on; click parcel 002 | Parcel 002 is selected and highlighted | E2E |
| Boundary, selection | Parcels off, coverage on; click parcel 002; turn coverage off | Parcel 002 stays selected in the table and the right panel | E2E |
| INV-1 | Farmer; turn the layer on | Only the farmer's 4 parcels have coverage colours: 019 green, 020 and 024 red, 025 orange | E2E |

Verify: Compare the colours of five parcels with the status column of the table.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 5.1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-7, AD-8
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E1, E2, E3

## Notes

- Decision: 2026-12-15, owner — while the coverage layer is on, the crop colours below it need not be readable. The crop entries stay in the legend while the parcel layer is on.
- E01-REQ-06 already says that the map shows only the parcels under the selected client, so this layer follows the same rule.
- It waits for story 2.2: the colours must stay readable over the crop colours, and both stories change the same map tests.
- Supply the layer from the first render, also while it is off (AD-3). Without it, the layer controls show no toggle.
- Use parcel ids as feature ids and set `highlight`. The map explorer already handles the click and the selection of this layer (story 1.5).
- The layer lies above the parcel layer, so a transparent fill mixes with the crop colour below.
- The demo data has only 7 of the 10 crop types, and every demo parcel has a crop. The check over every crop colour needs stored data, as in the browser tests of story 2.2.
- Turning the parcel layer off still clears the selection, also while the coverage layer is on (owner decision in story 1.5).
- Known test change: the number of layer toggles in the map layer tests, from two to three. The layer is off at the start, so the existing legend texts and colour limits stay valid.
