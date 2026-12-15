---
type: epic
title: "Users record crops, treatments, observations and insurance"
parent: initiative-agro-harta
covers: [CAP-2]
invariants: ["INV-1", "INV-3"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-map-explorer"]
refined: false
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
- **E02-REQ-04 — Save crop:** WHEN the user saves a crop, the store shall keep one crop for that parcel and season.
- **E02-REQ-05 — Colour by crop:** The parcel layer shall give each crop type its own colour with a legend entry.
- **E02-REQ-06 — Reject excess area:** IF the cultivated area exceeds the parcel area, both rounded to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-07 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-08 — Add treatment:** WHEN the user saves a valid treatment, the treatments tab shall list it by date, newest first.
- **E02-REQ-09 — Edit and delete:** WHEN the user confirms a deletion, the store shall remove only that treatment.
- **E02-REQ-10 — Require fields:** IF the name, category, date or dosage is missing, THEN the form shall name the missing field.
- **E02-REQ-11 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-12 — Add observation:** WHEN the user saves an observation, the store shall add the current user as author and today as date.
- **E02-REQ-13 — Require text:** IF the text is empty, THEN the form shall show an error and save nothing.
- **E02-REQ-14 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-15 — Colour by status:** WHILE the coverage layer is on, the map shall colour parcels green, red or orange by coverage status.
- **E02-REQ-16 — Explain colours:** WHILE the coverage layer is on, the map shall show a legend for the three statuses.
- **E02-REQ-17 — Select through the layer:** WHEN the user clicks a parcel in the coverage layer, the application shall select that parcel.
- **E02-REQ-18 — Save policy:** WHEN an administrator saves a valid policy, the store shall keep one policy for that parcel.
- **E02-REQ-19 — Update the dashboard:** WHEN a policy is saved, the dashboard shall add its insured area to the insured figure.
- **E02-REQ-20 — Show expiry:** The insurance tab shall show whether the policy is active, ends within 30 days, has expired or has not started.
- **E02-REQ-21 — Reject invalid data:** IF the end date is before the start date or the insured area exceeds the parcel area, both rounded to two decimals, THEN the form shall save nothing.
- **E02-REQ-22 — Keep others read-only:** IF the user lacks the `insurance.edit` permission, THEN the insurance tab shall show the policy without edit controls.

## Story Coverage Matrix

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **2.1** | Users read all details of a parcel in tabs | E02-REQ-01 to 03 | INV-1 | C1 |
| **2.2** | Users assign the current crop | E02-REQ-04 to 07 | INV-1 | C2, C5, C6 |
| **2.3** | Users keep a list of treatments | E02-REQ-08 to 11 | INV-1 | C3, C5, C6 |
| **2.4** | Users record observations | E02-REQ-12 to 14 | INV-1 | C4, C5, C6 |
| **2.5** | Users see insurance coverage on the map | E02-REQ-15 to 17 | INV-1, INV-3 | E1, E2, E3 |
| **2.6** | Administrators add and edit a policy | E02-REQ-18 to 22 | INV-1 | E3, E4, E5, E6 |

## Done when

- Scenarios C and E run without `@pending` and pass.
- Every record action refuses a user without the permission or the ownership.

## Boundaries

- Non-goal: the "Modificări contur" tab; owner: epic-boundary-editing.
- Non-goal: insurance analytics and filters; owner: epic-analytics-and-polish.
- Touch point: the parcel table shows crop and status through existing columns; owner: epic-map-explorer.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, File ownership

## Notes

- Decision: 2026-12-13, owner — areas are compared at two decimals (AD-8). Declared areas are rounded, so an exact comparison rejects about half of the correct values.
- Decision: 2026-12-15, owner — observations can only be added, not edited or deleted, and a crop cannot be deleted (stories 2.2 and 2.4). The spec says that users "manage" both; for this demo, the store actions stay as they are.
