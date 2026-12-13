---
id: 2
type: story
title: "Users assign the current crop"
parent: epic-parcel-records
covers: ["E02-REQ-04", "E02-REQ-05", "E02-REQ-06", "E02-REQ-07"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: [1]
refined: false
hitl: false
risk: low
---

# Users assign the current crop

## Description

The crops tab edits the crop per season, and each crop type has its own colour on the map.

**Story 2.2. Scenario steps made possible:** C2, C5, C6.

## Requirements

- **E02-REQ-04 — Save crop:** WHEN the user saves a crop, the store shall keep one crop for that parcel and season.
- **E02-REQ-05 — Colour by crop:** The parcel layer shall give each crop type its own colour with a legend entry.
- **E02-REQ-06 — Reject excess area:** IF the cultivated area exceeds the parcel area, both rounded to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-07 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-04 | Save "Rapiță" for a season that has "Grâu" | One record, "Rapiță" | Unit, E2E |
| E02-REQ-05 | Change a crop | The polygon colour changes | Unit, E2E |
| E02-REQ-06 | 100 ha on a 20 ha parcel | Error message; data unchanged | Unit, E2E |
| E02-REQ-06, rounding | 20.00 ha and 20.01 ha on a parcel of 19.996 ha | Saved; error message | Unit |
| E02-REQ-07 | Farmer, foreign parcel id | `AccessDeniedError`; data unchanged | Unit |

Verify: Set a crop and see it in the tab, in the table and in the map colour.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.5, Current Crop
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-8
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C2, C5, C6

## Notes

- Decision: 2026-12-13, owner — areas are compared at two decimals (AD-8). Declared areas are rounded, so an exact comparison rejects about half of the correct values.
