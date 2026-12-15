---
id: 4
type: story
title: "Users record observations"
parent: epic-parcel-records
covers: ["E02-REQ-12", "E02-REQ-13", "E02-REQ-14", "E02-REQ-25", "E02-REQ-28", "E02-REQ-29"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: [3]
refined: true
hitl: false
risk: low
---

# Users record observations

## Description

The observations tab adds dated notes with the author and optional labels. This completes scenario C.

**Story 2.4. Scenario steps made possible:** C4, C5, C6. This completes scenario C.

## Requirements

- **E02-REQ-12 — Add observation:** WHEN the user saves an observation, the store shall add the current user as author and today as date.
- **E02-REQ-12 — Show every field:** The observations tab shall show the text, date, author name and labels of each observation.
- **E02-REQ-12 — Accept labels:** The form shall accept any number of labels, also none.
- **E02-REQ-12 — Say there are none:** IF a parcel has no observations, THEN the observations tab shall say so.
- **E02-REQ-13 — Require text:** IF the text is empty or has only spaces, THEN the form shall show an error and save nothing.
- **E02-REQ-14 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-25 — Keep records read-only:** IF the user lacks the `parcels.editRecords` permission, THEN the observations tab shall show the observations without the form.
- **E02-REQ-28 — Order observations:** The observations tab shall list observations by date, newest first.
- **E02-REQ-28 — Order one day:** IF two observations have the same date, THEN the observations tab shall list the one added last first.
- **E02-REQ-29 — Protect unsaved input:** WHILE the observation form has unsaved input, the form shall report it to the question of E01-REQ-37.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Not in this story: editing or deleting an observation (Decision in the epic Notes).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-12 | Company user, parcel 016: add a note with two labels | The note shows "Mihai Agro Farm (demo)", today and both labels; also after a reload | Unit, E2E |
| E02-REQ-12, no labels | Add a note without labels | Saved | E2E |
| E02-REQ-12, none | Parcel 017, which has no observations | A text that says so | E2E |
| E02-REQ-13 | Save an empty note; save only spaces | Error message each time; nothing saved | E2E |
| E02-REQ-14 | Farmer, foreign parcel id; farmer without `parcels.editRecords`, own parcel | `AccessDeniedError` each time; data unchanged | Unit |
| E02-REQ-25 | The farmer's stored permissions without `parcels.editRecords` | The observations are visible; no form | E2E |
| E02-REQ-28 | Parcel 016 has one older note; add two today | The second new one, the first new one, the older one | E2E |
| E02-REQ-29 | Type a text without saving; open "Panou general"; cancel | The question; the input stays | E2E |
| Scenario C | Run it without `@pending` | It passes: the crop, treatment and observation are saved in their own tabs | E2E |

Verify: Add an observation with two labels and read it after a page reload.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.5, Observations
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C4, C5, C6

## Notes

- This story removes `@pending` from scenario C and writes its steps. It waits for story 2.3, because the scenario also needs a treatment.
- Steps C2 to C4 fill the three forms, and step C5 saves each tab. An unsaved form survives a change of tab.
