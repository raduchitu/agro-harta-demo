---
id: 6
type: story
title: "The dashboard shows insured and uninsured area"
parent: epic-map-explorer
covers: ["E01-REQ-22", "E01-REQ-23", "E01-REQ-24"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: [2]
refined: true
hitl: false
risk: low
---

# The dashboard shows insured and uninsured area

## Description

The dashboard shows two figures calculated from the store, so that scenario E can finish in Phase 2 before the full dashboard exists. They follow the client selected in the tree of story 1.2.

**Story 1.6. Scenario steps made possible:** E6 (the figures; story 2.6 adds the policy form and completes the step).

## Requirements

- **E01-REQ-22 — Show area figures:** The dashboard shall show the insured and uninsured hectares of the parcels in the user's scope, narrowed by the client filter.
- **E01-REQ-22 — Name the client:** WHILE a client filter is active, the dashboard shall show the name of the selected client or the code of the selected RO identifier.
- **E01-REQ-22 — Clear the filter:** WHEN the user presses the "clear filter" button on the dashboard, the application shall clear the client filter.
- **E01-REQ-22 — Hide the filter line:** WHILE no client filter is active, the dashboard shall show neither a client name nor a "clear filter" button.
- **E01-REQ-22 — Have no parcels:** IF no parcel matches, THEN the dashboard shall show 0,00 ha for both figures.
- **E01-REQ-23 — Count partial cover:** The dashboard shall count only the insured area of a parcel with partial cover as insured.
- **E01-REQ-23 — Count policies in force:** The dashboard shall count a policy only from its start date to its end date, both included.
- **E01-REQ-23 — Cap at the parcel:** IF a policy insures more than the area of its parcel, THEN the dashboard shall count the parcel area as insured.
- **E01-REQ-24 — Follow changes:** WHEN a policy changes, the dashboard shall show the new figures without a page reload.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: an account switch, a demo reset and a page reload clear the client filter (stories 1.1 and 1.2).
- Must not change: the coverage status rules (AD-7) and the status names in the parcel table.
- Must not change: the `@pending` tag of scenario E. Story 2.6 completes it.
- Not in this story: totals, charts, recent imports and links (story 5.1); the percentage insured and the insurance filters (story 5.2).

## Verification

Figures come from the demo data of 40 parcels and do not depend on the date. Every browser case starts as administrator without a client filter, unless it says otherwise. Move between screens with the navigation, because a page reload clears the filter.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-22, administrator | Open the dashboard | 809,34 ha insured, 485,37 ha uninsured; no client name, no "clear filter" button | E2E |
| E01-REQ-22, scope | Stay on the dashboard; switch to the company user, then to the farmer | 185,10 and 93,01 ha; then 95,12 and 90,65 ha, without a reload | E2E |
| E01-REQ-22, sum | All 40 parcels | Before rounding, both figures add up to the total parcel area, 1294,71 ha | Unit |
| E01-REQ-22, client filter | On the map, select "Agro Group Câmpia (demo)"; open the dashboard. Repeat with "Agro Farm SRL (demo)", "Maria Ionescu (demo)" and "RO900000002" | 322,40 and 179,50 ha; 185,10 and 93,01 ha; 145,73 and 52,25 ha; 64,67 and 64,68 ha. Each time the dashboard shows the selected name or code | E2E |
| E01-REQ-22, clear the filter | With "Agro Farm SRL (demo)" selected, press "clear filter" on the dashboard; open the map | 809,34 and 485,37 ha, no client name; the map shows 40 parcels | E2E |
| E01-REQ-22, no parcels | An empty list of parcels | 0 ha and 0 ha | Unit |
| E01-REQ-22, edited boundary | A parcel with an edited boundary | Both figures use the area of the edited boundary (AD-8) | Unit |
| E01-REQ-23 | A 10 ha parcel with 6 ha insured | 6 ha insured, 4 ha uninsured | Unit |
| E01-REQ-23, dates | A 10 ha parcel, fully insured; the policy starts today, starts tomorrow, ends today, ended yesterday, ends in 14 days | 10, 0, 10, 0 and 10 ha insured | Unit |
| E01-REQ-23, no policy | A 10 ha parcel without a policy | 0 ha insured, 10 ha uninsured | Unit |
| E01-REQ-23, cap | A 10 ha parcel with 12 ha insured | 10 ha insured, 0 ha uninsured | Unit |
| E01-REQ-24 | Replace, add and remove a policy in the store data | The figures calculated from the new data change each time | Unit |
| Boundary, demo reset | With "Agro Farm SRL (demo)" selected, reset the demo data on the dashboard | 809,34 and 485,37 ha, no client name | E2E |

Verify: As administrator, select "Green Fields SRL (demo)" in the tree and open the dashboard. It shows 137,30 ha insured and 86,49 ha uninsured. A manual sum of the 6 parcels from `npm run data:dump` gives 137,30 and 86,47 ha, because the exported areas are rounded to two decimals.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 7, screen 1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7, AD-8, AD-11
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E6

## Notes

- Decision: 2026-12-14, owner — the client filter narrows both figures. The dashboard names the active client and has a button that clears the filter.
- Decision: 2026-12-14, owner — only a policy in force today counts. One that ends within 30 days counts in full; one that has not started counts as zero, although the parcel table shows "Necesită atenție" for both.
- Decision: 2026-12-14, owner — the placeholder for the figures of story 5.1 stays below the two figures. Its title, "Indicatorii nu sunt încă disponibili", must change, because two figures are now available.
- The cap keeps the sum of both figures equal to the parcel area. It matters after a boundary edit makes a parcel smaller (epic 3), and for insured areas rounded up to two decimals.
- A manual sum of the policies in force for all 40 parcels gives 809,37 ha, not 809,34: the demo policies store areas rounded to two decimals, and the cap removes the excess.
- No screen can change a policy before story 2.6, so the browser check of E01-REQ-24 is step E6 in that story. Here the account switch shows that the figures update without a reload.
- Stories 5.1 and 5.2 need the same insured area per parcel, features cannot import each other, and story 1.7 freezes the store hooks. Calculate it in the store, beside the area and status of a parcel.
- No UX design exists (Decision of 2026-12-13 in the initiative Notes). The builder chooses the layout and the Romanian texts.
