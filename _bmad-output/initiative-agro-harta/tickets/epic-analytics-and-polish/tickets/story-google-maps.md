---
id: 4
type: story
title: "The map runs on Google Maps when a key exists"
parent: epic-analytics-and-polish
covers: ["E05-REQ-10", "E05-REQ-11", "E05-REQ-12", "E05-REQ-13", "E05-REQ-15"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/map/adapter.ts", "src/map/createMapAdapter.ts", "src/map/MapView.tsx", "src/map/google/createGoogleAdapter.ts", "src/map/fallback/createFallbackAdapter.ts", "src/map/fallback/editSession.ts", "src/features/map-explorer/ExplorerMap.tsx", "src/features/insurance/CoverageMap.tsx", "src/features/shp-import/ParcelPreview.tsx", "playwright.config.ts", "vite.config.ts"]
after: [6]
refined: true
hitl: true
risk: high
---

# The map runs on Google Maps when a key exists

## Description

With the key in `google_apy_key_demo`, every map of the application runs on Google Maps through the same map contract: the map screen, the coverage map of the insurance screen and the import preview. Without a key, or when Google fails or rejects the key, the labelled demo map stays, and the browser tests always run on it.

Radu does two parts by hand: he checks scenarios B, D and E and the other maps on Google Maps, and he checks the deployed demo on Vercel after his deploy.

**Story 5.4.** Scenario steps made possible: none; the suite keeps running on the demo map.

## Requirements

Choosing the map:

- **E05-REQ-10 — Key from the file:** WHERE `google_apy_key_demo` holds a key, the build shall give that key to the application.
- **E05-REQ-10 — Google with a key:** WHERE the application has a key, the application shall show every map on Google Maps.
- **E05-REQ-10 — No demo label:** WHILE a map runs on Google Maps, the application shall hide the "Hartă demo" label of that map.
- **E05-REQ-11 — No key:** IF the application has no key, THEN the application shall show every map as the labelled demo map.
- **E05-REQ-11 — Script fails:** IF the Google Maps script fails to load, THEN the application shall show the labelled demo map.
- **E05-REQ-11 — Key rejected:** IF Google rejects the key, THEN the application shall replace each open Google map with the labelled demo map and its layers.
- **E05-REQ-11 — Until reload:** IF Google failed or rejected the key, THEN the application shall create each later map as the labelled demo map until the page reloads.
- **E05-REQ-13 — Tests without a key:** The browser test build shall use no key, even when `google_apy_key_demo` holds one.

The Google base maps and controls:

- **E05-REQ-12 — Satellite:** WHEN the user chooses "Satelit", the Google map shall show satellite imagery without road or place names.
- **E05-REQ-12 — Streets:** WHEN the user chooses "Străzi", the Google map shall show the Google road map.
- **E05-REQ-12 — Off:** WHEN the user chooses "Fără", the Google map shall show its layers on a plain background without imagery.
- **E05-REQ-12 — Default controls:** The Google map shall show the default Google controls.
- **E05-REQ-12 — Switch on the right:** The Google map shall place the Google map type switch in its top-right corner.

The layers and clicks:

- **E05-REQ-12 — Layer style:** The Google map shall draw each feature with the fill, fill opacity, outline colour and outline width of its layer style.
- **E05-REQ-12 — Dashed outline:** The Google map shall draw the outline of a dashed layer, such as the physical blocks, as a dashed line.
- **E05-REQ-12 — Layer order:** The Google map shall stack its layers in the layer order of the map contract.
- **E05-REQ-12 — Selection:** WHEN a screen selects a feature, the Google map shall outline it with the highlight style of its layer.
- **E05-REQ-12 — Feature click:** WHEN the user clicks an interactive feature, the Google map shall report the topmost interactive feature under the click.
- **E05-REQ-12 — Empty click:** WHEN the user clicks the map outside every interactive feature, the Google map shall report an empty click.
- **E05-REQ-12 — Fit:** WHEN a screen fits bounds, the Google map shall show the whole bounds, no closer than the maximum zoom counted as on the demo map.

The boundary edit (AD-5):

- **E05-REQ-12 — Edit tools:** WHILE an edit session is open, the Google map shall let the user move, add and remove boundary points.
- **E05-REQ-12 — Move and reset:** WHILE an edit session is open, the Google map shall let the user move the parcel and reset its boundary.
- **E05-REQ-12 — No clicks during an edit:** WHILE an edit session is open, the Google map shall report no click.
- **E05-REQ-12 — Leave during an edit:** WHEN the user leaves a screen during an edit, the Google map shall end the session before it removes the map.

Without tiles:

- **E05-REQ-15 — Work without tiles:** WHILE the Google tile servers are unreachable, the Google map shall still draw the parcels and the blocks.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only): only `map/google/` imports the Google SDK. The screens use the map contract, which does not change.
- Must not change: the behaviour of the demo map; the layers, legends, clicks and fits of each screen; the stored data (`STORE_VERSION` stays 4).
- Frozen files: the map choice, the map view, the build or test configuration, `package.json` and its lock file are frozen; the architecture document names this story as coordinated work on them. The plan lists each frozen file before the build changes it.
- Feature files: the condition of the "Hartă demo" label changes in the map screen, the coverage map and the import preview, by the decision of 2026-12-17 that narrows E05-REQ-12. Nothing else in a feature changes.
- Existing tests: none changes. They run on the demo map, so their "Hartă demo" checks stay valid.

## Verification

With the Maps Demo Key in `google_apy_key_demo`, as the administrator unless stated. The key allows 100 requests a day per API, so plan the checks by hand over one or two days.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-10 | `npm run dev`, open the map screen, the insurance screen and the preview of an import of `demo-braila-apia.zip` | Three Google maps; no "Hartă demo" label | By hand |
| E05-REQ-10, deployed | After Radu's deploy, open https://agro-harta-demo.vercel.app and the same three maps | Three Google maps; no "Hartă demo" label | By hand, Radu |
| E05-REQ-11, no key | Empty `google_apy_key_demo`, `npm run dev` | Every map is the demo map with "Hartă demo" | By hand, unit |
| E05-REQ-11, script fails | Block `maps.googleapis.com` in the browser, reload | The demo map with "Hartă demo" | By hand, unit |
| E05-REQ-11, key rejected | A wrong value in `google_apy_key_demo`, `npm run dev`, open the map screen | Google rejects the key; the map screen turns into the demo map with its layers and "Hartă demo" | By hand |
| E05-REQ-11, until reload | After the rejected key, open the insurance screen | The coverage map is the demo map from the start | By hand |
| E05-REQ-13 | `npm run test:e2e` with the key in the file | All tests pass, none skipped; every map is the demo map | E2E |
| E05-REQ-12, base maps | Choose "Satelit", "Străzi", "Fără" | Imagery without names; the road map; the layers on a plain background | By hand |
| E05-REQ-12, controls | Map screen; start an edit of parcel 001 | Google's controls, its map type switch top-right; the parcel count, the edit toolbar and the legend stay uncovered | By hand |
| E05-REQ-12, layers | Turn on parcels, blocks and insurance coverage | Crop colours, coverage colours and dashed block outlines, as on the demo map; the legend matches | By hand |
| E05-REQ-12, clicks | Click parcel 001, then empty map | Parcel 001 selected and outlined, then no selection | By hand |
| E05-REQ-12, scenario B | Edit parcel 001: move a point outwards, compare, save, reload | Both boundaries in their styles, the three areas, the edit kept after the reload | By hand |
| E05-REQ-12, edit tools | Add and remove a point; move the parcel; reset the boundary | Each works as on the demo map | By hand |
| E05-REQ-12, clicks during an edit | Click parcel 002 during the edit of parcel 001 | Nothing happens; the edit stays on 001 | By hand |
| E05-REQ-12, leave during an edit | Open the clients screen during an edit and confirm, then return to the map | No error in the browser console; the map and its layers work | By hand |
| E05-REQ-12, scenario D | Blocks layer only, click IL-0001, then the parcels layer | The block details of IL-0001, Amara, Ialomița; then its parcels | By hand |
| E05-REQ-12, scenario E | Coverage layer, select an uninsured parcel, add a policy | Coverage colours and legend; the parcel turns insured | By hand |
| E05-REQ-12, coverage map | Insurance screen, set county Ilfov, click parcel 001 | The map fits Ilfov; the click opens "Asigurare" of 001 | By hand |
| E05-REQ-12, fit | Choose the client of parcel 001 in the client tree | The map fits its parcels as the demo map does | By hand |
| E05-REQ-15 | Block the Google tile addresses in the browser | Parcels and blocks on an empty background | By hand; E2E on the demo map, existing test |

Verify: With the key, run scenarios B, D and E by hand on Google Maps; then run `npm run test:e2e` with the key still in the file.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements, Boundaries and Notes
- spec — docs/spec/agro-harta-spec.md, sections 4.1 and 6.1, and section 10, scenarios B, D and E
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-4, AD-5, AD-11, File ownership, Explicitly deferred decisions
- story — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-coverage-map-and-distribution.md, the coverage map

## Notes

- Decision: 2026-12-17, owner — build it. The key in `google_apy_key_demo` loaded Google Maps without an error on 2026-12-17; see the epic Notes.
- Decision: 2026-12-17, owner — the key stays in the committed `google_apy_key_demo`, and the build reads it from there, so every clone gets Google Maps. An empty file means no key. `.env.example` and the README describe the file instead of `VITE_GOOGLE_MAPS_API_KEY` in `.env.local`.
- Decision: 2026-12-17, owner — the key is a Maps Demo Key, committed on purpose and not restricted. It has no billing, and it allows 100 requests a day to each supported API; past that, Google pauses it until the next day (Google's Demo Key page).
- Decision: 2026-12-17, owner — the demo is also deployed at https://agro-harta-demo.vercel.app, and its build reads the same committed key.
- Decision: 2026-12-17, owner — a rejected key (wrong, restricted or over quota) also switches to the labelled demo map, for every map until the page reloads (E05-REQ-11). Then the label must follow the map in use, so the label condition changes in three features; this narrows E05-REQ-12, as the epic Notes record.
- Decision: 2026-12-17, owner — "Satelit" on Google is imagery without road or place names, as on the demo map.
- Decision: 2026-12-17, owner — the Google map keeps Google's default controls, with its map type switch moved to the top-right corner, beside full screen. The top-left corner holds the parcel count and the edit toolbar.
- Decision: 2026-12-17, owner — Radu approved the story.
- Once the 100 requests of a day are spent, by checks, the Vercel demo or anyone with the key, every map shows the labelled demo map until the next day, by E05-REQ-11. The development server opens each map twice, so it spends two.
- Trial, 2026-12-17: the Demo Key carries the story. A throwaway page on `localhost`, in headless Chromium, drew satellite imagery, a `Polygon` overlay and a Data layer polygon; a click on each reached its listener. Terra Draw 1.40.0 with `terra-draw-google-maps-adapter` 1.7.0 added a polygon, selected it and moved a corner by a mouse drag. No key error, no console error. The page is deleted. Google's Demo Key page does not list polygons or the Data layer, so this trial is the evidence.
- Found in the trial, for the build: once Terra Draw started, a Data layer polygon of the page took Terra Draw's style, so the adapter cannot draw its own layers with the Data layer during an edit. The edit points show as Google's red pins until they get a style. Terra Draw refuses a feature id that is not a UUID, as on the demo map. The view also shifted by about 60 pixels during the drag; the cause was not checked.
- Google's own map type switch and the "Hartă de bază" selector both change the Google picture; the selector does not follow a choice made in Google's switch. Street View shows no layers. Both follow from the decision on the controls.
- The map contract counts zoom levels as the demo map does, with 512-pixel tiles; Google Maps counts one more (`adapter.ts`).
- The adapter follows AD-5: no clicks during an edit, `destroy` ends an open session. It needs `@googlemaps/js-api-loader` and `terra-draw-google-maps-adapter` in the frozen `package.json`, as coordinated work. Terra Draw refuses coordinates with more than 9 decimals (AD-5, trial of 2026-12-14).
- The build updates AD-4, whose title still says the Google adapter is a stub, and the row "Google base map, map id and styling" of the deferred decisions. It adds a "Changed on" entry for the frozen files it changes.
- Risk high: a second map SDK under the edit session of epic 3, checked by hand only. Check beyond the criteria: open and leave the map screen five times on Google, then edit parcel 001; one set of edit handles shows and the console has no error.
