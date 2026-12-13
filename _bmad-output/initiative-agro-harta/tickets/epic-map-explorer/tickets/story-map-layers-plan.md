---
title: 'Users choose layers, base map and panel sizes'
type: feature
ticket: '3'
created: '2026-12-13'
status: done
baseline_revision: '77e777557a41b5361a5ccf16bfc92718a9be3b54'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-map-layers.md
  - tests/e2e/features/d-physical-blocks.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, INV-3, INV-4

**Problem:** Both layers are always on, the base map is always satellite, nothing explains the styles, and the panels take 40% of the screen width.

**Approach:** Put two layer toggles and a base map choice (satellite, street, off) in the left panel, a legend box on the map, and a collapse control beside each panel. Legend entries come with each layer, so that epics 2 and 3 add theirs without changing this screen.

## Boundaries & Constraints

**Always:**
- INV-3: features use `MapAdapter` only. INV-4: "Date demonstrative" and "Hartă demo" stay visible.
- One outline colour for all parcels, visible on both base maps and the plain background, different from the block outline.
- The parcel count is hidden while the parcel layer is off.
- Leaving the map screen resets base map and panels, not the layer choices. Layer choices survive an account switch; a reload resets them.
- A collapsed panel keeps its content. The client filter, its count and its fit stay as in story 1.2.
- UI text is Romanian, through `t()`.

**Never:**
- No block or parcel selection (1.4, 1.5), crop colours (2.2), insurance layer (2.5), comparison layers (3.3) or Google adapter (5.4).
- No insurance toggle until a layer supplies it. Comparison layers never get a toggle.
- No change to `store/`, to what the browser stores, or to the `@pending` tag of scenario D.

## I/O & Edge-Case Matrix

Start: administrator, 1440 x 900, satellite, both layers on, panels open.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-09 | Combinations | Zoom out once; each of the 4 on/off combinations | Only the layers that are on are drawn; the map does not move | None |
| E01-REQ-09 | Controls | Open the screen | Exactly two layer toggles | None |
| E01-REQ-09 | Count | Parcels off; select "Agro Farm SRL (demo)"; parcels on | No count; no count; 10 parcels | None |
| E01-REQ-10 | Switch | Street, then satellite | Credit names OpenStreetMap, then Esri; layers stay | None |
| E01-REQ-10 | Off | Off, then street | Layers on a plain background, no tiles; then street returns | None |
| E01-REQ-10 | Keep view | "RO900000008", zoom out, pan; street; off | Same area and scale bar | None |
| E01-REQ-10 | No tiles | Tile addresses blocked; street | Layers are drawn | No message |
| E01-REQ-11 | Entries | Both on; blocks off; both off | 2, 1, 0 entries, each with name and style sample | None |
| E01-REQ-11 | Several | Visible layer with 3 entries | 3 entries | None |
| E01-REQ-12 | One panel | Collapse, expand each | Map grows, then returns to its size | None |
| E01-REQ-12 | All panels | Collapse all three | Map fills the space except the expand controls; still zooms and pans | None |
| E01-REQ-12 | Content | Collapse a holding, then the left panel and back | The holding is still collapsed | None |
| E01-REQ-10, 12 | Return | Street, blocks off, left collapsed; "Clienți", then "Hartă" | Satellite, three open panels, blocks still off | None |
| E01-REQ-09 | Switch, reload | Blocks off; farmer; reload | Still off; then both on | None |
| INV-4 | Labels | All collapsed, each base map | Both labels visible; legend covers no label, credit, scale bar or zoom button | None |

</frozen-after-approval>

## Code Map

- `src/map/adapter.ts` -- `BaseMap`, `PolygonLayer`. Frozen by story 1.7, so change it now.
- `src/map/fallback/createFallbackAdapter.ts` -- `BASE_STYLE`, `showBaseMap`, `setBaseMap` (exists, unused). Zoom top-right, scale bottom-left, credit bottom-right. MapLibre shows only the credit of visible sources, and follows its container's size by itself.
- `src/map/MapView.tsx` -- base map fixed to `'satellite'`; effects push props to the adapter.
- `src/map/layers/cropStyle.ts`, `parcels.ts`, `physicalBlocks.ts` -- styles and builders. Story 2.2 may change only `cropStyle.ts`.
- `src/features/map-explorer/` -- `LayerControls.tsx` (placeholder), `MapExplorerLayout.tsx` (fixed grid), `ExplorerMap.tsx` (layers, labels, count), `locale.ro.ts`.
- `src/app/screens/MapExplorerScreen.tsx` -- only common parent of controls and map; holds `extraLayers`.
- `src/store/slices/ui.ts` -- `visibleLayers`, `setLayerVisible` exist, are not persisted and survive an account switch. No change.
- `src/app/i18n.ts` -- typed namespaces; no change.
- `tests/e2e/client-tree.spec.ts` -- helpers to copy; its keyboard test needs the tree to stay the first control after the account menu.

## Tasks & Acceptance

**Execution:**
- [x] `src/map/adapter.ts`, `src/map/fallback/createFallbackAdapter.ts`, `src/map/MapView.tsx` -- add `'off'`, a plain background under the tiles, and a `baseMap` prop -- E01-REQ-10.
- [x] `tests/unit/legend.test.ts`, `src/map/layers/legend.ts`, `src/map/index.ts` -- test first: the entries of visible layers, several per layer, none for hidden ones -- E01-REQ-11.
- [x] `src/map/layers/cropStyle.ts`, `parcels.ts`, `physicalBlocks.ts` -- supply legend entries; new parcel outline colour -- E01-REQ-10, 11.
- [x] `src/features/map-explorer/LayerControls.tsx`, `MapLegend.tsx` (new), `ExplorerMap.tsx`, `locale.ro.ts` -- toggles, base map choice, legend, hidden count -- E01-REQ-09 to 11.
- [x] `src/features/map-explorer/MapExplorerLayout.tsx` -- collapse and expand -- E01-REQ-12.
- [x] `src/app/screens/MapExplorerScreen.tsx` -- hold the base map choice; pass it and `extraLayers` on.
- [x] `tests/e2e/map-layers.spec.ts` -- cover the matrix, except "several" (unit).
- [x] `README.md`, `HANDOFF.md` -- describe the controls; update the story section.

**Acceptance Criteria:**
- E01-REQ-12: The collapse controls, toggles and base map choice shall work with the keyboard alone and expose their state to assistive technology.
- E01-REQ-12: WHEN the user collapses a panel with the keyboard, the focus shall stay on its control.
- INV-3: `npm run lint` shall report no map SDK import outside `src/map/fallback/`.

## Implementation Notes

- All tasks are done. Colours settled on real tiles: parcel outline `#f21bd8`, plain background `#44403c`. The legend samples use the same dark background, because the yellow block outline disappears on white.
- `DASH_PATTERN` moved from the fallback adapter to `map/adapter.ts`, so that the legend sample has the same dashes as the map.
- A legend label may not need variables or a count (`ParseKeysWithoutVariables`), because the legend calls `t(label)` only.
- The browser tests replace the tiles with one colour each and look for the outline colours in the map image. Four deliberate faults (refit on a layer change, map moved by a base map change, legend over the scale bar, swapped toggles) each made at least one test fail.
- Gates: `npm run check` passes (66 unit tests); `npm run test:e2e` has 30 passes and 8 `@pending` skips.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-13, quick

Verdicts: high 0, medium 1, low 0, false 0, maybe-false 0. 1 finding, 1 patch, no loopback, nothing deferred.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| Q-1 | Nothing says that story 2.5 must supply the insurance layer while it is off | medium | patch | `visibleLayers.insurance` starts as `false`, and the toggle needs the layer in `extraLayers`. A hook that returns no layer while it is off would leave no toggle, and epic 2 may not change this folder. Nothing breaks today. The rule is now in the `LayerControls` comment and in `HANDOFF.md`. |

## Design Notes

- **State:** base map in `MapExplorerScreen`, panels in `MapExplorerLayout`, both `useState`. Unmounting gives the reset, and the store contract stays as it is.
- **Legend contract:** `PolygonLayer` gets `legend: { label, style }[]`, where `label` is a typed, namespaced translation key. `cropStyle.ts` has no `t()`, and story 2.2 can add texts only to its own namespaces. A pure function collects the entries and adds `dashed`.
- **Insurance toggle:** shown when `extraLayers` holds a layer with id `insurance`. Its label goes in now, because story 2.5 may not change this folder.
- **Panels:** a narrow bar between panel and map holds one button that both collapses and expands. It covers nothing on the map and keeps the focus. The panel stays mounted with `hidden`.
- **Legend place:** bottom left, above the scale bar; the other three corners are taken.
- **Colours:** start with a magenta outline, which is free in the yellow (blocks) and green, red, orange (insurance) palette. Settle it and the plain background by eye on real tiles.
- **Map image tests:** replace tiles with solid colours or block them, and compare screenshots of an area without overlays once two in a row are equal.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: existing and new browser tests pass; 8 scenarios stay skipped.

**Manual checks:**
- With real tiles, "RO900000003" zoomed to one parcel on satellite, street and off: the outline is visible and differs from the block outline.
- All panels collapsed, each base map: both labels visible, nothing covered by the legend.
