---
id: 6
type: story
title: "Administrators add and edit a policy"
parent: epic-parcel-records
covers: ["E02-REQ-18", "E02-REQ-19", "E02-REQ-20", "E02-REQ-21", "E02-REQ-22", "E02-REQ-24", "E02-REQ-26", "E02-REQ-29", "E02-REQ-31"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: [1, 5, "1.6", "1.9"]
refined: true
hitl: false
risk: medium
---

# Administrators add and edit a policy

## Description

The insurance tab adds, edits and deletes the policy, and every view follows the new status. This completes scenario E.

**Story 2.6. Scenario steps made possible:** E3, E4, E5, E6. This completes scenario E.

## Requirements

- **E02-REQ-18 — Save policy:** WHEN a user with the `insurance.edit` permission saves a valid policy, the store shall keep one policy for that parcel.
- **E02-REQ-18 — Show the new status:** WHEN a policy is saved or deleted, the insurance tab, the general tab, the table and the map shall show the new status.
- **E02-REQ-19 — Update the dashboard:** WHEN a policy is saved or deleted, the dashboard shall show the figures that follow from E01-REQ-22 and 23.
- **E02-REQ-20 — Show the policy:** The insurance tab shall show the coverage status and every field of the policy.
- **E02-REQ-20 — Show expiry:** The insurance tab shall show whether the policy is active, ends within 30 days, has expired or has not started.
- **E02-REQ-20 — Say there is none:** IF a parcel has no policy, THEN the insurance tab shall say so.
- **E02-REQ-21 — Require values:** IF a policy field is empty, THEN the form shall name the field and save nothing.
- **E02-REQ-21 — Reject reversed dates:** IF the end date is before the start date, THEN the form shall show an error and save nothing.
- **E02-REQ-21 — Limit the start date:** IF the start date is before 1 January 2000, THEN the form shall show an error and save nothing.
- **E02-REQ-21 — Reject excess area:** IF the insured area exceeds the parcel area, both rounded to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-21 — Reject a zero area:** IF the insured area is not a number above zero after rounding to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-21 — Reject a zero amount:** IF the insured amount is not a number above zero after rounding to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-21 — Exclude uncultivated land:** The form shall offer every crop type except uncultivated land as the insured crop.
- **E02-REQ-22 — Keep others read-only:** IF the user lacks the `insurance.edit` permission, THEN the insurance tab shall show the policy without edit controls.
- **E02-REQ-24 — Delete policy:** WHEN the user confirms the deletion of a policy, the store shall remove only that policy.
- **E02-REQ-24 — Cancel a deletion:** IF the user cancels the deletion, THEN the store shall keep the policy.
- **E02-REQ-26 — Refuse foreign records:** IF a change names a policy that belongs to another parcel, THEN the store shall refuse the change.
- **E02-REQ-29 — Protect unsaved input:** WHILE the policy form has unsaved input, the form shall report it to the question of E01-REQ-37.
- **E02-REQ-29 — Edit one at a time:** WHILE the policy form is open, the insurance tab shall disable its add, edit and delete controls outside the form.
- **E02-REQ-31 — Refuse policy changes:** IF the user lacks the `insurance.edit` permission or cannot access the parcel, THEN the store shall refuse the policy change.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: the status rules (AD-7) and the dashboard rules of story 1.6. This story adds no calculation of its own.
- Must not change: the placeholder on the "Asigurări" page. Story 5.2 replaces it.
- Not in this story: a history of earlier policies. A renewal replaces the old dates.
- Not in this story: a warning when the insured crop differs from the current crop (Decision in the epic Notes).

## Verification

Every case starts as administrator, unless it says otherwise. Parcel 002 has no policy and an area of 32,71 ha.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-18 | Parcel 002: save a policy for 32,71 ha, from today for one year | "Asigurată" in the insurance tab, the general tab and the table; the parcel turns green in the coverage layer; the same after a reload | Unit, E2E |
| E02-REQ-18, one policy | Change the provider of parcel 001 and save | One policy with the new provider | Unit, E2E |
| E02-REQ-18, second policy | Parcel 001, which has a policy: save a policy without an id | One policy for parcel 001, with the new values; other policies are unchanged | Unit |
| E02-REQ-19 | Read the dashboard; save the policy for parcel 002; open the dashboard | The insured area grows and the uninsured area falls by 32,71 ha, within 0,01 ha | E2E |
| E02-REQ-19, not started | Save the policy for parcel 002 from tomorrow | The figures do not change; the status is "Necesită atenție" | E2E |
| E02-REQ-20 | Parcels 001, 016 and 009; then parcel 002 with a policy from tomorrow | Active; ends within 30 days; expired; not started | E2E |
| E02-REQ-20, partly insured | Parcel 004, with 29,31 of 48,85 ha insured | Status "Necesită atenție"; the policy is active | E2E |
| E02-REQ-20, every field | Save a policy for parcel 002 with known values | The tab shows the status, number, provider, product, area, crop, amount and both dates | E2E |
| E02-REQ-20, none | Parcel 002 | A text that says there is no policy | E2E |
| E02-REQ-21, empty | Save an empty form | Eight messages, one for each field; nothing saved | E2E |
| E02-REQ-21, only spaces | Spaces as number, provider and product; the other fields valid | Three messages; nothing saved | E2E |
| E02-REQ-21, dates | End date one day before the start date; then both on one day | Error message; saved | E2E |
| E02-REQ-21, start date | 31 December 1999; 1 January 2000 | Error message and nothing saved; saved | Unit |
| E02-REQ-21, two-digit year | Parcel 002: the start date `0026-12-15`, which the browser gives for a typed year "26", and an end date next year | Error message at the start date; nothing saved; the status stays "Neasigurată" | E2E |
| E02-REQ-21, area | 100 ha on parcel 002 | Error message; data unchanged | E2E |
| E02-REQ-21, rounding | 20.00 ha and 20.01 ha on a parcel of 19.996 ha | Saved; error message | Unit |
| E02-REQ-21, not above zero | Area `0`, `0,001` and `abc`; amount `0`, `0,001` and `abc` | Error message each time; data unchanged | E2E |
| E02-REQ-21, insured crop | Open the list of insured crops | 9 crops, without "Teren necultivat" | E2E |
| E02-REQ-22 | Farmer, own parcel 019; then own parcel 020 | The policy, then "no policy"; no add, edit, save or delete control | E2E |
| E02-REQ-24 | Delete the policy of parcel 001 and confirm | "Neasigurată" in all four places; the insured area on the dashboard falls by 30,90 ha, within 0,01 ha; other policies are unchanged | Unit, E2E |
| E02-REQ-24, cancel | Delete and cancel | The policy stays | E2E |
| E02-REQ-26 | Parcel 002 with the policy id of parcel 001 | `AccessDeniedError`; data unchanged | Unit |
| E02-REQ-26, unknown id | Administrator: save for parcel 002 with an unknown policy id; delete an unknown policy id | `AccessDeniedError` each time; data unchanged | Unit |
| E02-REQ-29 | Change the provider without saving; select another parcel; cancel | The question; the input stays | E2E |
| E02-REQ-29, one at a time | Open the form of parcel 001 | No working edit or delete control outside the form; they work again after save or cancel | E2E |
| E02-REQ-29, one at a time, new policy | Open the form of parcel 002, which has no policy | "Adaugă" is disabled; it works again after cancel | E2E |
| E02-REQ-29, saved | Save a policy; select another parcel | No question | E2E |
| E02-REQ-31 | Farmer: save for an own parcel; delete its policy. A company user with `insurance.edit`: both for a foreign parcel | `AccessDeniedError` each time; data unchanged | Unit |
| Scenario E | Run it without `@pending` | It passes | E2E |

Verify: Run scenario E by hand.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 5.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7, AD-8
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E3, E4, E5, E6
- related — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-coverage-figures.md, E01-REQ-22 to 24

## Notes

- Decision: the status is calculated, not typed by the user (AD-7). This differs from spec section 5.2, which lists the status among the editable fields.
- Decision: 2026-12-13, owner — areas are compared at two decimals (AD-8). Declared areas are rounded, so an exact comparison rejects about half of the correct values.
- The owner decisions on deletion, required fields and the insured crop are in the epic Notes.
- Decision: 2026-12-15, owner — an insured area that rounds to 0,00 ha counts as zero, as in story 2.2.
- Decision: 2026-12-15, owner — the earliest start date is 1 January 2000, as for treatments. In Chromium, a typed year "26" is stored as year 0026. With a valid end date, such a policy would make the parcel "Asigurată" and count on the dashboard. The end date needs no limit of its own, because it cannot be before the start date.
- Decision: 2026-12-15, owner — an insured amount that rounds to 0,00 RON counts as zero, like the area.
- The rule for an open form is the same as in story 2.2 (Decision in its Notes).
- The tab needs the tabs of story 2.1, so this story waits for it.
- The demo data has no policy that starts in the future, so the test creates one.
- `deletePolicy` receives a policy id. Check the access to the parcel behind that record.
- An administrator can give `insurance.edit` to another user (story 4.2), so the rules name the permission and not the role.
- This story removes `@pending` from scenario E and is the first browser check of E01-REQ-24.
