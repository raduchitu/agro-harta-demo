---
id: 4
type: story
title: "Users inspect a physical block"
parent: epic-map-explorer
covers: ["E01-REQ-13", "E01-REQ-14", "E01-REQ-15", "E01-REQ-16"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/d-physical-blocks.feature"]
after: [3]
refined: true
hitl: false
risk: low
---

# Users inspect a physical block

## Description

A click on a block highlights it and shows its id, locality and county in the right panel.

**Story 1.4. Scenario steps made possible:** D2, D3. This completes scenario D.

## Requirements

- **E01-REQ-13 — Show block details:** WHEN the user clicks a visible physical block, the application shall show its id, locality and county.
- **E01-REQ-13 — Use the right panel:** WHILE a block is selected, the right panel shall show the details of that block.
- **E01-REQ-13 — Open the panel:** WHEN the user clicks a visible block while the right panel is collapsed, the right panel shall open.
- **E01-REQ-14 — Highlight block:** The map shall highlight the selected block.
- **E01-REQ-14 — Highlight one block:** WHEN the user clicks another block, the map shall highlight only that block.
- **E01-REQ-14 — Keep it visible:** The highlight shall be visible on both base maps, on the plain background and around visible parcels.
- **E01-REQ-15 — Respect the top layer:** WHEN a parcel covers the clicked point and parcels are visible, the map shall report the parcel.
- **E01-REQ-15 — Ignore hidden parcels:** IF the map draws no parcel at the clicked point, THEN the map shall report the visible block there.
- **E01-REQ-15 — Replace the block:** WHEN the user selects a parcel, the application shall clear the block selection.
- **E01-REQ-15 — Replace the parcel:** WHEN the user selects a block, the application shall clear the parcel selection.
- **E01-REQ-16 — Clear selection:** WHEN the user clicks an empty part of the map, the application shall clear the selection.
- **E01-REQ-16 — Clear with the layer:** WHEN the user turns the physical blocks layer off, the application shall clear the block selection.
- **E01-REQ-16 — Keep while moving:** WHEN the user drags the map or presses a zoom button, the application shall keep the selection.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: an account switch and a demo reset clear the selection (story 1.1).
- Must not change: what the browser stores (AD-10). A page reload clears the selection.
- Must not change: all three panels are open when the user opens the map screen (story 1.3).
- Not in this story: the highlight, the table row and the summary of a selected parcel (story 1.5).

## Verification

Every case starts as administrator at 1440 x 900, with satellite view, both layers on, all panels open and nothing selected, unless it says otherwise. "No selection" means no highlighted block and no block details.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-13, details | Parcels off; click block IL-0001 | The right panel shows "IL-0001", "Amara" and "Ialomița" | E2E |
| E01-REQ-13, both layers on | Click block IL-0004, which has no parcels | "IL-0004", "Căzănești", "Ialomița" | E2E |
| E01-REQ-13, collapsed panel | Collapse the right panel; click a block; collapse it again; click the same block | The panel opens both times and shows the block | E2E |
| E01-REQ-14, one highlight | Parcels off; click IL-0001, then IL-0003 | Only IL-0003 is highlighted; the details change with it | E2E, by eye |
| E01-REQ-14, visible | Select a block that has parcels, with both layers on, on satellite, street and off | The selected block differs from the other blocks each time | By eye |
| E01-REQ-15, parcel on top | Select IL-0001 with parcels off; turn parcels on; click a parcel inside IL-0001 | No selection of a block; the store holds the parcel | E2E, unit |
| E01-REQ-15, parcels off | Click the same point with parcels off | IL-0001 is selected | E2E |
| E01-REQ-15, parcel not drawn | Farmer account; click a place in IL-0001 where another client has a parcel | IL-0001 is selected; nothing about the parcel appears | E2E |
| E01-REQ-15, one selection | A parcel is selected; select a block, then a parcel | Only the last one is selected | Unit |
| E01-REQ-16, empty map | Select a block; click outside all polygons | No selection; the right panel stays open and shows its empty text | E2E |
| E01-REQ-16, blocks off | Select a block; blocks off; click the same place; blocks on | No selection at each step | E2E |
| E01-REQ-16, moving | Select a block; drag the map; zoom out once | The same block is still selected | E2E |
| Boundary, reset and account switch | Select a block; reset the demo data. Select a block; switch to the farmer | No selection each time | E2E |
| Boundary, reload | Select a block; reload the page | No selection | E2E |
| Boundary, client filter | Select a block; select "RO900000008" in the tree | The block is still selected | E2E |
| Boundary, return | Select a block; open "Clienți", then "Hartă" | The block is still selected and highlighted | E2E |
| Scenario D | Run it without `@pending` | It passes | E2E |

Verify: With only blocks visible, click three blocks in different counties and read the details. Then turn parcels on and click a parcel inside the last block; the block details disappear.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 4.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-10, AD-11
- scenario — tests/e2e/features/d-physical-blocks.feature, steps D1 to D5

## Notes

- Decision: 2026-12-13, owner — block details appear in the right panel, not in a popup or a box on the map.
- Decision: 2026-12-13, owner — turning the blocks layer off clears the block selection. Turning it on again does not restore it.
- The epic Notes hold two owner decisions that story 1.5 shares: one selection at a time, and a collapsed right panel opens on a selection.
- Decision: 2026-12-13, owner — the client filter does not touch the block selection, because it narrows parcels only (E01-REQ-06).
- Decision: 2026-12-13, owner — the block selection survives a change of screen, like the layer choices of story 1.3.
- Decision: 2026-12-13, owner — the right panel is renamed from "Parcela selectată" to "Detalii", because it now shows blocks too.
- This story implements `onClick` and `setSelection` in the fallback adapter for every layer. Story 1.5 reuses them and chooses the parcel highlight.
- This story removes `@pending` from scenario D. It writes the administrator sign-in step in `common.steps.ts`; story 1.7 completes the common steps (E01-REQ-26).
- At the opening zoom a block is only about 3 to 4 pixels wide (calculated, not measured). Zoom in before a click, for example by selecting a client in the tree.
- No UX design exists (Decision of 2026-12-13 in the initiative Notes). The builder chooses the highlight style and the layout of the details.
