---
id: 4
type: story
title: "Users record observations"
parent: epic-parcel-records
covers: ["E02-REQ-12", "E02-REQ-13", "E02-REQ-14"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: [2]
refined: false
hitl: false
risk: low
---

# Users record observations

## Description

The observations tab adds dated notes with the author and optional labels.

**Story 2.4. Scenario steps made possible:** C4, C5, C6.

## Requirements

- **E02-REQ-12 — Add observation:** WHEN the user saves an observation, the store shall add the current user as author and today as date.
- **E02-REQ-13 — Require text:** IF the text is empty, THEN the form shall show an error and save nothing.
- **E02-REQ-14 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-12 | Company user adds a note | The note shows the user name and today | Unit, E2E |
| E02-REQ-13 | Save an empty note | Error message | E2E |
| E02-REQ-14 | Farmer, foreign parcel id | `AccessDeniedError`; data unchanged | Unit |

Verify: Add an observation with two labels and read it after a page reload.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.5, Observations
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C4, C5, C6
