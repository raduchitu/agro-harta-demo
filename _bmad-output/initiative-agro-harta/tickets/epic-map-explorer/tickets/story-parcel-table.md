---
id: 5
type: story
title: "Users select a parcel on the map or in the table"
parent: epic-map-explorer
covers: ["E01-REQ-17", "E01-REQ-18", "E01-REQ-19", "E01-REQ-20", "E01-REQ-21"]
invariants: ["INV-1", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/b-edit-boundaries.feature", "tests/e2e/features/c-agricultural-data.feature", "tests/e2e/features/e-insurance-coverage.feature", "tests/e2e/features/f-farmer-access.feature"]
after: [4]
refined: false
hitl: false
risk: medium
---

# Users select a parcel on the map or in the table

## Description

A sortable, searchable table lists the visible parcels with crop, area and coverage status, and shares one selection with the map.

**Story 1.5. Scenario steps made possible:** B1, C1, E3, F2, F5.

## Requirements

- **E01-REQ-17 — Select on the map:** WHEN the user clicks a parcel, the table shall highlight and scroll to its row.
- **E01-REQ-18 — Select in the table:** WHEN the user selects a row, the map shall highlight the parcel and bring it into view.
- **E01-REQ-19 — Sort and search:** The table shall sort by any column and filter rows by text, county, crop and coverage status.
- **E01-REQ-20 — Show a summary:** WHEN a parcel is selected, the right panel shall show its number, owner, RO identifier, area, crop and coverage status.
- **E01-REQ-21 — Hide foreign parcels:** IF a parcel is outside the user's scope, THEN the table shall not list or find it.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-17 | Click parcel 001 | Row 001 is highlighted and in view | E2E |
| E01-REQ-18 | Select row 030 | Parcel 030 is highlighted in view | E2E |
| E01-REQ-19 | Search "Amara", sort by area | Only Amara rows, ordered by area | E2E |
| E01-REQ-20 | Select parcel 001 | The six values are shown | E2E |
| E01-REQ-21 | Farmer searches "001" | No result | E2E |

Verify: Select five parcels alternately on the map and in the table; the two views always agree.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-7, AD-8
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B1
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C1
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E3
- scenario — tests/e2e/features/f-farmer-access.feature, steps F2, F5

## Notes

- The county and crop filters list only the values found in the parcels the user can see. Story 1.7 extends the lists to 42 counties and 10 crops.
