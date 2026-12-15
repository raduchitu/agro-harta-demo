---
id: 3
type: story
title: "Users keep a list of treatments"
parent: epic-parcel-records
covers: ["E02-REQ-08", "E02-REQ-09", "E02-REQ-10", "E02-REQ-11", "E02-REQ-23", "E02-REQ-25", "E02-REQ-26", "E02-REQ-29", "E02-REQ-35"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: [2]
refined: true
hitl: false
risk: low
---

# Users keep a list of treatments

## Description

The treatments tab lists, adds, edits and deletes treatments.

**Story 2.3. Scenario steps made possible:** C3, C5, C6.

## Requirements

- **E02-REQ-08 — Add treatment:** WHEN the user saves a valid treatment, the treatments tab shall list it by date, newest first.
- **E02-REQ-08 — Order one day:** IF two treatments have the same date, THEN the treatments tab shall list the one added last first.
- **E02-REQ-08 — Show every field:** The treatments tab shall show the name, category, date, dosage and notes of each treatment.
- **E02-REQ-08 — Say there are none:** IF a parcel has no treatments, THEN the treatments tab shall say so.
- **E02-REQ-09 — Delete treatment:** WHEN the user confirms a deletion, the store shall remove only that treatment.
- **E02-REQ-09 — Cancel a deletion:** IF the user cancels the deletion, THEN the store shall keep the treatment.
- **E02-REQ-10 — Require fields:** IF the name, category, date or dosage is missing, THEN the form shall name the missing field and save nothing.
- **E02-REQ-11 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-23 — Edit treatment:** WHEN the user saves an edited treatment, the store shall replace only that treatment.
- **E02-REQ-25 — Keep records read-only:** IF the user lacks the `parcels.editRecords` permission, THEN the treatments tab shall show the treatments without edit controls.
- **E02-REQ-26 — Refuse foreign records:** IF a change names a treatment that belongs to another parcel, THEN the store shall refuse the change.
- **E02-REQ-29 — Protect unsaved input:** WHILE the treatment form has unsaved input, the form shall report it to the question of E01-REQ-37.
- **E02-REQ-29 — Edit one at a time:** WHILE a treatment form is open, the treatments tab shall disable its add, edit and delete controls outside the form.
- **E02-REQ-35 — Limit the date:** IF the treatment date is before 1 January 2000, THEN the form shall show an error and save nothing.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Not in this story: a latest treatment date. It may be in the future (Decision in the epic Notes).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-08 | Parcel 016, which has none: add one dated today, then one dated yesterday | First "none"; then today's above yesterday's, each with all its fields; the same after a reload | E2E |
| E02-REQ-08, future | Add one dated tomorrow | Saved, and listed first | E2E |
| E02-REQ-08, one day | Add two treatments dated today; then change the dosage of the first one | The second one is above the first one, also after the edit | Unit, E2E |
| E02-REQ-09 | Delete one of two and confirm | The other one remains | Unit, E2E |
| E02-REQ-09, cancel | Delete and cancel | Both remain | E2E |
| E02-REQ-09, last one | Delete the only treatment and confirm | The text that says there are none | E2E |
| E02-REQ-10 | Save an empty form; save one with only spaces as name and dosage | Four messages; messages for name and dosage; nothing saved | E2E |
| E02-REQ-11 | Farmer: save for a foreign parcel id; delete a foreign treatment id. Farmer without `parcels.editRecords`: save and delete for an own parcel | `AccessDeniedError` each time; data unchanged | Unit |
| E02-REQ-23 | Change the dosage of one of two treatments | Only that dosage changes; there are still two | Unit, E2E |
| E02-REQ-25 | The farmer's stored permissions without `parcels.editRecords` | The treatments are visible; no add, edit or delete control | E2E |
| E02-REQ-26 | Farmer, own parcel 020: save with the id of a foreign treatment; then with the id of a treatment of own parcel 019 | `AccessDeniedError` each time; data unchanged | Unit |
| E02-REQ-26, unknown id | Farmer: save for an own parcel with an unknown treatment id; delete an unknown treatment id | `AccessDeniedError` each time; data unchanged | Unit |
| E02-REQ-29 | Type a name without saving; select another parcel; cancel | The question; the input stays | E2E |
| E02-REQ-29, one at a time | Edit one of two treatments | The controls of the other one and "add" are disabled; they work again after save or cancel | E2E |
| E02-REQ-29, two forms | Unsaved crop and unsaved treatment; save the treatment; select another parcel | The question still appears | E2E |
| E02-REQ-29, saved | Save a treatment; select another parcel | No question | E2E |
| E02-REQ-35 | 31 December 1999; 1 January 2000 | Error message and nothing saved; saved | Unit |
| E02-REQ-35, two-digit year | The date `0026-12-15`, which the browser gives for a typed year "26" | Error message at the date; nothing saved | E2E |

Verify: Add, edit and delete a treatment, then reload the page.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.5, Agricultural Treatments
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C3, C5, C6

## Notes

- `deleteTreatment` receives a treatment id. Check the ownership of the parcel behind that record.
- The rule for an open form is the same as in story 2.2 (Decision in its Notes).
- Decision: 2026-12-15, owner — the five categories are "Îngrășământ", "Erbicid", "Fungicid", "Insecticid" and "Altul". The domain has no Romanian names, so this story adds them to the texts of the parcel details.
- Decision: 2026-12-15, owner — of two treatments with the same date, the one added last comes first. An edit keeps its place among them.
- Decision: 2026-12-15, owner — the earliest treatment date is 1 January 2000. In Chromium, a typed year "26" is stored as year 0026. The list would show "15.12.26", which looks right, and sort it last.
