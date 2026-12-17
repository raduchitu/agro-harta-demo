---
id: 2
type: story
title: "Users filter insurance coverage and open a policy"
parent: epic-analytics-and-polish
covers: ["E05-REQ-04", "E05-REQ-05", "E05-REQ-06", "E05-REQ-14", "E05-REQ-16", "E05-REQ-18", "E05-REQ-19", "E05-REQ-20", "E05-REQ-21", "E05-REQ-22", "E05-REQ-23"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/features/insurance/InsurancePage.tsx", "src/features/map-explorer/ParcelFilterBar.tsx", "src/store/types.ts"]
after: [1]
refined: false
hitl: false
risk: medium
---

# Users filter insurance coverage and open a policy

## Description

The insurance screen has seven filters, shared with the dashboard and the parcel table, which the dashboard then follows, six figures and a table with one row per parcel that opens its policy. It replaces the placeholder of the insurance screen.

**Story 5.2.** Scenario steps made possible: none.

## Requirements

- **E05-REQ-04 — Filter everything:** WHEN the user changes a filter, the figures, map, table and charts of the insurance screen shall all use the same parcels.
- **E05-REQ-05 — Show six figures:** The insurance screen shall show the six figures listed in spec section 5.3.
- **E05-REQ-06 — Handle no match:** IF no parcel matches the filters, THEN the insurance screen shall show an empty state with a "clear filters" action.
- **E05-REQ-14 — Leave no dead ends:** Every visible button and link shall lead to a working result in each role.
- **E05-REQ-16 — Follow the filters:** The dashboard shall calculate its totals, figures and charts from the parcels that match the filters.
- **E05-REQ-18 — Share the filters:** The dashboard, the map screen and the insurance screen shall use one set of filters.
- **E05-REQ-19 — Offer seven filters:** The insurance screen shall filter by holding, company, farmer, county, crop, insured or uninsured, and insurance provider.
- **E05-REQ-20 — Choose one client:** WHEN the user chooses a holding, company or farmer in a list, the application shall select that client as the client tree does.
- **E05-REQ-21 — Count insured parcels:** The insurance screen shall count a parcel as insured when a policy insures part of its area today, otherwise as uninsured.
- **E05-REQ-22 — List every parcel:** The insurance table shall show one row per filtered parcel, with its status and its policy fields, empty without a policy.
- **E05-REQ-23 — Open the policy:** WHEN the user clicks a row of the insurance table, the application shall open the "Asigurare" tab of that parcel on the details screen.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the frozen files that this ticket names.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-18 | Choose a provider on the insurance screen, open the map | The parcel table has the same filter and rows | E2E |
| E05-REQ-16 | Choose a county on the insurance screen, open the dashboard | Totals, figures and charts count only its parcels | Unit, E2E |
| E05-REQ-20 | Choose a company in the list | The client tree selects the same company | E2E |
| E05-REQ-21 | A partly insured parcel; a policy that has not started | Insured; uninsured | Unit |
| E05-REQ-05 | No filter | Insured plus uninsured area equals the total; the counts add up to the parcels | Unit |
| E05-REQ-06 | Contradictory filters | Empty state with "clear filters"; no "NaN" | E2E |
| E05-REQ-23 | Click a row | The details screen opens on "Asigurare" for that parcel | E2E |

Verify: Combine three filters on the insurance screen and check the figures against its table, the dashboard and the parcel table.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, sections 5.3 and 7, screen 6
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7, AD-8, File ownership

## Notes

- Open question: the filters are shared, but the insurance screen filters by insured or uninsured (two values, E05-REQ-21) and the parcel table by three statuses. What does each screen show when the other set the status?
- Open question: does the search text of the parcel table also narrow the insurance screen and the dashboard?
- Open question: with a county, crop, status or provider filter, which holdings, companies and farmers does the dashboard count: all under the client choice, or only those with a matching parcel? Story 5.1 counts the chosen client and those under it, also without parcels (decision of 2026-12-17).
- The shared filters live in the store. Frozen files that change, as coordinated work: `ParcelFilters` in `store/types.ts`, whose comment says they never narrow the map; `store/slices/ui.ts`; `store/parcelSummary.ts`, which has no provider; `ParcelFilterBar.tsx` and `parcelRows.ts` of the map explorer; and `app/screens/MapExplorerScreen.tsx`, which clears the filters when the map screen closes (decision of 2026-12-13, replaced on 2026-12-17).
- Opening the "Asigurare" tab from another screen changes `ParcelPanel.tsx` of epic 2, whose tabs always start on "General", and probably the frozen `app/screens/ParcelScreen.tsx`.
- Story 5.3 relies on this change: its export follows the shared filters of the parcel table.
- The client choice is the existing `clientFilter` of the client tree. The lists set it; a holding narrows the list of companies.
- Uses the figures of story 5.1 and `insuredAreaHa` of `ParcelSummary` (story 1.6). The "Asigurare" tab is story 2.6.
