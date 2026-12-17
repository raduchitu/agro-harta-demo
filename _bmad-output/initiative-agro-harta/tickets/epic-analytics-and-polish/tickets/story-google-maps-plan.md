---
title: 'The map runs on Google Maps when a key exists'
type: feature
ticket: '4'
created: '2026-12-17'
status: done
baseline_revision: '741afdc1e9a8aa47daea1a5d81722d308d283105'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-google-maps.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - src/map/adapter.ts
  - src/map/createMapAdapter.ts
  - src/map/MapView.tsx
  - src/map/google/createGoogleAdapter.ts
  - src/map/fallback/createFallbackAdapter.ts
  - src/map/fallback/editSession.ts
  - src/features/map-explorer/ExplorerMap.tsx
  - src/features/insurance/CoverageMap.tsx
  - src/features/shp-import/ParcelPreview.tsx
  - playwright.config.ts
  - vite.config.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-10, E05-REQ-11, E05-REQ-12, E05-REQ-13, E05-REQ-15, INV-3

**Problem:** Every map is the MapLibre demo map: `createGoogleAdapter` is a stub and `IS_DEMO_MAP` is a constant `true`, although the committed `google_apy_key_demo` holds a working Maps Demo Key.

**Approach:** The build reads the key from the file. `createMapAdapter` returns a Google adapter when there is a key and Google has not failed, otherwise the demo map. A failed script or a rejected key marks Google as failed until a reload. Each open `MapView` then creates its map again, as the demo map, and the label follows a hook instead of the constant. The browser tests build without the key. The Terra Draw session of the demo map becomes SDK-free, so both maps share it.

## Boundaries & Constraints

**Always:**
- INV-3 (adapter only): only `map/google/` imports `@googlemaps/js-api-loader`, `terra-draw-google-maps-adapter` or the `google` global. The shared session imports `terra-draw` only. `adapter.ts` does not change.
- The demo map keeps its behaviour: same MapLibre calls, same session rules (press choice, pan off on a press, pointer capture, cursor reset). The existing unit and browser tests do not change.
- AD-5 on Google: no click reports during a session, `destroy` ends a session first, a second `stop` does nothing, coordinates rounded to 9 decimals.
- Frozen files changed, as coordinated work of story 5.4, each listed in a "Changed on" entry of the architecture: `createMapAdapter.ts`, `MapView.tsx`, `index.ts`, `features/map-explorer/ExplorerMap.tsx` (label condition only), `vite.config.ts`, `playwright.config.ts`, `package.json`, `package-lock.json`. `STORE_VERSION` stays 4.
- The key is never printed in logs, test output or documents.

**Never:**
- No browser test on Google Maps (epic boundary). No change to any `.feature` file or existing test.
- No Data layer for our own layers: Terra Draw styles it during an edit (trial).
- No replay wrapper to swap a live adapter: `MapView` creates the map again, and the features' `adapter` effects reapply layers, selection, clicks and fits.
- No Google map id, cloud styling, or change of the "Hartă demo" texts.
- Spend at most 15 Google map loads on automated checks; Radu's checks by hand need the rest of the day's 100.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-10 | Key in file | `npm run dev` or `npm run build`, file holds a key | Every map is Google; no "Hartă demo" | — |
| E05-REQ-11 | No key | Empty file | Demo map with label; Google script never requested | — |
| E05-REQ-11 | Script fails | `importLibrary` rejects | Demo map with label; flag set | Warn once in the console |
| E05-REQ-11 | Key rejected | `gm_authFailure` after the map opened | Each open map becomes the demo map with its layers, selection, clicks and label | Open edit session ends |
| E05-REQ-11 | Until reload | Flag set, a new screen opens | Demo map from the start | — |
| E05-REQ-13 | Test build | `npm run test:e2e`, key in file | Build in mode `e2e` has no key; all tests pass | — |
| E05-REQ-12 | Base maps | `satellite`, `street`, `off` | `satellite` (no names), `roadmap`, plain `#44403c` tiles | — |
| E05-REQ-12 | Fit with max zoom | `fitBounds(b, 13)` | Google zoom at most 14 | — |
| E05-REQ-12 | Click | Interactive feature / empty map / second click of a double-click / during a session | Topmost interactive feature / `null` / nothing / nothing | — |
| E05-REQ-15 | No tiles | Tile hosts blocked | Overlays still drawn | — |

</frozen-after-approval>

## Code Map

- `src/map/adapter.ts` -- the contract, unchanged. Zoom levels of MapLibre: Google is +1.
- `src/map/fallback/editSession.ts` -- E03's Terra Draw session over MapLibre. Its SDK-free core (select mode, press choice, rounding, `finish` handling) moves out; the file keeps `startEditSession(map, geometry, callbacks)`, which `createFallbackAdapter.ts` (frozen) and `tests/unit/fallbackAdapter.test.ts` (mock) use.
- `node_modules/terra-draw-maplibre-gl-adapter` -- `getMapEventElement()` is the canvas, `setDraggability(false)` disables `dragPan` (`dragRotate` was off at start), `setCursor('unset')` removes the canvas cursor, `unproject(x, y)` is `map.unproject`. So the generic core reproduces today's calls exactly.
- `node_modules/terra-draw-google-maps-adapter` 1.7.0 -- `{ lib: google.maps, map, isolatedData }`, listens on the pane `div[style*="z-index: 3;"]` (`getMapEventElement()`), renders in `requestAnimationFrame`, projection after `OverlayView.onAdd`. Terra Draw z-indexes are 10 to 50, so our overlays stay below 10.
- `@googlemaps/js-api-loader` 2.1 -- `setOptions({ key, v, language, region })` and `importLibrary('maps')`. `google.maps` is global after the import.
- `src/map/MapView.tsx` -- creates the adapter in an effect; add the demo-map state to its dependencies.
- Label: `ExplorerMap.tsx:116`, `CoverageMap.tsx:68`, `ParcelPreview.tsx:163` read `IS_DEMO_MAP`; texts unchanged.
- Map consumers re-run on a new adapter: `ExplorerMap` (selection, clicks, row fit, overlay), `CoverageMap` (clicks), `EditToolbar` (gets `adapter` as a prop).
- `tests/e2e/smoke.spec.ts:44` and four other specs expect "Hartă demo": they prove E05-REQ-13 once the key is in the file.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `package-lock.json` -- add `@googlemaps/js-api-loader` ^2.1.3 and `terra-draw-google-maps-adapter` ^1.7.0 (done in investigation); add `google.maps` to `tsconfig.json` `types` only if the typecheck needs it.
- [x] `src/map/terraDrawSession.ts` (new) -- `startTerraDrawSession(drawAdapter, geometry, callbacks)`: today's core, with `getMapEventElement()`, `setDraggability(false)`, `unproject` and `setCursor('unset')` of the Terra Draw adapter in place of MapLibre calls.
- [x] `src/map/fallback/editSession.ts` -- builds `TerraDrawMapLibreGLAdapter` and calls the core.
- [x] `src/map/google/googleMaps.ts` (new) -- the failure flag with `subscribe`, `markGoogleMapsFailed`, and `loadGoogleMaps(key)`: sets `window.gm_authFailure`, loads once, marks failed on a rejection.
- [x] `src/map/google/createGoogleAdapter.ts` -- the adapter (see Design Notes); `editSession.ts` there builds `TerraDrawGoogleMapsAdapter` and calls the core.
- [x] `src/map/createMapAdapter.ts` -- key from `import.meta.env.VITE_GOOGLE_MAPS_API_KEY`; choice, catch to fallback, `useIsDemoMap()`. `index.ts` exports the hook in place of `IS_DEMO_MAP`.
- [x] `src/map/MapView.tsx` -- `useIsDemoMap()` in the creation effect's dependencies.
- [x] Three feature files -- `const isDemoMap = useIsDemoMap()` in place of `IS_DEMO_MAP`.
- [x] `vite.config.ts` -- define the key from `google_apy_key_demo` (trimmed, missing = empty); empty in mode `e2e`; nothing in mode `test`, where unit tests stub it. `playwright.config.ts` -- `npm run build -- --mode e2e`.
- [x] `tests/unit/mapChoice.test.ts`, `tests/unit/googleAdapter.test.ts` -- choice and fallback; adapter clicks, edit rules, z order, fit, base maps on a fake `google.maps`.
- [x] `README.md`, `.env.example`, architecture spine (AD-4, deferred row, "Changed on" entry, version 1.10.0) -- describe the file, the Demo Key and the fallback.

**Acceptance Criteria:**
- WHEN `npm run test:e2e` runs with the key in the file, every test shall pass with none skipped.
- WHEN the production build is searched for the key, the `e2e` build shall not contain it and the normal build shall.
- WHILE an edit session is open on Google, the Terra Draw draft shall draw above the parcels.

## Implementation Notes

- `tsconfig.json` gains `google.maps` in `types`: the typecheck failed without it (the loader's types use the global namespace). `@types/google.maps` comes with `@googlemaps/js-api-loader`.
- `src/map/terraDrawSession.ts` imports `terra-draw` under an `eslint-disable-next-line no-restricted-imports`, with the INV-3 reason; `eslint.config.js` does not change.
- `markGoogleMapsFailed` warns once, at the first failure of any kind; `createMapAdapter` also marks Google as failed when the Google adapter itself throws, so the label never hides on a demo map.
- The Google polygons reverse a hole that winds like its outer ring: Google cuts a hole only for a ring of opposite winding, and imported files and Turf differences do not promise one.
- The deferred row "Google base map, map id and styling" is removed from the architecture spine; AD-4 now records the decision.

Verification, 2026-12-17, on the uncommitted tree over `741afdc`:

- `npm run check`: passes; 51 files, 948 unit tests, among them `mapChoice.test.ts` (6) and `googleAdapter.test.ts` (25).
- `npm run test:e2e` with the key in the file: 463 passed, none skipped, none failed (run twice, the second after the readiness fix below).
- Key search by its first 8 characters, not printed: 1 match in `dist/assets/index-*.js` after `npm run build`, 0 after the `e2e` build.
- Smoke on Google in headless Chromium, about 12 Google map loads in all: map screen, coverage map and import preview of `demo-braila-apia.zip` on Google without "Hartă demo"; layers with dashed block outlines and the cyan highlight; a parcel click selects 001, an empty click clears it; the edit draft draws above the parcels and the comparison, a corner drag enables "Salvează", a click during the edit changes nothing; leaving to the clients screen during the edit gives no console error; "Străzi" shows the road map and "Fără" the plain background. A wrong key (rewritten in the script request) and a blocked `maps.googleapis.com` give the demo map with its layers and label, also on the coverage map opened next, and one warning. The first smoke runs used the development server, the last ones a production build with the key in the scratchpad, to spend one load per map.

Owner decision after the review, 2026-12-17: Radu approved ending the edit in the boundary editor when the map is replaced (triage row 1), a change to `features/boundary-editing/` beyond the label. `OpenEdit` in `comparisonStore.ts` keeps the adapter of its session; `BoundaryEditor` in `EditToolbar.tsx` ends an edit whose adapter is no longer the map's, as "Renunță" does, through `useEffectEvent`. On the demo map the adapter never changes during an edit, so its behaviour is unchanged. Checked on Google with the key, on a production build in the scratchpad, 2 map loads: parcel 001 in an edit, then `window.gm_authFailure()` by hand; the label shows, the editor closes, a click on row 002 selects it with the cyan outline, and a new edit opens and cancels on the demo map; no console error.

## Plan Change Log

- 2026-12-17, build: the Google map lives in a `div` of its own, appended to the container and removed by `destroy`, instead of emptying the container and restoring its `style`. Found in the smoke: Strict Mode creates the second map in the same container before the first is destroyed, and emptying the container then removed the second map's DOM, which left a blank map.
- 2026-12-17, build: the shared session selects the parcel at Terra Draw's `ready` event when the map is not ready yet. Found in the smoke: Google's projection exists only after `OverlayView.onAdd`, so an immediate select threw "cannot get projection". MapLibre is ready during `start`, so its calls and their order do not change.

## Review Triage Log

2026-12-17, lens `quick`, one reviewer, 5 findings. Verdicts: 0 high, 1 medium, 1 low patched, 2 rejected (1 low, 1 low), 1 maybe-false deferred.

| # | Finding | Verdict | Route | Evidence / action |
|---|---------|---------|-------|-------------------|
| 1 | A key rejected while an edit is open: the new demo map reports clicks, so a click on another parcel selects it and "Salvează" writes the draft of 001 to it | medium | intent_gap, held for Radu | Confirmed: `BoundaryEditor` saves the global `openEdit` to the selected parcel, and `askBeforeDiscard` checks unsaved forms only; only the adapter's no-click rule kept the selection. Needs the edit to start in the second or two before Google rejects the key. Every fix changes `features/boundary-editing/`, which the story's boundary ("nothing else in a feature changes") excludes, so the code is kept and the choice goes to Radu instead of a revert. |
| 2 | Z-index range of 1000 overflows past 499 features per layer, breaking `LAYER_ORDER` and, past ~2,500, Terra Draw | low | patch | Real for large imports. `LAYER_Z_RANGE` is now 1,000,000; every z stays below 0. |
| 3 | A script that hangs leaves a blank map without the label | low | rejected | The loader rejects when the browser reports the script's error, which a stalled request does at its timeout; a timer would add a guard for an unseen case. |
| 4 | No evidence that a spent quota calls `gm_authFailure` | maybe-false (medium if true) | defer | Google documents the callback for authentication failures only; untested. Entry in `deferred-work.md`. The docs no longer claim it: README, AD-4, the "Cost" line and the comment in `googleMaps.ts` say it is expected but not verified. |
| 5 | `google.maps` types are ambient in all of `src/`, so INV-3 for the global is not enforced by the typecheck | low | rejected | Developer-only, and epic 5 is the last epic; enforcing it needs a lint rule in the frozen `eslint.config.js`. The loader's own types need the global namespace, so a per-file reference would make it global anyway. |

Row 1 resolved, 2026-12-17: Radu chose the fix; the edit ends when the map is replaced (see Implementation Notes). Gates ran again afterwards.

## Design Notes

**Overlays, not the Data layer.** One `google.maps.Polygon` per polygon part. `zIndex = (layerIndex - LAYER_ORDER.length) * 1000 + 2 * featureIndex` keeps `LAYER_ORDER`, keeps feature order within a layer (comparison line: black then white), and stays below Terra Draw. A dashed layer has `strokeOpacity: 0` plus one `Polyline` per ring (z + 1) with a repeated symbol: `path 'M 0,-1.5 0,1.5'`, `scale = strokeWeight = w`, `repeat = 5w px` (`DASH_PATTERN` [3, 2]). The highlight is a stroke-only polygon at z `base + 999`. `setLayer` rebuilds that layer's overlays and redraws its stored selection; a hidden layer has none.

**Clicks.** Overlays of visible interactive layers are `clickable`, all others not. A polygon click reports its feature, a map click reports `null`; both skip `domEvent.detail > 1`. During a session every overlay is non-clickable, so Terra Draw gets the pointer, and nothing is reported. `clickableIcons: false`, so a place icon counts as empty map.

**Map.** `mapTypeId` `satellite` / `roadmap` / `off`, where `off` is a registered `MapType` whose tiles are plain `#44403c` divs. `mapTypeControlOptions.position: TOP_RIGHT`, `tilt: 0`, `language: 'ro'`, `region: 'RO'`, zoom + 1. The adapter resolves right after `new Map`, so no tile wait (E05-REQ-15). `fitBounds` with padding 48; for a `maxZoom`, set `maxZoom + 1` as the map's option, fit, and clear it at the next `idle`. `destroy` ends the session, removes overlays and listeners, empties the container and restores its `style` attribute.

**Shared session, not a copy.** The press choice and drag fixes of story 3.2 are SDK-independent; a copy would drift.

## Verification

**Commands:**
- `npm run check` -- expected: passes; the new unit tests included.
- `npm run test:e2e` -- expected: all pass, none skipped, key in the file.
- `grep -c` of the key's first characters in `dist/` after each build -- expected: found after `npm run build`, absent after the `e2e` build (the key itself is not printed).

**Manual checks (if no CLI):**
- Automated smoke on Google with the key, at most 15 map loads, headless Chromium on the dev build: the three maps without the label, layers and dashed blocks, parcel and empty click, draft above the parcels with a point drag, leave during an edit without a console error. Then a wrong key and a blocked `maps.googleapis.com` give the demo map with its label.
- Radu: the Verification table of the story by hand, and the Vercel deploy.
