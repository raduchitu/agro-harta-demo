---
id: 6
type: story
title: "Users see coverage on a map and drill into its distribution"
parent: epic-analytics-and-polish
covers: ["E05-REQ-04", "E05-REQ-24", "E05-REQ-25", "E05-REQ-26"]
invariants: ["INV-1", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/features/insurance/InsurancePage.tsx", "src/features/insurance/useInsuranceLayers.ts", "src/map/layers/insurance.ts", "src/map/MapView.tsx", "src/features/shp-import/ParcelPreview.tsx"]
after: [2]
refined: true
hitl: false
risk: medium
---

# Users see coverage on a map and drill into its distribution

## Description

The insurance screen of story 5.2 adds a coverage map of the filtered parcels and two charts of insured and uninsured hectares, per client and per crop. A click on a bar sets its filter, so the table lists its parcels; a click on a parcel of the map opens its policy.

**Story 5.6.** Scenario steps made possible: none.

## Requirements

The coverage map:

- **E05-REQ-24 — Show the map:** The insurance screen shall show the filtered parcels on a map in their coverage colours.
- **E05-REQ-24 — Show the legend:** The insurance screen shall show a legend of the three coverage statuses with its map.
- **E05-REQ-24 — Satellite only:** The coverage map shall show the satellite base map without a base map choice.
- **E05-REQ-24 — Fit the parcels:** WHEN the filters change, the coverage map shall fit the filtered parcels.
- **E05-REQ-24 — Open from the map:** WHEN the user clicks a parcel on the coverage map, the application shall open the "Asigurare" tab of that parcel on the details screen.
- **E05-REQ-24 — Ignore empty map:** WHEN the user clicks the coverage map outside a parcel, the application shall keep the screen and the filters unchanged.

The distribution:

- **E05-REQ-25 — Bars per client:** The insurance screen shall chart one bar per company and per farmer that owns a filtered parcel.
- **E05-REQ-25 — No holding bars:** The client chart shall show no bar for a holding.
- **E05-REQ-25 — Bars per crop:** The insurance screen shall chart one bar per current crop of the filtered parcels.
- **E05-REQ-25 — No crop:** IF a filtered parcel has no current crop, THEN the crop chart shall show one "Fără cultură" bar for those parcels.
- **E05-REQ-25 — Split each bar:** Each bar shall show its insured hectares in the green of the map.
- **E05-REQ-25 — Uninsured part:** Each bar shall show its uninsured hectares in the red of the map.
- **E05-REQ-25 — Hectares as text:** Each bar shall show its insured hectares and its uninsured hectares as text.
- **E05-REQ-25 — Largest first:** Each chart shall list its bars by total hectares, largest first.
- **E05-REQ-25 — Equal hectares:** IF two bars have equal total hectares, THEN the chart shall list them by name.
- **E05-REQ-25 — No crop last:** The crop chart shall list the "Fără cultură" bar last.
- **E05-REQ-26 — Choose a client bar:** WHEN the user clicks the bar of a company or farmer, the application shall select that client as the client tree does.
- **E05-REQ-26 — Choose a crop bar:** WHEN the user clicks the bar of a crop, the application shall set the crop filter to that crop.
- **E05-REQ-26 — No crop bar:** IF the user clicks the "Fără cultură" bar, THEN the application shall keep every filter unchanged.
- **E05-REQ-26 — Keyboard:** The application shall let the user choose a client or crop bar with the keyboard.

The whole screen:

- **E05-REQ-04 — Filter everything:** WHEN the user changes a filter, the insurance screen shall calculate its map and its charts from the parcels of its table.
- **E05-REQ-06 — Handle no match:** IF no parcel matches the filters, THEN the insurance screen shall show its empty state in place of the map and the charts.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access): the map and the bars hold only parcels and clients in the user's scope. `INV-3` (adapter only): the map goes through `MapView` and the adapter.
- Must not change: the coverage layer of the map screen, which follows the client choice and its layer toggle only; the base map choice of the map screen; the filters, six figures, table and empty state of story 5.2; the dashboard.
- Frozen files: none needs to change. The plan lists any frozen file before the build changes it, and the build stops and asks Radu.

## Verification

On fresh demo data, as the administrator unless stated. Hectares in the ro-RO format with two decimals, insured / uninsured.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-24 | No filter | The map shows 40 parcels in their status colours on satellite, with the three-status legend and the "Hartă demo" label; no base map choice | E2E |
| E05-REQ-24, 04 | County Ilfov | The map shows only its 5 parcels, in view | E2E |
| E05-REQ-24 | Click parcel 001 on the map | The details screen opens on "Asigurare" for parcel 001 | E2E |
| E05-REQ-24 | Click the map outside a parcel | The screen, filters and rows stay as they were | E2E |
| E05-REQ-25 | No filter, client chart | 7 bars; first Agro Farm SRL (demo) 185,10 / 93,01; last Vasile Dumitru (demo) 18,41 / 18,67; no holding bar | Unit, E2E |
| E05-REQ-25 | No filter, crop chart | 7 bars; first Grâu 246,96 / 32,57; last Floarea-soarelui 69,88 / 18,68 | Unit, E2E |
| E05-REQ-25, 04 | No filter; then Călărași, Lucernă, AgroProtect (demo) | In each chart the bars add up to the insured and uninsured figures | Unit |
| E05-REQ-25 | Company Agro Farm SRL (demo), crop chart | Rapiță 0,00 / 64,67 before Soia 64,67 / 0,00 | Unit |
| E05-REQ-25, 26 | A parcel of the stored data without a crop | A "Fără cultură" bar, listed last; a click on it changes no filter | Unit, E2E |
| E05-REQ-26 | Click the bar of Agro Farm SRL (demo) | The tree and the company list choose it; 10 rows; the client chart has one bar | E2E |
| E05-REQ-26 | Click the bar of Grâu | The crop filter shows Grâu; 8 rows; the parcel table on the map shows the same crop filter | E2E |
| E05-REQ-26 | Tab to the bar of Grâu, press Enter | The crop filter shows Grâu | E2E |
| E05-REQ-06 | Company Terra Dobrogea SRL (demo) and county Ilfov | Empty state only: no map, no chart | E2E |
| INV-1 | Company user | One client bar, Agro Farm SRL (demo) 185,10 / 93,01; 10 parcels on the map | E2E |
| INV-1 | Farmer Ion Popescu (demo) | One client bar, Ion Popescu (demo) 95,12 / 90,65; 4 parcels on the map | E2E |
| Must not change | County Ilfov on the insurance screen, open the map screen | The coverage layer there shows every parcel of the client choice | E2E |

Verify: Click the bar of one company, then a parcel of the coverage map, and reach the policy of one of its parcels.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, sections 5.1 and 5.3, and section 7, screen 6
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-7, AD-11, File ownership
- story — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-insurance-overview.md, the insurance screen this story extends

## Notes

- Decision: 2026-12-17, owner — a click on a parcel of the coverage map opens its "Asigurare" tab, as a click on a row of the insurance table does. This answers the open question of the refinement.
- Decision: 2026-12-17, owner — one bar per client or crop, split into a green insured part and a red uninsured part, with both hectares as text. A click anywhere on the bar sets its filter.
- Decision: 2026-12-17, owner — both charts list their bars by total hectares, largest first; equal hectares by name.
- Decision: 2026-12-17, owner — the coverage map uses satellite only, without a base map choice, as the import preview does. The legend of the three statuses sits with the map.
- Decision: 2026-12-17, owner — the client chart has a bar per company and per farmer, and none per holding. This confirms the assumption in the epic Notes.
- Decision: 2026-12-17, owner — parcels without a current crop get a "Fără cultură" bar, last, as on the dashboard. A click on it does nothing, because the crop filter has no "no crop" value.
- Decision: 2026-12-17, owner — the coverage map fits the filtered parcels at each change of the filters, a bar click included.
- Decision: 2026-12-17, owner — with no match, the empty state of story 5.2 alone shows: no map and no chart.
- Decision: 2026-12-17, owner — Radu approved the story, the keyboard rule for the bars included.
- The demo data has no parcel without a crop, so the "Fără cultură" bar needs changed stored data in its browser test.
- Group the client bars by the owner's id, not by its name: two farmers can have the same name.
- The map has three statuses and the bars two: a parcel at "attention" adds its insured part to green and the rest to red, as the figures of story 5.2 do.
- The map goes through `MapView` (AD-3), as `ParcelPreview` of the import does. `useInsuranceLayers` follows the layer toggle of the map screen, and `ExplorerMap` and `MapLegend` belong to the map explorer and cannot be imported (AD-11). `insuranceLayer` and `coverageStyle` in `map/layers/insurance.ts` have the layer, its legend and the colours; the dashboard already imports `coverageStyle`.
- The `BarChart` of the dashboard is in `features/dashboard/` and cannot be imported (AD-11), and `components/ui/` is frozen.
- Story 5.4 checks this map on Google Maps by hand, so it waits for this story.
