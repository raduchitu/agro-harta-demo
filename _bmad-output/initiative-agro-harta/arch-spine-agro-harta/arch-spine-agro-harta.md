---
title: "Agro harta demo: architecture"
template: arch-spine
label: "Architecture Spine"
version: 1.10.0
status: final
created: 2026-12-13
updated: 2026-12-17
sources: [docs/spec/agro-harta-spec.md, _bmad-output/initiative-agro-harta/initiative-agro-harta.md]
---

# Agro harta demo: architecture

The decisions that agents working in parallel must share. Each `AD-n` is a short ADR.
Detail that only one epic needs is left to that epic.

## Context and inherited invariants

- Requirements: the [spec](../../../docs/spec/agro-harta-spec.md). Scope and invariants INV-1 to INV-6: the
  [initiative](../initiative-agro-harta.md).
- There is no backend. The whole application is a static bundle plus `localStorage`.
- Phases 2, 3 and 4 are built at the same time by separate agents. Most rules below exist to keep
  those agents out of each other's files.

## Design paradigm and boundaries

A layered single-page application. Dependencies point one way, and ESLint enforces the important edges.

```mermaid
flowchart TD
  app["app: shell, routes, screen composition"] --> features["features/*: UI per capability"]
  app --> map
  features --> store["store: state, guarded actions, scoped hooks"]
  features --> map["map: MapAdapter, layer builders"]
  features --> ui["components/ui, lib"]
  store --> auth["auth: permission and ownership checks"]
  store --> data["data: seeded mock generator"]
  store --> gis["gis: SHP import, projection, area"]
  map --> domain
  auth --> domain["domain: types and pure rules"]
  data --> auth
  data --> gis
  gis --> domain
```

| Folder | Holds | Must not import |
| --- | --- | --- |
| `domain/` | Types and pure rules | Anything else in `src/` |
| `gis/` | SHP parsing, projection, area, difference | `store`, `features`, `map` |
| `auth/` | Permission and ownership checks | `store`, `features` |
| `data/` | Mock generator | `store`, `features` |
| `store/` | State, guarded actions, scoped hooks | `features`, `map` |
| `map/` | Adapter contract, implementations, layer builders | `store`, `features` |
| `features/x/` | UI for one capability | Another feature, a map SDK, `data`, store internals |
| `app/` | Shell, routes, composition of features into screens | Store internals |

## Invariants and decisions

### AD-1 — One store of flat tables, split into slices [ADOPTED]

- **Binds:** all
- **Prevents:** Two agents storing the same fact twice or editing the same store file.
- **Rule:** Entities live in flat tables keyed by id. Children hold the parent id. Each epic implements actions only in its own slice file. `store/types.ts` declares every slice.
- **Why:** Zustand is enough for one browser tab; a repository layer would wrap nothing.

### AD-2 — Access control sits in the store, for reads and writes [ADOPTED]

- **Binds:** all
- **Prevents:** A screen that hides a button but still leaks or changes another client's data.
- **Rule:** Features read through the scoped hooks exported by `@/store`. Raw state is not exported. Every writing action calls `requirePermission` or `requireParcelAccess` first; both throw `AccessDeniedError`.
- **Exception:** `resetDemoData` checks no permission. It is a demo tool that every demo account may use (Radu, 2026-12-13).
- **Why:** Scenario F asks the reviewer to verify exactly this.

Default permissions, taken from spec §2. An administrator may change them per user.

| Permission | Administrator | Company user | Farmer |
| --- | --- | --- | --- |
| `clients.manage`, `users.manage` | yes | no | no |
| `shp.import` | yes | yes | no |
| `parcels.editBoundary`, `parcels.editRecords` | yes | yes | yes |
| `insurance.edit` | yes | no | no |

Ownership is separate: `User.scope` is `'all'` or a list of companies and farmers.

### AD-3 — Features use one `MapAdapter`; layers are data [ADOPTED]

- **Binds:** E01, E02, E03, E05
- **Prevents:** Map SDK calls spread through features, which would block the later Google Maps switch.
- **Rule:** A feature builds a `PolygonLayer` (features plus resolved styles) and passes it to the adapter. Only `map/fallback/` and `map/google/` import a map SDK. Layer order comes from `LAYER_ORDER`, never from call order.
- **A layer is never removed:** A feature hides its layer by returning it with `visible: false`. An empty list leaves the old layer on the map.
- **A layer is there from the first render:** A feature supplies all its layers from the start, hidden if needed. A layer added during a boundary edit lies above the edit handles.

### AD-4 — Google Maps with a key; MapLibre is the labelled fallback map [ADOPTED]

- **Binds:** E01, E03, E05
- **Prevents:** Work that waits for an API key, and a broken map when Google fails.
- **Rule:** `createMapAdapter` returns the Google adapter when the build has a key and Google has not failed, and the MapLibre adapter otherwise, shown under a visible "Hartă demo" label. `useIsDemoMap()` drives that label.
- **Key:** `vite.config.ts` reads it from the committed `google_apy_key_demo`, trimmed; an empty or missing file means no key. The build in mode `e2e` has none, so the browser tests run on the demo map. It is a Maps Demo Key, committed on purpose: no billing, 100 requests a day per API (story 5.4).
- **Failure:** A script that does not load, or a key that Google rejects (`gm_authFailure`), marks Google as failed until the page reloads. A wrong key does this (verified in story 5.4), and Google reports a restricted key the same way. A spent daily quota is expected to as well, but that is not verified. Each open `MapView` then creates its map again as the demo map, and the features reapply their layers, selection, clicks and fits through their `adapter` effects.
- **Google map:** Our layers are `google.maps.Polygon` overlays, one per polygon part, not the Data layer, because Terra Draw restyles the Data layer during an edit. Their z-indexes keep `LAYER_ORDER` below zero, under Terra Draw's 10 to 50. "Satelit" is imagery without names, "Fără" a registered map type of plain tiles. Google's default controls stay, with the map type switch top right. No map id and no cloud styling.
- **Why:** MapLibre draws vector polygons on the GPU and has a maintained Terra Draw adapter. Leaflet also works, but it draws polygons as SVG by default.

### AD-5 — Terra Draw runs inside an adapter edit session [ADOPTED]

- **Binds:** E03
- **Prevents:** Draft geometry reaching the store before the user saves.
- **Rule:** `adapter.startEdit` returns an `EditSession`. The session owns the draft. Only the `saveBoundary` action writes `geometryModified`. Multi-part parcels are read-only in the editor.
- **Adapter's part:** While a session is open, the adapter reports no click. `destroy` ends an open session before it removes the map, because Terra Draw cannot remove its layers from a map that is gone. A second `stop` does nothing. Story 5.4 follows the same rules.
- **One session for both maps (story 5.4):** `map/terraDrawSession.ts` holds the session, with the press choice and drag fixes of story 3.2. It talks to the map through the Terra Draw adapter only and imports `terra-draw` only. `map/fallback/editSession.ts` and `map/google/editSession.ts` build their Terra Draw adapter and call it.
- **Trial, 2026-12-14 (story 1.7):** It works, on the production build with the fallback map. Each drag of a point gave one new draft, `replace` showed the given shape, and `stop` removed the handles and all Terra Draw layers. The trial code is removed. It did not try adding, removing or moving: stories 3.1 and 3.2 do.
- **Found in the trial:** By default, Terra Draw refuses coordinates with more than 9 decimals, and ours have about 15. The session must round them first; 9 decimals are about 0.1 mm. `addFeatures` does not throw: it returns `valid: false` with a reason, so check the result.
- **Why:** Google deprecated its Drawing Library in August 2025; Terra Draw has adapters for both maps.

### AD-6 — The importer handles projection itself, with a pinned EPSG:3844 definition

- **Binds:** E04, mock data
- **Prevents:** Parcels drawn about 120 m from their true position.
- **Rule:** The importer unzips the files, classifies the `.prj`, and projects with `gis/projection.ts`. It never uses the automatic projection in shpjs. A missing `.prj` means EPSG:3844 plus a visible warning.
- **Why:** An ESRI Stereo 70 `.prj` has no datum shift. Measured on 2026-12-13, trusting it moves parcels by 122 to 125 m. The proj4 string published by epsg.io also has its rotation signs reversed for proj4js, an error of about 38 m. The pinned definition is tested against PROJ 9 results.

| `.prj` content | Result |
| --- | --- |
| Stereo 70, under either datum name | Pinned EPSG:3844 |
| WGS84 geographic | No conversion |
| Another system that proj4 can read | Converted, with an "unverified system" warning |
| Missing | EPSG:3844 assumed, with a warning |
| Unreadable | Import stops with an error |

### AD-7 — Coverage status is calculated, never stored

- **Binds:** E02, E05
- **Prevents:** A stored status that contradicts the policy dates or insured area.
- **Rule:** `coverageStatus(policy, parcelAreaHa, today)` is the only source of `insured`, `uninsured` and `attention`. Users edit the policy, not the status.
- **Why:** The map, table, dashboard and filters must agree after one save (scenario E).

| Policy | Status |
| --- | --- |
| None, or expired | `uninsured` |
| Not started, ends within 30 days, or insures less than 95% of the parcel | `attention` |
| Otherwise | `insured` |

### AD-8 — Derived values are calculated from the geometry in use

- **Binds:** all
- **Prevents:** A stale hectare figure after a boundary edit.
- **Rule:** The geometry in use is `geometryModified ?? geometryOriginal`. `null` means "never edited". Area comes only from `gis/area.ts` and is never stored on a parcel. It is measured in the Stereo 70 plane. A form compares two areas after rounding both to two decimals.
- **Why:** Official Romanian areas use that plane. `@turf/area` measures on a sphere and reads 0.2 to 0.3% lower. The owner approved the change from Turf on 2026-12-13. Declared areas have two decimals: in the real file, 37 of 69 are above the exact calculated area, and none is after rounding.

### AD-9 — Mock data comes from code and is seeded once

- **Binds:** all
- **Prevents:** Hand-edited fixtures, and policies that have all expired by the demo date.
- **Rule:** `generateSeed({ seed, referenceDate })` is pure. The application calls it on first load with today's date. Tests pass a fixed date. "Reset demo data" calls it again.

### AD-10 — Persistence is versioned and disposable

- **Binds:** E01, E04
- **Prevents:** A stale browser state breaking a demo after a type change.
- **Rule:** Only entity tables and the current user id persist. A change to a persisted type raises `STORE_VERSION`, and an older state is replaced by a new seed. An import that exceeds the browser quota must fail with a message and leave the state unchanged.
- **Full storage outside an import:** Other saves do not handle it, and the browser's raw error is accepted for the demo (Radu, 2026-12-15). Only story 4.4 shows a message and restores the earlier data.

### AD-11 — Screens are composed in `app/`, through slots that already exist

- **Binds:** E01 to E04
- **Prevents:** Three agents editing the Map Explorer screen at once.
- **Rule:** Features never import each other. `app/screens/` places each feature's exported component. The Phase 2, 3 and 4 components exist as stubs from Phase 0, so those epics fill files and do not add wiring.
- **Shared rules (story 5.2):** A rule that screens of different features must apply alike lives in `src/lib/parcelFigures.ts`, which E05 owns: the coverage figures, the insured rule (a policy insures part of the parcel today) and the match of the shared filters. The parcel table, the dashboard and the insurance screen use it, so equal filters give equal parcels. It holds nothing that only one screen uses.

### AD-12 — No component library

- **Binds:** all
- **Prevents:** Each parallel agent inventing its own dialog and form field.
- **Rule:** `components/ui/` holds a small set of Tailwind components over native elements (`dialog`, `select`). Story 1.7 completes the set and freezes it.
- **Why:** The demo needs about eight primitives. shadcn/ui would add Radix and generated code for little gain.

### AD-13 — The APIA-style parcel export is the reference import format

- **Binds:** E01 (story 1.7), E04
- **Prevents:** Guessed column names, and questions to the user that the file already answers.
- **Rule:** The importer knows one set of column names, listed below. The seven columns that it uses also count in capital letters (Radu, 2026-12-16). Any other column stays an original attribute. A value it cannot use counts as missing and never stops the import.
- **Location:** The file first, then the physical block that contains the parcel, then the user. County and locality are resolved separately.
- **Text:** The `.cpg` file decides. Without one, UTF-8 is tried first, then Windows-1250.
- **Private data:** The real file is in `private-data/`. Its RO code, names and shapes never appear in code, tests, samples or documents.
- **Why:** Radu supplied a real file on 2026-12-13: 69 parcels in Stereo 70, UTF-8 text without a `.cpg`, declared and calculated areas equal within 0.005 ha.

| Column | Meaning | Used for |
| --- | --- | --- |
| `farm_id` | RO code, `RO` plus at least nine digits (AD-14) | Warning when it differs from the chosen RO identifier. For a client without one, the only valid code of the file is proposed to an administrator, unless another client has it; nothing is stored before the administrator registers it |
| `parcel_nr` | Parcel number | `Parcel.number`; the row number when missing |
| `judet` | County code, for example `DB` | `Parcel.county` |
| `commune` | Commune | `Parcel.locality` |
| `crop_code` | National crop code | `Crop.type`, with the table below. An imported crop is a main crop |
| `year` | Season, the harvest year | `Crop.seasonYear` |
| `area_dec` | Declared hectares | `Crop.cultivatedAreaHa` |
| `siruta`, `bloc_nr` | Locality code and physical block number | Original attributes only: the demo blocks are invented |

| `crop_code` | Crop type | Romanian name |
| --- | --- | --- |
| 101 | `wheat` | Grâu |
| 105 | `barley` | Orz |
| 106 | `twoRowBarley` (new) | Orzoaică |
| 108 | `corn` | Porumb |
| 201 | `sunflower` | Floarea-soarelui |
| 202 | `rapeseed` | Rapiță |
| 451 | `fodder` (new) | Plante de nutreț |
| 970 | `uncultivated` (new) | Teren necultivat |
| 974 | `alfalfa` | Lucernă |

The codes come from that one file. Soybean did not occur in it, so its code is unknown and an import
leaves such a parcel without a crop.

### AD-14 — A client has at most one APIA code, and one rule checks it

- **Binds:** E04, mock data
- **Prevents:** A second code for the same CUI or CNP, and two screens that accept different codes.
- **Meaning:** `RoIdentifier` is the code that APIA assigns in the Registrul unic de identificare. The interface calls it "Cod APIA (RO)". The name in the code stays, because stored data uses it.
- **Cardinality:** A company or a farmer has zero or one code, a code has many imports, and an import has many parcels. Company stands for every client with a CUI, also a PFA, II or IF. One person can therefore hold a code as a farmer and another one through a company.
- **Format:** `RO` plus at least nine digits, in capital letters without outer spaces. One rule in `domain/` corrects and checks it, for the store, both forms and `farm_id`. A code is never derived from a CUI or a CNP.
- **Store:** `addRoIdentifier` refuses a wrong format, a known code and a second code for the same client. `correctRoIdentifier` changes a code only while no import and no parcel uses it.
- **Earlier data:** Browsers may hold clients with two codes. They keep both, with all imports and parcels, and get no third one. Nothing merges or moves them. No persisted type changes, so `STORE_VERSION` stays 4 (AD-10).
- **Why:** Ordinul MADR nr. 102/2024, Art. 4 alin. (3), allocates the code once per CNP or CUI. The order does not mention SHP files: that `farm_id` holds this code comes from the real file, where all 69 rows have one value in this format. The order is silent on succession, merger and duplicates, so the rule limits new codes only.
- **Replaces:** Several codes per client, in the spec before its amendment of 2026-12-16 and in version 1.6.0 of this document. Approved by Radu on 2026-12-16; story 4.7 implements it.

## Consistency conventions

| Concern | Convention |
| --- | --- |
| Language | Code, tickets and scenarios in English. UI text in Romanian, through `t()` only |
| UI strings | `features/<x>/locale.ro.ts`, one i18next namespace per feature |
| Ids | Strings with a type prefix: `parcel-001`, `company-01`. Created by `newId(prefix)` |
| Today | `today()` from `lib/dates.ts`, so that every status uses the same day |
| Dates | ISO `YYYY-MM-DD`; timestamps in ISO UTC. Formatted as `ro-RO` in the UI only |
| Geometry | GeoJSON, WGS84, `[longitude, latitude]`. Stereo 70 exists only inside `gis/` and `scripts/` |
| Area | Hectares, as unrounded numbers. Rounded to two decimals in the UI |
| Errors | Typed error classes. Actions throw; the calling component shows the message |
| Unfinished code | `TODO(<epic>.<story>)`. A stubbed action throws `NotImplementedError` with the story id |
| Demo data | Names carry the "(demo)" suffix and the shell shows a permanent "Date demonstrative" label |

### File ownership

An epic changes only the files in its row. Folders are under `src/` unless stated.

| Epic | Owns |
| --- | --- |
| E01, Phase 1 | Everything in `src/` that no other row names. Frozen, see below |
| E02, Phase 2 | `features/parcel-details/`, `features/insurance/`, `store/slices/records.ts`, `store/slices/insurance.ts`, `map/layers/insurance.ts`, `map/layers/cropStyle.ts`, `map/layers/parcels.ts` |
| E03, Phase 3 | `features/boundary-editing/`, `store/slices/geometry.ts`, `gis/areaDiff.ts`, `map/fallback/editSession.ts`, `map/layers/comparison.ts` |
| E04, Phase 4 | `features/clients/` with `ClientTree.tsx`, `features/shp-import/`, `store/slices/clients.ts`, `store/slices/imports.ts`, `gis/shpImport.ts`, `scripts/generate-sample-shp.ts`, `scripts/shapefile.ts`, `public/samples/` |
| E05, Phase 5 | `features/dashboard/`, `features/insurance/`, `lib/export.ts`, `lib/parcelFigures.ts`, `map/google/` |

- Each epic also owns its tests and removes `@pending` from the scenarios it completes.
- `features/boundary-editing/` is an addition to the suggested layout. It gives Phase 3 a folder of its own.
- **Existing tests:** A story may update an existing test, and the test helper it uses, only where its own requirement changes the expected result. It lists each change in its plan. Known cases: stories 2.1, 2.2, 2.5 and 4.3.
- New steps and helpers of an epic go in new files.

**Frozen on 2026-12-14 (story 1.7).** Epics 2, 3 and 4 do not change the files below. A change needs a
coordinated story that lands before the parallel work continues. Epic 5 starts after them, so its
stories may change a frozen file as coordinated work, for example `ParcelTable.tsx` in story 5.3 and
`createMapAdapter.ts` in story 5.4.

**Changed on 2026-12-15 (story 1.9),** before epics 2, 3 and 4 start. The files below stay frozen.

- **Unsaved input:** Each parcel form calls `useUnsavedForm(form, unsaved)` from `@/store`. The store
  tracks the forms one by one and holds back an action that would discard their input. It is never
  stored in the browser (AD-10).
- **Who asks:** `setClientFilter` and `setLayerVisible` ask by themselves. `selectParcel`,
  `selectBlock` and `switchUser` do not: a caller wraps its whole action in `askBeforeDiscard`.
- **One question:** `app/UnsavedDialog.tsx` in the shell serves unsaved input and the boundary edit.
  React Router supports one blocker, so no other file calls `useBlocker`.

**Changed on 2026-12-15 (story 2.7),** before epics 3 and 4 start. The files below stay frozen.

- **Two crops per season:** `Crop` has a required `kind`, `'main'` or `'second'`. A parcel has at most
  one crop of each kind per season, and a second crop needs no main crop.
- **Current crop:** `currentCrop` in `domain/parcel.ts` returns the second crop of the latest season,
  or its main crop. No other code chooses the current crop.
- **Demo data and import:** Every demo crop is a main crop. `ImportParcel` has no `kind`; story 4.4
  stores an imported crop as a main crop.
- **Stored data:** `STORE_VERSION` is 3, so each browser gets new demo data once (AD-10).

**Changed on 2026-12-16 (story 4.1).** Epics 2 and 3 are done, so no parallel work is affected. The
files below stay frozen.

- **Farmers have a CNP:** `Farmer` has a required `cnp`, as `Company` has a `taxId`. It is unique and
  its format is not checked. The demo farmers have `DEMO-1001` to `DEMO-1003`; no other demo value changed.
- **Stored data:** `STORE_VERSION` is 4, so each browser gets new demo data once (AD-10).

**Approved on 2026-12-16 for story 4.7,** not built yet. Epics 2 and 3 are done, so no parallel work is
affected. The files below stay frozen afterwards.

- **One APIA code per client (AD-14):** `domain/` gets a new file for the rule of a code, `lib/errors.ts`
  new reasons for a refusal, and `store/types.ts` the action `correctRoIdentifier`. The approval for
  `store/types.ts` covers this action only.
- **Demo data:** In `data/generateSeed.ts`, RO900000001 takes over the four parcels and the import of
  RO900000002, which goes away. No other demo value changes.
- **Texts:** `features/map-explorer/locale.ro.ts`, and `features/parcel-details/locale.ro.ts` of epic 2.
- **Stored data:** `STORE_VERSION` stays 4. A browser shows the new demo data after a reset only.

**Changed on 2026-12-17 (story 5.2),** as coordinated work of epic 5. The files below stay frozen.

- **Shared filters:** `ParcelFilters` holds one county, crop and provider filter for the parcel table,
  the dashboard and the insurance screen, with the search and the three statuses of the table and the
  insured-or-uninsured filter of the insurance screen beside them. They stay when the map screen
  closes; an account switch and a reset clear them. They are not stored in the browser (AD-10).
- **Provider:** `ParcelSummary.provider` is the provider of the parcel's policy, in force or expired.
- **Opening a tab:** `ParcelPanel` takes an optional first tab. The details screen opens "Asigurare"
  only when the navigation from the insurance table asks for it, and "General" otherwise.
- **Texts:** `features/map-explorer/locale.ro.ts` gains the provider filter texts "Asigurător" and
  "Toți asigurătorii".
- **Stored data:** `STORE_VERSION` stays 4.

**Changed on 2026-12-17 (story 5.4),** as coordinated work of epic 5. The files below stay frozen.

- **Map choice:** `createMapAdapter.ts` chooses Google or the demo map (AD-4) and exports `useIsDemoMap()`,
  which replaces the constant `IS_DEMO_MAP` in `index.ts`. `MapView.tsx` creates its map again when the
  hook changes. The map screen, the coverage map and the import preview show "Hartă demo" by the hook;
  `features/map-explorer/ExplorerMap.tsx` changes only there.
- **Shared edit session:** `map/terraDrawSession.ts` is new, and `map/fallback/editSession.ts` of epic 3
  calls it (AD-5). It is the one file outside `map/fallback/` and `map/google/` that imports `terra-draw`.
- **Build:** `vite.config.ts` defines `VITE_GOOGLE_MAPS_API_KEY` from `google_apy_key_demo`, empty in mode
  `e2e`. `playwright.config.ts` builds in that mode. `tsconfig.json` adds the `google.maps` types.
- **An edit ends with its map:** `features/boundary-editing/` of epic 3 ends an open edit when the map is
  created again after Google failed, because the new map has no session and would report clicks (AD-5).
  Approved by Radu after the review.
- **Packages:** `@googlemaps/js-api-loader` 2.1 and `terra-draw-google-maps-adapter` 1.7 in `package.json`
  and its lock file. Only `map/google/` imports them or the `google` global (INV-3).
- **Stored data:** `STORE_VERSION` stays 4.

**Changed on 2026-12-17 (story 5.3),** as coordinated work of epic 5. The files below stay frozen.

- **Export button:** `ParcelFilterBar` takes optional `children` at the end of its bar. `ParcelTable`
  puts "Exportă în Excel" there; it exports the rows in the table's sort order and is disabled while
  the table shows no row. The file comes from `lib/export.ts` of epic 5.
- **Texts:** `lib/locale.ro.ts` (`common`) gains `export.action` "Exportă în Excel" and `export.label`
  "Date demonstrative — exportat la {{date}}". Nothing else in it changes.
- **Stored data:** `STORE_VERSION` stays 4.

| Folder | Frozen |
| --- | --- |
| `src/` | `main.tsx`, `index.css`, `app/`, `auth/`, `components/ui/`, `data/`, `domain/`, `features/map-explorer/` |
| `src/gis/` | `area.ts`, `projection.ts` |
| `src/lib/` | `dates.ts`, `errors.ts`, `format.ts`, `ids.ts`, `locale.ro.ts`, `paths.ts` |
| `src/map/` | `adapter.ts`, `bounds.ts`, `createMapAdapter.ts`, `index.ts`, `MapView.tsx`, `fallback/createFallbackAdapter.ts`, `layers/highlight.ts`, `layers/legend.ts`, `layers/order.ts`, `layers/physicalBlocks.ts` |
| `src/store/` | `createAppStore.ts`, `guards.ts`, `hooks.ts`, `index.ts`, `parcelSummary.ts`, `scope.ts`, `types.ts`, `slices/session.ts`, `slices/ui.ts` |
| `tests/e2e/` | `support/map.ts`, `steps/common.steps.ts`, except for the rule on existing tests above |
| Repository root | `package.json`, `package-lock.json` and the configuration files |

## Stack

Versions read from the npm registry on 2026-12-13. `package-lock.json` is the exact record.

| Name | Version | Note |
| --- | --- | --- |
| Node | 22.22 or later | Required by React Router 8 |
| TypeScript | 6.0 | Version 7 is current, but typescript-eslint 8 supports versions below 6.1 only |
| Vite, React | 8.4, 19.3 | |
| React Router | 8.5 | |
| Zustand | 5.1 | |
| TanStack Table | 9.3 | Version 9 changed its API; do not copy version 8 examples |
| MapLibre GL | 6.22 | |
| Terra Draw, MapLibre adapter | 1.40, 1.5 | Installed in Phase 0, first used by story 3.1 |
| Google Maps loader, Terra Draw Google adapter | 2.1, 1.7 | Story 5.4 |
| shpjs, proj4, fflate | 6.2, 2.23, 0.8 | |
| Turf | 7.5 | Single packages (`@turf/difference`), not the bundle. Not used for area (AD-8) |
| SheetJS | 0.20.3 | From `cdn.sheetjs.com`. The npm package stopped at 0.18.5, which has known vulnerabilities |
| Recharts | 3.11 | |
| Tailwind CSS | 4.3 | |
| i18next, react-i18next | 27.2, 18.0 | Handles the three Romanian plural forms |
| Vitest, Playwright, playwright-bdd | 5.1, 1.66, 9.2 | playwright-bdd runs the `.feature` files |

## Structural seed and operations

- **Environment:** local only. `npm run dev` for work, `npm run build && npm run preview` for a demo. The result is a static bundle, so a static host stays possible.
- **Network:** base-map tiles need the internet. Parcels and blocks still draw without it.
- **Cost:** none. The Google Maps Demo Key has no billing; past 100 requests a day Google pauses it. The maps are expected to fall back to the demo map then, but that case is not verified.
- **Scenarios:** an unfinished scenario carries `@pending` and is reported as skipped. `@fixme` is not used, because playwright-bdd then leaves the file out of the report.
- **Gate:** `npm run check` runs lint, typecheck, unit tests and build. `npm run test:e2e` runs the browser tests.
- **Telemetry:** none.

```mermaid
erDiagram
  HOLDING |o--o{ COMPANY : groups
  COMPANY ||--o| RO_IDENTIFIER : "has at most one"
  FARMER ||--o| RO_IDENTIFIER : "has at most one"
  RO_IDENTIFIER ||--o{ SHP_IMPORT : receives
  SHP_IMPORT ||--o{ PARCEL : creates
  PARCEL ||--o{ CROP : "main and second per season"
  PARCEL ||--o{ TREATMENT : has
  PARCEL ||--o{ OBSERVATION : has
  PARCEL ||--o| INSURANCE_POLICY : "covered by"
  USER }o--o{ COMPANY : "scoped to"
  USER }o--o{ FARMER : "scoped to"
  PHYSICAL_BLOCK
```

A parcel reaches its owner through its RO identifier. It stores no second owner field. Physical
blocks relate to parcels by position only.

## Capability map

| Epic | Main location | Governed by |
| --- | --- | --- |
| E01 Map explorer | `app/`, `features/map-explorer/`, `map/` | AD-1 to AD-4, AD-11, AD-12 |
| E02 Parcel records | `features/parcel-details/`, `features/insurance/` | AD-2, AD-7, AD-8 |
| E03 Boundary editing | `features/boundary-editing/`, `map/fallback/editSession.ts` | AD-2, AD-5, AD-8 |
| E04 Clients and import | `features/clients/`, `features/shp-import/`, `gis/` | AD-2, AD-6, AD-10, AD-13, AD-14 |
| E05 Analytics and polish | `features/dashboard/`, `lib/export.ts`, `map/google/` | AD-3, AD-4, AD-7 |

## Explicitly deferred decisions

| Decision | Owner | Revisit when |
| --- | --- | --- |
| Editing multi-part parcels and parcels with holes | E03 | Real files contain them |
| Moving persistence to IndexedDB | E04, story 4.4 | A real import exceeds the `localStorage` quota |
| Other column names, and crop codes missing from AD-13 | E04 | A second real file uses them |
| Correcting an APIA code that has imports, and merging two codes of one client | E04 | Radu asks; see `deferred-work.md` |
| Terms of the Esri and OpenStreetMap tiles | Radu | The demo leaves the local machine |
| English UI strings | None | The owner asks |

## Open questions

- None. The real parcel file arrived on 2026-12-13 (AD-13).
