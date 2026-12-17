---
id: 2
type: story
title: "Users filter insurance coverage and open a policy"
parent: epic-analytics-and-polish
covers: ["E05-REQ-04", "E05-REQ-05", "E05-REQ-06", "E05-REQ-14", "E05-REQ-16", "E05-REQ-18", "E05-REQ-19", "E05-REQ-20", "E05-REQ-21", "E05-REQ-22", "E05-REQ-23"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/features/insurance/InsurancePage.tsx", "src/features/map-explorer/ParcelFilterBar.tsx", "src/store/types.ts"]
after: [1]
refined: true
hitl: false
risk: medium
---

# Users filter insurance coverage and open a policy

## Description

The insurance screen has seven filters, six figures and a table with one row per parcel that opens its policy. The client choice, county, crop and provider are shared with the dashboard and the parcel table, and the dashboard follows the filters of the insurance screen. It replaces the placeholder of the insurance screen.

**Story 5.2.** Scenario steps made possible: none.

## Requirements

Shared filters:

- **E05-REQ-18 — Share four filters:** The application shall keep one client choice and one county, crop and provider filter for the dashboard, the parcel table and the insurance screen.
- **E05-REQ-18 — Keep the status apart:** The application shall keep the insured-or-uninsured filter of the insurance screen apart from the status filter of the parcel table.
- **E05-REQ-18 — Search the table only:** The search text of the parcel table shall narrow the parcel table only.
- **E05-REQ-18 — Filter by provider:** The parcel table shall filter by insurance provider.
- **E05-REQ-18 — Keep on leaving:** WHEN the user leaves the map screen, the application shall keep every filter.
- **E05-REQ-18 — Clear on switch:** WHEN the user switches account or resets the demo data, the application shall clear every filter.

The insurance screen:

- **E05-REQ-19 — Offer seven filters:** The insurance screen shall filter by holding, company, farmer, county, crop, insured or uninsured, and insurance provider.
- **E05-REQ-19 — Match the provider:** WHILE a provider is chosen, the application shall keep only the parcels whose policy, in force or expired, comes from that provider.
- **E05-REQ-19 — Hide empty lists:** IF the user's scope holds no client of a kind, THEN the insurance screen shall hide the list of that kind.
- **E05-REQ-20 — Choose one client:** WHEN the user chooses a holding, company or farmer in a list, the application shall select that client as the client tree does.
- **E05-REQ-20 — Narrow the companies:** WHILE a holding is chosen, the company list shall hold only the companies of that holding.
- **E05-REQ-20 — Show the choice:** The client lists shall show the client chosen in the client tree.
- **E05-REQ-20 — Show an APIA owner:** WHILE an APIA code is chosen in the client tree, the company or farmer list shall show the owner of that code.
- **E05-REQ-21 — Count insured parcels:** The insurance screen shall count a parcel as insured when a policy insures part of its area today, otherwise as uninsured.
- **E05-REQ-21 — Not started:** IF the policy of a parcel has not started, THEN the insurance screen shall count the parcel as uninsured.
- **E05-REQ-05 — Show six figures:** The insurance screen shall show the six figures listed in spec section 5.3.
- **E05-REQ-05 — Insured area:** The insurance screen shall take the insured area of a parcel from the part that a policy insures today.
- **E05-REQ-05 — Insured share:** The insurance screen shall show the insured share as insured hectares divided by total hectares, in percent with one decimal.
- **E05-REQ-04 — Filter everything:** WHEN the user changes a filter, the insurance screen shall calculate its figures and its table from the same parcels.
- **E05-REQ-06 — Handle no match:** IF no parcel matches the filters, THEN the insurance screen shall show an empty state in place of the figures and the table.
- **E05-REQ-06 — Clear filters:** WHEN the user clicks "clear filters", the application shall clear the client choice and the county, crop, insured-or-uninsured and provider filters.
- **E05-REQ-22 — List every parcel:** The insurance table shall show one row per filtered parcel.
- **E05-REQ-22 — Parcel columns:** The insurance table shall show the parcel number, owner, county, current crop, hectares and coverage status of each parcel.
- **E05-REQ-22 — Policy columns:** The insurance table shall show the policy number, provider, product, insured hectares, insured crop, amount in RON, start date and end date.
- **E05-REQ-22 — Three statuses:** The insurance table shall show the coverage status as the map does: insured, attention or uninsured.
- **E05-REQ-22 — No policy:** IF a parcel has no policy, THEN the insurance table shall leave its policy cells empty.
- **E05-REQ-23 — Open the policy:** WHEN the user clicks a row of the insurance table, the application shall open the "Asigurare" tab of that parcel on the details screen.
- **E05-REQ-14 — Remove the placeholder:** The insurance screen shall show no "planned for phase 5" placeholder in any role.

The dashboard:

- **E05-REQ-16 — Follow the filters:** The dashboard shall calculate its parcels, hectares, area figures and charts from the parcels that match the filters.
- **E05-REQ-16 — Follow the insurance status:** The dashboard shall follow the insured-or-uninsured filter of the insurance screen.
- **E05-REQ-16 — Count clients by choice:** The dashboard shall count holdings, companies and farmers from the client choice alone.
- **E05-REQ-16 — Show the filters:** WHILE a county, crop, insured-or-uninsured or provider filter is set, the dashboard shall list each of them.
- **E05-REQ-16 — Clear filters:** WHEN the user clicks "clear filters" on the dashboard, the application shall clear the client choice and the county, crop, insured-or-uninsured and provider filters.
- **E05-REQ-16 — No match:** IF no parcel matches the filters, THEN the dashboard shall show its "no parcels" message in place of the charts.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access): the lists, figures and rows hold only clients and parcels in the user's scope.
- Must not change: the map of the map screen ignores the filters of the table (decision of 2026-12-13); the parcel table keeps its three statuses; the details screen opened another way still starts on "General"; the dashboard's recent imports follow the client choice only; the chosen-client line of the dashboard; scenario E6.
- Coordinated work on frozen files, approved in the epic Notes: `store/types.ts`, `store/slices/ui.ts`, `store/slices/session.ts`, `store/parcelSummary.ts`, `features/map-explorer/ParcelFilterBar.tsx`, `features/map-explorer/parcelRows.ts`, `features/map-explorer/ParcelTable.tsx`, `app/screens/MapExplorerScreen.tsx`, `app/screens/ParcelScreen.tsx`, and `features/parcel-details/ParcelPanel.tsx` of the closed epic 2. The plan lists any other frozen file before the build changes it, and the build stops and asks Radu.
- What the insurance screen reuses from `features/dashboard/` moves to one shared place, with a note in the architecture document (epic Notes, AD-11).
- Existing tests: "an account switch, a reset and another screen clear the search and filters" in `tests/e2e/parcel-table.spec.ts` changes, because leaving the map screen now keeps the filters.

## Verification

On fresh demo data, as the administrator unless stated. Hectares in the ro-RO format with two decimals.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-05, 21 | No filter | 1294.71 ha, 809.34 insured, 485.37 uninsured, 62.5 %; 27 insured and 13 uninsured parcels; 40 rows | Unit, E2E |
| E05-REQ-04, 05 | Călărași, Lucernă, AgroProtect (demo) | 2 rows, 013 at "attention"; 75.52 ha, 62.83 insured, 12.69 uninsured, 83.2 %; 2 insured, 0 uninsured | Unit, E2E |
| E05-REQ-19 | Provider Asigurări Câmpia (demo) | 12 rows, 3 of them with an expired policy; 9 insured and 3 uninsured parcels | Unit, E2E |
| E05-REQ-21 | A parcel whose policy starts tomorrow | Uninsured, 0 insured hectares | Unit |
| E05-REQ-21, 22 | Status "uninsured" | 13 rows: 9 with empty policy cells, 4 with an expired policy | E2E |
| E05-REQ-20 | Choose Agro Group Câmpia (demo) in the holding list | The company list holds Agro Farm SRL and Green Fields SRL; the client tree selects the holding; 16 rows | E2E |
| E05-REQ-20 | Choose an APIA code of Agro Farm SRL (demo) in the client tree, open the insurance screen | The company list shows Agro Farm SRL (demo) | E2E |
| E05-REQ-19, INV-1 | Company user | Holding list: Agro Group Câmpia only; company list: Agro Farm SRL only; no farmer list; 10 rows, 278.11 ha, 66.6 % | E2E |
| E05-REQ-19, INV-1 | Farmer Ion Popescu (demo) | No holding or company list; farmer list: Ion Popescu (demo) only; 4 rows, 185.77 ha, 51.2 % | E2E |
| E05-REQ-06 | Company Terra Dobrogea SRL (demo) and county Ilfov | Empty state, no figures, no "NaN"; "clear filters" brings back 40 rows and no client in the tree | E2E |
| E05-REQ-18 | Choose a provider on the insurance screen, open the map | The parcel table shows the same provider and its rows | E2E |
| E05-REQ-18 | Status "uninsured" on the insurance screen, open the map | The parcel table lists 40 rows and its status filter shows "all" | E2E |
| E05-REQ-18 | Search text in the parcel table, open the insurance screen | 40 rows; back on the map, the search text is still there | E2E |
| E05-REQ-18 | Set filters, switch account; set filters, reset the demo data | Every filter is cleared | E2E |
| E05-REQ-16 | County Ilfov, open the dashboard | 5 parcels, 197.98 ha; 2 holdings, 4 companies, 3 farmers; the county is listed | Unit, E2E |
| E05-REQ-16 | Status "insured", open the dashboard | 27 parcels | E2E |
| E05-REQ-16 | "Clear filters" on the dashboard | 40 parcels, 1294.71 ha; no filter listed; no client in the tree | E2E |
| E05-REQ-23 | Click a row | The details screen opens on "Asigurare" for that parcel | E2E |
| E05-REQ-23 | Open the details screen from the navigation after that | It starts on "General" | E2E |
| E05-REQ-14 | Each role | No placeholder on the insurance screen; every button and link works | E2E |

Verify: Combine three filters on the insurance screen and check the figures against its table, the dashboard and the parcel table.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, sections 5.3 and 7, screen 6
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7, AD-8, AD-11, File ownership
- story — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-dashboard.md, the dashboard this story extends

## Notes

- Decision: 2026-12-17, owner — the status filter is not shared. The insurance screen keeps insured or uninsured and the parcel table its three statuses; the dashboard follows the insurance screen (narrows E05-REQ-18).
- Decision: 2026-12-17, owner — the search text narrows the parcel table only, and stays when the user leaves the map screen (narrows E05-REQ-18).
- Decision: 2026-12-17, owner — under the other filters, the dashboard still counts the chosen client and those under it, as story 5.1 does; only parcels, hectares, figures and charts follow them.
- Decision: 2026-12-17, owner — the dashboard lists the active filters and has a "clear filters" button.
- Decision: 2026-12-17, owner — a parcel matches a provider through its policy, in force or expired: the policy that the insurance table shows. In the demo data 4 parcels have an expired policy.
- Decision: 2026-12-17, owner — "clear filters" clears everything that screen follows, the client choice included, on the insurance screen and on the dashboard.
- Decision: 2026-12-17, owner — a farmer sees no holding or company list, as on the dashboard; a list holds only the clients in the user's scope.
- Decision: 2026-12-17, owner — the insurance table has the parcel number, owner, county, current crop, hectares and status, then every policy field.
- Decision: 2026-12-17, owner — a list with no client in the scope is hidden, so the company user also has no farmer list (E05-REQ-19, "Hide empty lists").
- Decision: 2026-12-17, owner — the status column shows the three statuses of the map, as the epic decision on E05-REQ-21 keeps "attention" "on the map and in the table".
- Decision: 2026-12-17, owner — with an APIA code chosen in the client tree, the list of its owner shows the owner (E05-REQ-20, "Show an APIA owner").
- Decision: 2026-12-17, owner — the insured share has one decimal, as "62,5 %".
- Decision: 2026-12-17, owner — Radu approved the story.
- Clicking a parcel on the map that the table hides clears the table filters today; with shared filters, that click also clears them on the dashboard and the insurance screen.
- The filters are not stored in the browser (AD-10), so a page reload clears them too.
- Story 5.3 relies on this change: its export follows the filters and the search of the parcel table.
- The demo data has no policy that has not started, so that case is a unit test only.
- Uses the figures of story 5.1 and `insuredAreaHa` of `ParcelSummary` (story 1.6). The "Asigurare" tab is story 2.6.
