---
id: 3
type: story
title: "Users choose layers, base map and panel sizes"
parent: epic-map-explorer
covers: ["E01-REQ-09", "E01-REQ-10", "E01-REQ-11", "E01-REQ-12"]
invariants: ["INV-3", "INV-4"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/d-physical-blocks.feature"]
after: [2]
refined: false
hitl: false
risk: low
---

# Users choose layers, base map and panel sizes

## Description

Each layer gets its own toggle, the base map switches between satellite and street, a legend explains the styles, and panels collapse.

**Story 1.3. Scenario steps made possible:** D1, D4, D5.

## Requirements

- **E01-REQ-09 — Toggle layers:** WHEN the user toggles a layer, the map shall change only that layer.
- **E01-REQ-10 — Switch base map:** WHEN the user selects satellite or street view, the map shall change the base map and keep all layers.
- **E01-REQ-11 — Explain styles:** The map shall show a legend entry for each visible layer.
- **E01-REQ-12 — Collapse panels:** WHEN the user collapses a panel, the map shall fill the free space.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only), `INV-4` (demo label)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-09 | Hide blocks while parcels are on | Parcels stay visible | E2E |
| E01-REQ-10 | Select street view | Street tiles under the same polygons | E2E, by eye |
| E01-REQ-11 | Both layers on | Two legend entries | E2E |
| E01-REQ-12 | Collapse all three panels | The map fills the screen and stays interactive | E2E, by eye |

Verify: Turn blocks and parcels on and off in every combination, in both base maps.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 4.1, 4.3 and 7, screen 3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-4
- scenario — tests/e2e/features/d-physical-blocks.feature, steps D1, D4, D5

## Notes

- The insurance toggle appears when story 2.5 supplies its layer. `map/layers/order.ts` already holds its position.
