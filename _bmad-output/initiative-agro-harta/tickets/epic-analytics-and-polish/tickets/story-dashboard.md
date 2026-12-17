---
id: 1
type: story
title: "Users see totals, charts and recent imports"
parent: epic-analytics-and-polish
covers: ["E05-REQ-01", "E05-REQ-02", "E05-REQ-03", "E05-REQ-14", "E05-REQ-17"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/features/dashboard/DashboardPage.tsx", "src/features/shp-import/ImportHistory.tsx"]
after: ["epic-parcel-records", "epic-boundary-editing", "epic-clients-and-import"]
refined: false
hitl: false
risk: low
---

# Users see totals, charts and recent imports

## Description

The dashboard adds client and parcel totals, a chart of area by crop and by coverage status, the recent imports and links to the map and clients, following the client choice. It replaces the placeholder of the dashboard.

**Story 5.1.** Scenario steps made possible: none; E6 passes already.

## Requirements

- **E05-REQ-01 — Show totals:** The dashboard shall show the holdings, companies, farmers, parcels and hectares in the user's scope.
- **E05-REQ-02 — Show charts:** The dashboard shall chart the parcel area by current crop and by coverage status.
- **E05-REQ-03 — Link onwards:** The dashboard shall link to the map and the clients screen.
- **E05-REQ-14 — Leave no dead ends:** Every visible button and link shall lead to a working result in each role.
- **E05-REQ-17 — List recent imports:** WHERE the user has `shp.import`, the dashboard shall list the recent imports in the user's scope, each linking to the import history.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the frozen files that this ticket names.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-01 | Administrator, no filter | 2 holdings, 4 companies, 3 farmers, 40 parcels and the total area | E2E |
| E05-REQ-02 | Change the crop of a parcel | The chart by crop moves its area | E2E, by eye |
| E05-REQ-01 | Choose a company in the client tree | Totals and charts count only its parcels | Unit, E2E |
| E05-REQ-17 | Farmer; administrator | No recent imports; a list whose links open the import history | E2E |
| E05-REQ-14 | Each role | No placeholder on the dashboard | E2E |

Verify: Compare the totals and charts of each demo account with its visible parcels, with and without a client chosen in the tree.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, section 7, screen 1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7, AD-8, AD-11
- code — src/features/shp-import/ImportHistory.tsx, the lookup of client, user and parcel count that the recent imports need again

## Notes

- Open question: how many recent imports does the dashboard list, and do they follow the filters?
- Story 5.2 makes the dashboard follow the other filters too (E05-REQ-16); this story follows the client choice only.
- Open question, for story 5.2: with a county, crop, status or provider filter, which holdings, companies and farmers does the dashboard count: all under the client choice, or only those with a matching parcel?
- Features cannot import each other (AD-11), and stories 5.2 and 5.6 need the same figures and charts. The refinement of this story says where the shared code lives; the store and `lib/` are frozen, so that is coordinated work with a note in the architecture document.
- `useScopedData().imports` is stored oldest first. The import history has no link or page per import (story 4.5).
- The placeholder below the two area figures goes away (decision of 2026-12-14, story 1.6).
