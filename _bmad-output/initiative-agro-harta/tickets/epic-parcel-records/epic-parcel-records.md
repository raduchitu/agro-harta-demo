---
type: epic
title: "Users record crops, treatments, observations and insurance"
parent: initiative-agro-harta
covers: [CAP-2]
invariants: ["INV-1", "INV-3"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-map-explorer"]
status: done
refined: true
risk: medium
---

# Users record crops, treatments, observations and insurance

## Description

Phase 2. Fills the parcel details tabs and adds the insurance coverage layer.

## Outcome

A user updates the agricultural and insurance records of a parcel and sees the change on the map, in the table and on the dashboard.

## Requirements

- **E02-REQ-01 — Show tabs:** WHEN a parcel is selected, the parcel panel shall show the six tabs named in spec section 3.5.
- **E02-REQ-02 — Show imported attributes:** The general tab shall show every original attribute with its imported name and value.
- **E02-REQ-03 — Use both places:** The details screen shall show the same content as the map side panel.
- **E02-REQ-04 — Save crop:** WHEN the user saves a crop, the store shall keep at most one main crop and one second crop for that parcel and season.
- **E02-REQ-05 — Colour by crop:** The parcel layer shall give each crop type its own colour, with a legend entry for each type on the map.
- **E02-REQ-06 — Reject excess area:** IF the cultivated area exceeds the parcel area, both rounded to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-07 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-08 — Add treatment:** WHEN the user saves a valid treatment, the treatments tab shall list it by date, newest first.
- **E02-REQ-09 — Delete treatment:** WHEN the user confirms a deletion, the store shall remove only that treatment.
- **E02-REQ-10 — Require fields:** IF the name, category, date or dosage is missing, THEN the form shall name the missing field.
- **E02-REQ-11 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-12 — Add observation:** WHEN the user saves an observation, the store shall add the current user as author and today as date.
- **E02-REQ-13 — Require text:** IF the text is empty, THEN the form shall show an error and save nothing.
- **E02-REQ-14 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-15 — Colour by status:** WHILE the coverage layer is on, the map shall colour parcels green, red or orange by coverage status.
- **E02-REQ-16 — Explain colours:** WHILE the coverage layer is on, the map shall show a legend for the three statuses.
- **E02-REQ-17 — Select through the layer:** WHEN the user clicks a parcel in the coverage layer, the application shall select that parcel.
- **E02-REQ-18 — Save policy:** WHEN a user with the `insurance.edit` permission saves a valid policy, the store shall keep one policy for that parcel.
- **E02-REQ-19 — Update the dashboard:** WHEN a policy is saved or deleted, the dashboard shall show the figures that follow from E01-REQ-22 and 23.
- **E02-REQ-20 — Show expiry:** The insurance tab shall show whether the policy is active, ends within 30 days, has expired or has not started.
- **E02-REQ-21 — Reject invalid data:** IF a policy has a missing or invalid value, THEN the form shall show an error and save nothing.
- **E02-REQ-22 — Keep others read-only:** IF the user lacks the `insurance.edit` permission, THEN the insurance tab shall show the policy without edit controls.
- **E02-REQ-23 — Edit treatment:** WHEN the user saves an edited treatment, the store shall replace only that treatment.
- **E02-REQ-24 — Delete policy:** WHEN the user confirms the deletion of a policy, the store shall remove only that policy.
- **E02-REQ-25 — Keep records read-only:** IF the user lacks the `parcels.editRecords` permission, THEN the crops, treatments and observations tabs shall show records without edit controls.
- **E02-REQ-26 — Refuse foreign records:** IF a change names a record that belongs to another parcel, THEN the store shall refuse the change.
- **E02-REQ-27 — Limit the season:** IF the crop season is after next year or before 2000, THEN the form shall show an error and save nothing.
- **E02-REQ-28 — Order observations:** The observations tab shall list observations by date, newest first.
- **E02-REQ-29 — Protect unsaved input:** The crop, treatment, observation and policy forms shall each report unsaved input to the question of E01-REQ-37.
- **E02-REQ-30 — Start at the general tab:** WHEN the user selects another parcel, the parcel panel shall open the general tab.
- **E02-REQ-31 — Refuse policy changes:** IF the user lacks the `insurance.edit` permission or cannot access the parcel, THEN the store shall refuse the policy change.
- **E02-REQ-32 — Allow two crops:** Each crop record shall be either the main crop or the second crop of its season.
- **E02-REQ-33 — Choose the current crop:** The current crop shall be the second crop of the latest recorded season, or its main crop if there is no second.
- **E02-REQ-34 — Mark the demo crops:** The demo data shall mark each of its crops as a main crop.
- **E02-REQ-35 — Limit the treatment date:** IF the treatment date is before 1 January 2000, THEN the form shall show an error and save nothing.

## Story Coverage Matrix

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **2.1** | Users read all details of a parcel in tabs | E02-REQ-01 to 03, 30 | INV-1 | C1 |
| **2.7** | A parcel can have a main and a second crop in one year | E02-REQ-32 to 34 | INV-1 | None |
| **2.2** | Users assign the current crop | E02-REQ-04 to 07, 25 to 27, 29 | INV-1 | C2, C5, C6 |
| **2.3** | Users keep a list of treatments | E02-REQ-08 to 11, 23, 25, 26, 29, 35 | INV-1 | C3, C5, C6 |
| **2.4** | Users record observations | E02-REQ-12 to 14, 25, 28, 29 | INV-1 | C4, C5, C6 |
| **2.5** | Users see insurance coverage on the map | E02-REQ-15 to 17 | INV-1, INV-3 | E1, E2, E3 |
| **2.6** | Administrators add and edit a policy | E02-REQ-18 to 22, 24, 26, 29, 31 | INV-1 | E3, E4, E5, E6 |

## Done when

- Scenarios C and E run without `@pending` and pass.
- Every record action refuses a user without the permission or the ownership.

## Boundaries

- Non-goal: the "Modificări contur" tab; owner: epic-boundary-editing.
- Non-goal: insurance analytics and filters; owner: epic-analytics-and-polish.
- Non-goal: deleting a crop, and editing or deleting an observation (Decision in Notes).
- Non-goal: a warning when the insured crop differs from the current crop (Decision in Notes).
- Touch point: the question about unsaved input; owner: epic-map-explorer, story 1.9.
- Touch point: the parcel table shows crop and status through existing columns; owner: epic-map-explorer.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, File ownership

## Notes

- Decision: 2026-12-13, owner — areas are compared at two decimals (AD-8). Declared areas are rounded, so an exact comparison rejects about half of the correct values.
- Decision: 2026-12-15, owner — observations can only be added, not edited or deleted, and a crop cannot be deleted (stories 2.2 and 2.4). The spec says that users "manage" both; for this demo, the store actions stay as they are.
- Decision: 2026-12-15, owner — no epic PRD or UX design: the spec, the architecture and these Notes settle the epic (see also the initiative decision of 2026-12-13).
- Decision: 2026-12-15, owner — the split keeps its six stories (seven with story 2.7). One agent builds them in table order, because they share the record store, the parcel texts and the map tests.
- Decision: 2026-12-15, owner — each tab has its own save button. Step C5 of scenario C presses save in each of the three tabs.
- Decision: 2026-12-15, owner — the application asks before unsaved input is lost. Story 1.9 builds the question.
- Decision: 2026-12-15, owner — selecting another parcel opens the general tab again.
- Decision: 2026-12-15, owner — the latest crop season is next year, so that a crop sown in autumn can be recorded under its harvest year. This replaces the limit of the current year. Accepted: a crop recorded for next year is the current crop at once, also when the year is a mistake.
- Decision: 2026-12-15, owner — a parcel can have two crops in one season: a main crop ("Cultură principală") and a second crop ("Cultură secundară"). A season is a harvest year. Periods such as autumn-winter are not used: the import file has only a year, and a perennial crop fits no period.
- Decision: 2026-12-15, owner — existing and imported crops are main crops. The area of each crop is compared with the parcel separately. A second crop needs no main crop. The stored data in each browser is replaced once.
- Decision: 2026-12-15, owner — story 2.7 is new and comes before story 2.2, because the crop record is a frozen contract. It also comes before epics 3 and 4 start.
- Decision: 2026-12-15, owner — the earliest crop season is 2000.
- Decision: 2026-12-15, owner — an administrator can delete a policy, with a confirmation.
- Decision: 2026-12-15, owner — the crop legend lists only the crops on the map.
- Decision: 2026-12-15, owner — every crop and policy field is required except the crop notes. Areas and amounts are above zero.
- Decision: 2026-12-15, owner — a policy cannot insure uncultivated land. Nothing warns when the insured crop differs from the current crop.
- Decision: 2026-12-15, owner — a treatment date may be in the future. The earliest date is 1 January 2000.
- Decision: 2026-12-15, owner — the dashboard follows the rules of story 1.6: only a policy in force today counts. E02-REQ-19 said that every saved policy adds its area, and is corrected.
