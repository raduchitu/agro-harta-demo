---
type: epic
title: "Users analyse coverage and export their data"
parent: initiative-agro-harta
covers: [CAP-5]
invariants: ["INV-1", "INV-2", "INV-3", "INV-4"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-parcel-records", "epic-boundary-editing", "epic-clients-and-import"]
refined: false
risk: medium
---

# Users analyse coverage and export their data

## Description

Phase 5 (P2). Completes the dashboard, the insurance analytics and the Excel export, then checks the whole demo.

## Outcome

A reviewer completes scenarios A to F in one session and takes the parcel data away in an Excel file.

## Requirements

- **E05-REQ-01 — Show totals:** The dashboard shall show the holdings, companies, farmers, parcels and hectares in the user's scope.
- **E05-REQ-02 — Show charts:** The dashboard shall chart area by crop and area by coverage status.
- **E05-REQ-03 — Link onwards:** The dashboard shall link to the map, the clients screen and each recent import.
- **E05-REQ-04 — Filter everything:** WHEN the user changes a filter, the figures, map, table and charts shall all use the same parcels.
- **E05-REQ-05 — Show six figures:** The insurance screen shall show the six figures listed in spec section 5.3.
- **E05-REQ-06 — Handle no match:** IF no parcel matches the filters, THEN the insurance screen shall show an empty state with a "clear filters" action.
- **E05-REQ-07 — Export rows:** WHEN the user exports, the application shall write the rows that the table shows, in the same order.
- **E05-REQ-08 — Write usable cells:** The export shall write areas and amounts as numbers and dates as dates.
- **E05-REQ-09 — Include attributes:** The export shall include the imported attributes and label the file as demonstration data.
- **E05-REQ-10 — Use Google with a key:** WHERE a Google Maps key is configured, the application shall use Google Maps and hide the demo map label.
- **E05-REQ-11 — Keep the fallback:** IF the key is missing or Google Maps fails to load, THEN the application shall use the labelled demo map.
- **E05-REQ-12 — Match behaviour:** The Google adapter shall pass scenarios B, D and E without a change in any feature.
- **E05-REQ-13 — Pass all scenarios:** The scenario suite shall pass without a `@pending` tag.
- **E05-REQ-14 — Leave no dead ends:** Every visible button and link shall lead to a working result in each role.
- **E05-REQ-15 — Work without tiles:** WHILE the tile servers are unreachable, the application shall still draw parcels and blocks.

## Story Coverage Matrix

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **5.1** | Users see totals, charts and recent imports | E05-REQ-01 to 03 | INV-1 | E6 |
| **5.2** | Users filter and analyse insurance coverage | E05-REQ-04 to 06 | INV-1, INV-3 | E6 |
| **5.3** | Users export parcels to Excel | E05-REQ-07 to 09 | INV-1, INV-4 | none (enabler) |
| **5.4** | The map runs on Google Maps when a key exists | E05-REQ-10 to 12 | INV-3 | none (enabler) |
| **5.5** | A reviewer clicks through the whole demo | E05-REQ-13 to 15 | INV-1, INV-2, INV-3, INV-4 | A1, A8, B6, C6, D5, E6, F5 |

## Done when

- All six scenario files run without `@pending` and pass.
- The click-through list in story 5.5 has no open item.

## Boundaries

- Non-goal: saved reports and scheduled exports.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, File ownership
