---
type: epic
title: "Users analyse coverage and export their data"
parent: initiative-agro-harta
covers: [CAP-5]
invariants: ["INV-1", "INV-3", "INV-4"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-parcel-records", "epic-boundary-editing", "epic-clients-and-import"]
status: done
refined: true
risk: medium
---

# Users analyse coverage and export their data

## Description

Phase 5 (P2). Completes the dashboard, the insurance analytics, the Excel export and the Google map.

## Outcome

A reviewer completes scenarios A to F in one session and takes the parcel data away in an Excel file.

## Requirements

- **E05-REQ-01 — Show totals:** The dashboard shall show the holdings, companies, farmers, parcels and hectares in the user's scope.
- **E05-REQ-02 — Show charts:** The dashboard shall chart the parcel area by current crop and by coverage status.
- **E05-REQ-03 — Link onwards:** The dashboard shall link to the map and the clients screen.
- **E05-REQ-04 — Filter everything:** WHEN the user changes a filter, the figures, map, table and charts of the insurance screen shall all use the same parcels.
- **E05-REQ-05 — Show six figures:** The insurance screen shall show the six figures listed in spec section 5.3.
- **E05-REQ-06 — Handle no match:** IF no parcel matches the filters, THEN the insurance screen shall show an empty state with a "clear filters" action.
- **E05-REQ-07 — Export rows:** WHEN the user exports, the application shall write the rows that the table shows, in the same order.
- **E05-REQ-08 — Write usable cells:** The export shall write areas and amounts as numbers and dates as dates.
- **E05-REQ-09 — Include attributes:** The export shall include the table columns, the imported attributes and the policy fields of each parcel.
- **E05-REQ-10 — Use Google with a key:** WHERE a Google Maps key is configured, the application shall use Google Maps and hide the demo map label.
- **E05-REQ-11 — Keep the fallback:** IF the key is missing or Google Maps fails to load, THEN the application shall use the labelled demo map.
- **E05-REQ-12 — Match behaviour:** The Google adapter shall support scenarios B, D and E without a change in any feature.
- **E05-REQ-13 — Pass all scenarios:** The scenario suite shall pass without a `@pending` tag.
- **E05-REQ-14 — Leave no dead ends:** Every visible button and link shall lead to a working result in each role.
- **E05-REQ-15 — Work without tiles:** WHILE the tile servers are unreachable, the application shall still draw parcels and blocks.
- **E05-REQ-16 — Follow the filters:** The dashboard shall calculate its totals, figures and charts from the parcels that match the filters.
- **E05-REQ-17 — List recent imports:** WHERE the user has `shp.import`, the dashboard shall list the recent imports in the user's scope, each linking to the import history.
- **E05-REQ-18 — Share the filters:** The dashboard, the map screen and the insurance screen shall use one set of filters.
- **E05-REQ-19 — Offer seven filters:** The insurance screen shall filter by holding, company, farmer, county, crop, insured or uninsured, and insurance provider.
- **E05-REQ-20 — Choose one client:** WHEN the user chooses a holding, company or farmer in a list, the application shall select that client as the client tree does.
- **E05-REQ-21 — Count insured parcels:** The insurance screen shall count a parcel as insured when a policy insures part of its area today, otherwise as uninsured.
- **E05-REQ-22 — List every parcel:** The insurance table shall show one row per filtered parcel, with its status and its policy fields, empty without a policy.
- **E05-REQ-23 — Open the policy:** WHEN the user clicks a row of the insurance table, the application shall open the "Asigurare" tab of that parcel on the details screen.
- **E05-REQ-24 — Show the coverage map:** The insurance screen shall show the filtered parcels on a map in their coverage colours.
- **E05-REQ-25 — Chart the distribution:** The insurance screen shall chart the insured and uninsured hectares per client and per crop.
- **E05-REQ-26 — Drill into a bar:** WHEN the user clicks a bar of the distribution, the application shall set the client or crop filter of that bar.
- **E05-REQ-27 — Label the export:** The first row of the export shall state that the file holds demonstration data.

## Story Coverage Matrix

In build order.

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **5.1** | Users see totals, charts and recent imports | E05-REQ-01 to 03, 14, 17 | INV-1 | None; E6 passes already |
| **5.2** | Users filter insurance coverage and open a policy | E05-REQ-04 to 06, 14, 16, 18 to 23 | INV-1 | None |
| **5.6** | Users see coverage on a map and drill into its distribution | E05-REQ-04, 24 to 26 | INV-1, INV-3 | None |
| **5.3** | Users export parcels to Excel | E05-REQ-07 to 09, 14, 27 | INV-1, INV-4 | None |
| **5.4** | The map runs on Google Maps when a key exists | E05-REQ-10 to 13, 15 | INV-3 | None; B, D and E checked by hand on Google |
| ~~5.5~~ | Dropped, see Notes | None | None | None |

## Done when

- All six scenario files run without `@pending` and pass, on the demo map.
- For the same filters, the dashboard, the parcel table and the insurance screen show the same parcels and hectares, in each role.
- An export opens in Excel with the rows of the table, the demo label on its first row, and numbers and dates that can be summed and sorted.
- With the key, the map is Google Maps; without it, or when Google fails to load, it is the labelled demo map.
- Radu clicks through every screen as the administrator, the company user and the farmer, and finds no dead end and no placeholder.

## Boundaries

- Non-goal: saved reports and scheduled exports.
- Non-goal: visual polish and a redesign; they come after the demo (Radu, 2026-12-15). Fix only what blocks a scenario or makes text unreadable.
- Non-goal: browser tests on Google Maps. Their helpers read the MapLibre canvas, so the automated suite stays on the demo map.
- Touch point: the parcel table and its filter bar; owner: epic-map-explorer, frozen. Stories 5.2 and 5.3 change them as coordinated work.
- Touch point: the "Asigurare" tab; owner: epic-parcel-records, story 2.6. The tabs always open on "General", so story 5.2 changes `ParcelPanel.tsx` and the frozen `app/screens/ParcelScreen.tsx` to open it from another screen.
- Touch point: the import history; owner: epic-clients-and-import, story 4.5. Story 5.1 links to it unchanged.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md, sections 3.3, 5.3, 6.1 and 7, screens 1 and 6
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-4, AD-5, AD-7, AD-8, AD-11, File ownership

## Notes

- Decision: 2026-12-17, owner — no epic PRD or UX step: the spec is the PRD, and Radu settled the open points in the refinement chat.
- Decision: 2026-12-17, owner — the dashboard follows every filter: the client choice, county, crop, coverage status and provider (E05-REQ-16). This extends the decision of 2026-12-14 for the two area figures.
- Decision: 2026-12-17, owner — "area by crop" is the parcel area grouped by current crop, as the table and the map show it, with a group for parcels without a crop. "Area by coverage status" is the parcel area per status: insured, attention and uninsured, as the map colours (E05-REQ-02).
- Decision: 2026-12-17, owner — only users who can import see the recent imports, and each opens the import history. Farmers never see imports: an administrator imports for them, and they then work on their parcels (E05-REQ-03, 17).
- Decision: 2026-12-17, owner — one set of filters for the dashboard, the map screen and the insurance screen. The provider filter is new, so the parcel table on the map gets it too (E05-REQ-18, 19).
- Decision: 2026-12-17, owner — holding, company and farmer are three lists. A choice in a list is the same as a choice in the client tree: one client at a time, and the holding narrows the list of companies (E05-REQ-20).
- Decision: 2026-12-17, owner — a parcel counts as insured when a policy insures part of its area today. Partly insured parcels and policies that end within 30 days count as insured; a policy that has not started counts as uninsured. The status "attention" stays on the map and in the table (E05-REQ-21). On 2026-12-17 the demo data has 18 insured, 13 uninsured and 9 attention parcels: 5 partly insured, 4 ending soon.
- Decision: 2026-12-17, owner — the insurance table has one row per parcel, and a click opens the "Asigurare" tab of the parcel on the details screen (E05-REQ-22, 23).
- Decision: 2026-12-17, owner — the distribution has three levels: insured and uninsured hectares per client and per crop, then a click on a bar sets that filter so the table lists its parcels, then a row opens the parcel (E05-REQ-25, 26).
- Decision: 2026-12-17, owner — the export has the table columns, the imported attributes and the policy fields, and the demo label on its first row (E05-REQ-09, 27).
- Decision: 2026-12-17, owner — story 5.4 builds the Google adapter. The key in `google_apy_key_demo` loaded Google Maps with satellite tiles on 2026-12-17, from `localhost:5173` and `localhost:4173`, without an error. It also loaded from `example.com`, so it has no referrer restriction. This supersedes the initiative decision of 2026-12-13 that the adapter stays a stub.
- Decision: 2026-12-17, owner — story 5.2 is split: 5.2 has the filters, figures and table, 5.6 the coverage map and the distribution. The map on a second screen is a failure domain of its own.
- Decision: 2026-12-17, owner — the build order is 5.1, 5.2, 5.6, 5.3, 5.4. Stories 5.1, 5.2 and 5.6 share figures and charts. Story 5.3 waits for 5.2, which changes the filters of the parcel table. Story 5.4 comes last, so the Google map also carries the coverage map of 5.6.
- Decision: 2026-12-17, owner — the filters are shared and stay when the user leaves the map screen, until an account switch or a data reset. This replaces two decisions of 2026-12-13 in story 1.5: the filters narrow the table only, and they last until the user leaves the map screen.
- Decision: 2026-12-17 — story 5.2 makes the filters shared and the dashboard follow them (E05-REQ-16), because the shared filters and the provider filter arrive with it. Story 5.1 follows the client choice, which is shared already.
- Decision: 2026-12-17, owner — the map of the map screen keeps ignoring the table filters, as decided on 2026-12-13; E05-REQ-04 binds the insurance screen only.
- Decision: 2026-12-17, owner — the status filter of the insurance screen has two values, insured and uninsured, by the rule of E05-REQ-21 (E05-REQ-19). The parcel table keeps its three statuses.
- Decision: 2026-12-17, owner — in story 5.2, the client choice, county, crop and provider are shared; the insured-or-uninsured filter of the insurance screen and the status filter and search of the parcel table are not (narrows E05-REQ-18). The dashboard follows the insurance screen. Details in the Notes of story 5.2.
- Decision: 2026-12-17, owner — Radu approved the epic.
- Decision: 2026-12-17, owner — features cannot import each other (AD-11). Story 5.1 keeps its figures and charts in `features/dashboard/`. Story 5.2 moves only what the insurance screen reuses to one shared place, with a note in the architecture document, as coordinated work.
- Dropped: story 5.5, 2026-12-17, owner. E05-REQ-13 holds already: no scenario has `@pending`. E05-REQ-15 has a test, "the layers are drawn without base map images" in `tests/e2e/map-layers.spec.ts`. Its "visual polish" contradicts the decision of 2026-12-15. Each story removes the placeholder of its own screen (E05-REQ-14), story 5.4 keeps E05-REQ-13 and 15 as regression checks, and the click-through in three roles is in "Done when".
- Decision: 2026-12-17, owner — farmers appear as bars of their own beside the companies in the distribution per client, and holdings get no bar (story 5.6, E05-REQ-25).
- Decision: 2026-12-17, owner — the insurance table exports too, with the same columns as the parcel table's export (E05-REQ-07, 09). This widens spec 3.3 and screen 3, which name the parcel table only. Details in the Notes of story 5.3.
- Decision: 2026-12-17, owner — "fails to load" in E05-REQ-11 includes a key that Google rejects; every map then uses the labelled demo map until the page reloads. The label must follow the map in use, so story 5.4 changes the label condition of the map screen, the coverage map and the import preview (narrows E05-REQ-12). Details in the Notes of story 5.4.
- Assumption: company users keep the import (spec 2.2, AD-2), so they also see the recent imports.
