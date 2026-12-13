---
id: 6
type: story
title: "Administrators add and edit a policy"
parent: epic-parcel-records
covers: ["E02-REQ-18", "E02-REQ-19", "E02-REQ-20", "E02-REQ-21", "E02-REQ-22"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: [5, "1.6"]
refined: false
hitl: false
risk: medium
---

# Administrators add and edit a policy

## Description

The insurance tab edits the policy, and every view follows the new status.

**Story 2.6. Scenario steps made possible:** E3, E4, E5, E6.

## Requirements

- **E02-REQ-18 — Save policy:** WHEN an administrator saves a valid policy, the store shall keep one policy for that parcel.
- **E02-REQ-19 — Update the dashboard:** WHEN a policy is saved, the dashboard shall add its insured area to the insured figure.
- **E02-REQ-20 — Show expiry:** The insurance tab shall show whether the policy is active, ends within 30 days, has expired or has not started.
- **E02-REQ-21 — Reject invalid data:** IF the end date is before the start date or the insured area exceeds the parcel area, both rounded to two decimals, THEN the form shall save nothing.
- **E02-REQ-22 — Keep others read-only:** IF the user lacks the `insurance.edit` permission, THEN the insurance tab shall show the policy without edit controls.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-18 | Uninsured parcel, full cover | Status "Asigurată" in the tab, table and map | Unit, E2E |
| E02-REQ-19 | Insure a 20 ha parcel | The insured area grows by 20 ha | E2E |
| E02-REQ-20 | Seeded parcels of each kind | Four different texts | Unit |
| E02-REQ-21 | End date before start date | Error message; data unchanged | Unit, E2E |
| E02-REQ-21, rounding | 20.00 ha and 20.01 ha on a parcel of 19.996 ha | Saved; error message | Unit |
| E02-REQ-22 | Farmer, own parcel | Policy is visible, no save button | E2E |

Verify: Run scenario E by hand.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 5.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E3, E4, E5, E6

## Notes

- Decision: the status is calculated, not typed by the user (AD-7). This differs from spec section 5.2, which lists the status among the editable fields.
- Decision: 2026-12-13, owner — areas are compared at two decimals (AD-8). Declared areas are rounded, so an exact comparison rejects about half of the correct values.
