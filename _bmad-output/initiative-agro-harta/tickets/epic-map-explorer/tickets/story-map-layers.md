---
id: 3
type: story
title: "Users choose layers, base map and panel sizes"
parent: epic-map-explorer
covers: ["E01-REQ-09", "E01-REQ-10", "E01-REQ-11", "E01-REQ-12"]
invariants: ["INV-3", "INV-4"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/d-physical-blocks.feature"]
after: [2]
refined: true
hitl: false
risk: low
---

# Users choose layers, base map and panel sizes

## Description

Each layer gets its own toggle, the base map switches between satellite, street and off, a legend explains the styles, and panels collapse.

**Story 1.3. Scenario steps made possible:** D1, D4, D5.

## Requirements

- **E01-REQ-09 — Toggle layers:** WHEN the user toggles a layer, the map shall change only that layer.
- **E01-REQ-09 — Offer the layers:** The layer controls shall show one toggle for physical blocks and one for parcels.
- **E01-REQ-09 — Hide the count:** WHILE the parcel layer is off, the map shall not show the parcel count.
- **E01-REQ-10 — Switch base map:** WHEN the user selects satellite or street view, the map shall change the base map and keep all layers.
- **E01-REQ-10 — Switch off:** WHEN the user switches the base map off, the map shall show the visible layers on a plain background.
- **E01-REQ-10 — Keep the view:** WHEN the user changes the base map, the map shall keep its centre and zoom.
- **E01-REQ-10 — Work without tiles:** IF the base map images do not load, THEN the map shall still draw the visible layers.
- **E01-REQ-10 — Outline parcels:** The map shall draw every parcel outline in one colour that is visible on both base maps and on the plain background.
- **E01-REQ-10 — Start with satellite:** WHEN the user opens the map screen, the map shall show satellite view.
- **E01-REQ-11 — Explain styles:** The map shall show a legend entry for each visible layer.
- **E01-REQ-11 — Omit hidden layers:** WHILE a layer is off, the legend shall not show an entry for it.
- **E01-REQ-11 — Accept several entries:** WHEN a visible layer supplies several legend entries, the legend shall show each one.
- **E01-REQ-12 — Collapse panels:** WHEN the user collapses a panel, the map shall fill the free space.
- **E01-REQ-12 — Expand again:** WHILE a panel is collapsed, the map screen shall show a control that expands it.
- **E01-REQ-12 — Keep the content:** WHEN the user expands a panel, the panel shall show the content it had before the collapse.
- **E01-REQ-12 — Start open:** WHEN the user opens the map screen, all three panels shall be open.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only), `INV-4` (demo label)
- Must not change: files outside this epic's row in the file ownership table of the architecture document. Exception: the parcel outline (Decision in Notes).
- Must not change: the layer choices survive a change of screen and an account switch. A page reload resets them.
- Must not change: what the browser stores (AD-10).
- Must not change: the client filter, its parcel count and the fit to the selected client (story 1.2).
- Must not change: the `@pending` tag of scenario D. Story 1.4 completes steps D2 and D3.

## Verification

Every case starts as administrator at 1440 x 900, with satellite view, both layers on and all panels open, unless it says otherwise.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-09, toggle | Zoom out once; then each of the 4 on and off combinations of blocks and parcels | Only the layers that are on are drawn; the map does not move | E2E, by eye |
| E01-REQ-09, controls | Open the map screen | Exactly two layer toggles; none for insurance | E2E |
| E01-REQ-09, count | Parcels off; select "Agro Farm SRL (demo)"; parcels on | No count; no count; 10 parcels | E2E |
| E01-REQ-10, switch | Select street view, then satellite view | The map credit names OpenStreetMap, then Esri; both layers stay | E2E, by eye |
| E01-REQ-10, off | Switch the base map off, then select street view | Blocks and parcels on a plain background, with no map images; then the street map returns | E2E, by eye |
| E01-REQ-10, view | Select "RO900000008", zoom out once and pan; then street view, then off | Same area and same scale bar each time | E2E, by eye |
| E01-REQ-10, no tiles | Block the tile addresses, select street view | Blocks and parcels are drawn | E2E |
| E01-REQ-10, outline | Select "RO900000003" in satellite view, street view and with the base map off; zoom in to one parcel each time | Each parcel outline is visible and differs from the block outline | By eye |
| E01-REQ-11, entries | Both on; blocks off; both off | Two entries, each with the layer name and a sample of its fill and outline as on the map; one entry; no entry | E2E, by eye |
| E01-REQ-11, several | A visible layer with three legend entries | Three entries | Unit |
| E01-REQ-12, one panel | Collapse, then expand each panel in turn | The map grows, then returns to its size | E2E |
| E01-REQ-12, all panels | Collapse all three panels | The map fills the screen below the header, except for the expand controls; it still zooms and pans | E2E, by eye |
| E01-REQ-12, content | Collapse "Agro Group Câmpia (demo)" in the tree, then collapse and expand the left panel | The holding is still collapsed | E2E |
| E01-REQ-10 and 12, return | Street view, blocks off, left panel collapsed; open "Clienți", then "Hartă" | Satellite view and three open panels; blocks still off | E2E |
| Boundary, account switch and reload | Blocks off; switch to the farmer; then reload | Blocks still off; then both layers on | E2E |
| INV-4 | Collapse all three panels, with each base map choice | "Date demonstrative" and "Hartă demo" are visible; the legend covers no label, map credit, scale bar or zoom button | E2E, by eye |

Verify: Turn blocks and parcels on and off in every combination, with each base map choice. Then collapse all three panels; the legend and both demo labels stay visible.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 4.1, 4.3, 6.1 and 7, screen 3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-4, AD-10, AD-11
- scenario — tests/e2e/features/d-physical-blocks.feature, steps D1, D4, D5

## Notes

- Decision: 2026-12-13, owner — the legend is a box on the map, so it stays visible when the left panel is collapsed. The layer toggles and the base map choice stay in the left panel.
- Decision: 2026-12-13, owner — the parcel count is hidden while the parcel layer is off.
- Decision: 2026-12-13, owner — parcels get one outline colour that is readable on both base maps (spec 4.3). The white outline disappears on the street map. The plain background was added with the "off" choice below. This story may change it in `src/map/layers/cropStyle.ts`, although the file ownership table gives that file to epic 2.
- Decision: 2026-12-13, owner — leaving the map screen resets the base map and the panels, but not the layer choices.
- Decision: 2026-12-13 — the base map has three choices: satellite, street and off. Spec 4.1 lists the base map among the things to toggle. The owner was not sure but leaned towards it, so the spec decides.
- "Off" needs a third `BaseMap` value in `src/map/adapter.ts`. Make the change here, before story 1.7 freezes that file. Story 5.4 must then support it on Google Maps.
- The insurance toggle appears when story 2.5 supplies its layer. `map/layers/order.ts` already holds its position.
- Stories 2.2, 2.5 and 3.3 add legend entries, but their epics may not change `features/map-explorer/`. The legend entries must therefore come with the layer, and so must the insurance toggle. Comparison layers (3.3) get no toggle.
- The legend entries of the parcel layer come from `src/map/layers/cropStyle.ts`. Story 2.2 adds the crop colours there; it may not change `parcels.ts`. The outline exception above covers this too.
- The toggles and the legend do not prove that the map itself changed. Compare map images, with the tiles blocked.
- No UX design exists (Decision of 2026-12-13 in the initiative Notes). The builder chooses the outline colour, the legend's corner and the look of the collapse controls.
