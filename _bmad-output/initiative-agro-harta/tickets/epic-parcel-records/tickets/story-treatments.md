---
id: 3
type: story
title: "Users keep a list of treatments"
parent: epic-parcel-records
covers: ["E02-REQ-08", "E02-REQ-09", "E02-REQ-10", "E02-REQ-11"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: [2]
refined: false
hitl: false
risk: low
---

# Users keep a list of treatments

## Description

The treatments tab lists, adds, edits and deletes treatments.

**Story 2.3. Scenario steps made possible:** C3, C5, C6.

## Requirements

- **E02-REQ-08 — Add treatment:** WHEN the user saves a valid treatment, the treatments tab shall list it by date, newest first.
- **E02-REQ-09 — Edit and delete:** WHEN the user confirms a deletion, the store shall remove only that treatment.
- **E02-REQ-10 — Require fields:** IF the name, category, date or dosage is missing, THEN the form shall name the missing field.
- **E02-REQ-11 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-08 | Add two treatments | Both listed in order | E2E |
| E02-REQ-09 | Delete one of two | One remains | Unit, E2E |
| E02-REQ-10 | Save an empty form | Four messages; nothing saved | E2E |
| E02-REQ-11 | Farmer, foreign treatment id | `AccessDeniedError`; data unchanged | Unit |

Verify: Add, edit and delete a treatment, then reload the page.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.5, Agricultural Treatments
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C3, C5, C6

## Notes

- `deleteTreatment` receives a treatment id. Check the ownership of the parcel behind that record.
