---
title: 'Users see coverage on a map and drill into its distribution'
type: feature
ticket: '6'
created: '2026-12-17'
status: done
baseline_revision: 'a850bacbb11dd1d177774dd0be79fad82f37ba6d'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-coverage-map-and-distribution.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - src/features/insurance/InsurancePage.tsx
  - src/features/insurance/useInsuranceLayers.ts
  - src/map/layers/insurance.ts
  - src/map/MapView.tsx
  - src/features/shp-import/ParcelPreview.tsx
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-04, E05-REQ-24, E05-REQ-25, E05-REQ-26, E05-REQ-06, INV-1, INV-3

**Problem:** The insurance screen of story 5.2 has filters, figures and a table, but no coverage map and no distribution, so a user cannot see where the uninsured land lies or drill from a client or crop into its parcels.

**Approach:** On the insurance screen, between the figures and the table, add a satellite-only coverage map of the table's parcels with a three-status legend, and two bar charts (per company/farmer, per current crop) of insured and uninsured hectares. All come from the same rows as the table. A bar click sets the client choice or the crop filter; a parcel click opens its "Asigurare" tab, as a table row does.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): the map and the bars come from the rows of the table, which come from `useParcelSummaries`, `useFilteredParcels` and `useScopedData`; nothing reads unscoped data.
- INV-3 (adapter only): the map goes through `MapView` and the adapter, with `insuranceLayer` from `@/map`.
- The ticket's requirements, Notes and Verification table are binding. UI text through `t()`, in Romanian, in `features/insurance/locale.ro.ts`.
- Insured part of a bar = sum of `insuredAreaHa`; uninsured part = sum of `areaHa - insuredAreaHa`, as `coverageFigures` does. So each chart adds up to the insured and uninsured figures.
- Client bars group by the owner's id (from the parcel's RO identifier), never by name; only companies and farmers own parcels, so holdings get no bar.
- A client bar click calls `setClientFilter({ kind, id })`, as the tree does; a crop bar click sets only `crop` through `setParcelFilters`. The "Fără cultură" bar is not a button and changes nothing.
- The map fits the filtered parcels at each change of the rows (each filter change, a bar click included). A map click on empty land does nothing.
- Unchanged: the coverage layer and base map choice of the map screen; the filters, six figures, table and empty state of story 5.2; the dashboard. The page keeps one `dl` in `main` (the six figures), because `expectFigures` reads every `term` and `definition` there.

**Never:**
- No change to a frozen file (`src/map/*` frozen list, `components/ui/`, `features/map-explorer/`, `store/`, `tests/e2e/support/map.ts`). If one turns out to be needed, stop and ask Radu.
- No import of `features/map-explorer/` or `features/dashboard/` (AD-11): no `ExplorerMap`, `MapLegend` or `BarChart`.
- No base map choice, layer toggle or selection highlight on the coverage map. No "Fără cultură" crop filter value.
- No export (story 5.3), no Google adapter (story 5.4).
- Existing tests do not change.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list of cases. Edge cases beyond it:

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-25 | Equal hectares as shown | Two bars whose totals round to the same 0,01 ha | Listed by name (Romanian collation) | No error expected |
| E05-REQ-25 | Two farmers with one name | Two owners with the same name, different ids | Two bars | No error expected |
| E05-REQ-25 | Parcel at "attention", partly insured | `areaHa` 10, `insuredAreaHa` 4 | Adds 4 to green, 6 to red | No error expected |
| E05-REQ-26 | APIA code chosen in the tree | Client choice is an RO identifier | One client bar, its owner; a click chooses the owner | No error expected |
| E05-REQ-24 | Filter change gives the same bounds | Insured filter set and cleared again | The map fits again | No error expected |

</frozen-after-approval>

## Code Map

- `src/features/insurance/InsurancePage.tsx` -- `rows` (memo over `summaries`, `clientParcels`, `filters`, `policies`) is the single source; `openPolicy(parcelId)` is the row-click action to reuse for a map click; the empty-state branch already hides everything when `rows` is empty. New sections go between the `dl` and `InsuranceTable`.
- `src/features/insurance/insuranceFigures.ts` -- `compareText` (ro collator, numeric) for ties; keep the six-figure and client-list functions unchanged.
- `src/map` (frozen; import only): `MapView` (`baseMap`, `layers`, `bounds`, `fitTrigger`, `label`, `onReady`), `insuranceLayer(parcels, statusOf, visible)` (id `'insurance'`, interactive, legend of three statuses), `boundsOf(geometries)`, `IS_DEMO_MAP`, `legendEntries(layers)`. `adapter.onClick(handler)` reports `{ layerId, featureId }` or `null` and returns "unsubscribe".
- `src/map/layers/insurance.ts` -- `coverageStyle(status).fill` gives the green and red for the bars (the dashboard imports it the same way). `effectiveGeometry` in `@/domain/parcel` for bounds.
- `src/features/shp-import/ParcelPreview.tsx` `PreviewMap` -- the pattern: `MapView baseMap="satellite"` in a relative `h-80` box, with the `IS_DEMO_MAP` label ("Hartă demo", hint) top left.
- `src/features/map-explorer/ExplorerMap.tsx` l.80-100 -- the `onClick` pattern: `onReady={setAdapter}` into state, then an effect returning `adapter?.onClick(...)`.
- `src/features/map-explorer/MapLegend.tsx` -- the legend look (svg swatch on `bg-stone-700`); copy the idea, not the import.
- Store actions: `setClientFilter(filter)` (asks before discard by itself), `setParcelFilters(partial)`.
- `ScopedData.parcels` (`roIdentifierId`) and `roIdentifiers` (`owner: { kind: 'company' | 'farmer', id }`) give the owner id; `ParcelSummary.owner` is the name only.
- Tests: `tests/e2e/support/insurance.ts` (`openInsurance`, `filter`, `insuranceRows`, `expectFigures`); `support/map.ts` (`stubTiles`, `TILES`, `SEED`, `parcelGeometry`, `client`, `switchAccount`, `drawnOnMap`, `fitTo`, `parcels`) is frozen and bound to the map screen's region, so the coverage map needs its own helpers; `support/boundary.ts` `openMapWith(page, userId, change)` stores changed data before load; `support/colours.ts` `blendedColour`. Unit pattern: `tests/unit/insuranceFigures.test.ts` (`generateSeed({ referenceDate })`, `summarizeParcel`).

## Tasks & Acceptance

**Execution:**
- [x] `src/features/insurance/coverageDistribution.ts` (new, pure) -- `clientBars(summaries, { parcels, roIdentifiers })` and `cropBars(summaries, cropName, noCropName)` returning `{ value, name, insuredHa, uninsuredHa }[]`, sorted by total (rounded to 0,01 ha) largest first, ties by `compareText`, "Fără cultură" (`value: null`) last. -- E05-REQ-25.
- [x] `src/features/insurance/CoverageMap.tsx` (new) -- `MapView` on satellite with one `insuranceLayer` of the rows' parcels (statuses from the rows), `bounds` from their geometries, `fitTrigger` = the rows array; onClick on `'insurance'` calls `onOpen(featureId)`, `null` does nothing; the three-status legend from the layer's `legend`; the demo label. Region label "Harta acoperirii". -- E05-REQ-24, INV-3.
- [x] `src/features/insurance/DistributionChart.tsx` (new) -- a titled `ul` of bars; each clickable bar is a `button` holding name, a green and a red segment (widths relative to the largest total) and the text "{insured} ha asigurat, {uninsured} ha neasigurat"; the no-crop bar is the same row without a button. No `dl`. -- E05-REQ-25, 26.
- [x] `src/features/insurance/InsurancePage.tsx`, `locale.ro.ts` -- render the map and the two charts in the non-empty branch, from `rows`; client bar → `setClientFilter`, crop bar → `setParcelFilters({ crop })`; new texts (map label, legend title, demo label and hint, chart titles, bar text, "Fără cultură"). -- E05-REQ-04, 06, 24 to 26.
- [x] `tests/unit/coverageDistribution.test.ts` (new) -- the Unit rows of the Verification table (7 client bars and 7 crop bars with first and last, sums equal `coverageFigures` for no filter / Călărași / Lucernă / AgroProtect (demo), Rapiță before Soia for Agro Farm, "Fără cultură" last) and the matrix rows above. -- E05-REQ-25.
- [x] `tests/e2e/support/coverageMap.ts` (new) -- the coverage map locator; fitted-view math (Mercator, 48 px padding) for this map; the outline extent and coverage colours of its settled image. -- frozen `support/map.ts` is bound to the map screen.
- [x] `tests/e2e/coverage-distribution.spec.ts` (new) -- every E2E row of the Verification table, including the three roles, the "Fără cultură" bar on stored data without a crop, and the map screen's coverage layer ignoring the county filter; plus the ticket's "Verify" walk (company bar → map parcel → policy). -- browser proof.
- [x] `README.md` -- describe the coverage map and the distribution on the insurance screen, and the new test file. -- project rule.

**Acceptance Criteria:**
- E05-REQ-04: WHEN the user changes any filter, the map, both charts, the figures and the table of the insurance screen shall all use the same parcels.
- E05-REQ-06: IF no parcel matches the filters, THEN the insurance screen shall show its empty state and neither the map nor a chart.
- INV-1: WHILE the company user or the farmer is signed in, the map and the charts shall hold only parcels and clients in that user's scope.
- E05-REQ-24: WHEN the user clicks a parcel of the coverage map, the system shall open the details screen on "Asigurare" for that parcel.

## Implementation Notes

- The legend sits beside the map, not on it, so it covers no parcel and leaves the pixel checks of the map alone. `openPolicy` in `InsurancePage.tsx` is now a `useCallback`, so the map keeps one click handler.
- With no filter, the 40 parcels lie across several counties, and each is a speck of 4 to 5 pixels: the three status colours are readable only after a filter or a zoom. The browser test zooms in on the Ilfov parcels before it checks the colours. A change would need the shared layer style or the demo data; not done.
- The same-bounds refit uses Maria Ionescu (demo), whose parcels have the bounds of the Ilfov parcels: Ilfov, zoom in, then her in the farmer list, 5 rows, and the map fits again.
- After the review: `groupBars` takes each bar's hectares from `coverageFigures`; names wrap; the bar text is "ha asigurate, ha neasigurate"; four new browser tests (bar colours, a crop bar that keeps the county, a bar from an APIA code choice, the same-bounds refit) and two new unit cases. The fixes had no second review.
- Verified on 2026-12-17 after the review fixes: `npm run check` passes (899 unit tests); `npm run test:e2e`: 454 pass, none skipped, with all scenarios A to F. No frozen file and no existing test changed.
- Checked by hand by Radu on 2026-12-17; approved and marked done with his approval the same day.
- Not verified: browsers other than Chromium.

## Plan Change Log

## Review Triage Log

**Pass 1, 2026-12-17, lenses `blind-hunter`, `edge-case-hunter`, `verification-gap`, `intent-alignment`:** 33 findings in 25 rows (findings of the same claim share a row): 0 high, 0 medium, 20 low, 5 false, 0 maybe-false. 12 routed to patch, 13 rejected.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| verification-gap: bar segment colours unverified; blind: no check of bar colours or lengths; intent: colours not tested | low | patch | `barTexts` drops the `aria-hidden` segments; no spec reads a colour. Patch: e2e checks green then red on Agro Farm, red only on Rapiță (company-01). |
| verification-gap: tie-break test passes without `compareText` | low | patch | Both cases insert wheat first; a stable sort keeps that order. Patch: corn first in one case. |
| verification-gap + blind: "Fără cultură" last not pinned | low | patch | Its bar is always one small parcel in the tests. Patch: unit case with a larger no-crop total. |
| verification-gap: a bar click that cleared other filters would pass | low | patch | All bar-click tests start without filters. Patch: county, then crop bar, keeps the county. |
| verification-gap + blind + intent: "same bounds" refit not proven | low | patch | 27 insured vs 40 parcels may differ in bounds, so a bounds-only fit would pass. Patch: a change with asserted equal bounds. |
| blind: long client names truncated without a way to read them | low | patch | `truncate` in a 12rem column; clients screen allows long names. Patch: wrap. |
| blind: README calls "Harta acoperirii" a visible title | low | patch | It is the region's `aria-label` only. Patch: reword. |
| blind: "ha asigurat / neasigurat" agreement | low | patch | "ha" (hectare) is plural; visible text. Patch: "asigurate / neasigurate" in locale, helper, README. |
| blind: map-click tests match "001" anywhere in the General panel | low | patch | An RO code such as RO900000001 also contains it. Patch: assert the number value. |
| blind: `groupBars` repeats the split of `coverageFigures` | low | patch | AD-11 puts that rule in `lib/parcelFigures.ts`; a later change there would leave the bars out of step with the figures. Patch: `coverageFigures` per group. |
| intent: APIA-code bar click untested (matrix row) | low | patch | The unit test proves the bar's value only. Patch: e2e from an RO choice in the tree. |
| blind: `shownTotal` comment says the total "reads the same" | low | patch | No total is shown. Patch: comment. |
| blind: tie on the rounded sum, not on the two shown values | low | reject | "Equal total hectares" (ticket) is a total; the 0,01 ha rounding is the documented reading. The divergence needs two bars equal to 0,01 ha in both parts but not in sum; rare, and the fix adds a rule. |
| blind: outline detection uses inline colour thresholds | low | reject | Copied from the frozen `support/map.ts`, which uses the same limits; naming them in one copy only would split the pattern. |
| blind + edge: `clickParcel` uses the bounding-box centre | false | reject | Demo parcels are convex quadrilaterals from `splitBlock`/`quadToPolygon`, and the seed is fixed, so the centre lies inside. |
| blind: click handler hardcodes `'insurance'` | low | reject | `layerId` is the typed `MapLayerId` union, the same contract `ExplorerMap` uses; a typo fails the typecheck. |
| edge: one small parcel fits without `maxZoom` | low | reject | `MapView` (frozen) has no `maxZoom`; the tree fit and the import preview behave the same, and MapLibre caps at its own limit. A fix needs a frozen-file change. |
| edge: unresolved owner silently drops hectares | false | reject | `scopeData` keeps each scoped parcel's RO identifier in scope; the comment states it and no path reaches `null`. |
| edge: test helpers use `geometryOriginal` | false | reject | Every coverage test runs on fresh demo data, where no parcel has `geometryModified`. |
| intent: charts after a dropdown change not e2e-checked | low | reject | The ticket's Verification table assigns those rows to Unit; the page builds the charts from the same `rows` as the figures. |
| intent: parcel counts checked as extent, not count | low | reject | The layer is built from `rows`, whose count each test asserts; counting specks on a canvas is not reliable. |
| intent: Romanian collation not exercised by tie names | low | reject | `compareText` is the existing collator of story 5.2, used for the table order. |
| intent: crop chart not checked for company and farmer | low | reject | Same scoped `rows` as the client chart and the map, both checked. |
| intent: keyboard only tested on a crop bar | false | reject | The Verification table names the Grâu bar; client bars are the same `button` element. |
| intent: no behavioural divergence | false | reject | Descriptive; no defect named. |

## Design Notes

- **Where the code goes.** `coverageDistribution.ts` is pure and new, beside `insuranceFigures.ts` (which is already 150 lines of other rules). Nothing goes to `lib/parcelFigures.ts`: only the insurance screen uses the bars (AD-11 shared rule).
- **Repeat, don't share, the chart and legend.** The dashboard's `BarChart` is a one-colour, non-clickable chart in another feature; the map explorer's `MapLegend` is in a frozen feature. Copying their small look is cheaper than a shared module nobody else needs.
- **Bar shape:**
  ```ts
  interface DistributionBar<T> { value: T; name: string; insuredHa: number; uninsuredHa: number }
  // clientBars → DistributionBar<{ kind: 'company' | 'farmer'; id: string }>
  // cropBars   → DistributionBar<CropType | null>
  ```
- **Equal hectares** compare totals rounded to 0,01 ha, the precision shown; otherwise two bars that read the same could be ordered by an invisible difference.
- **Fit.** `fitTrigger={rows}`: `rows` gets a new array on each filter change, so the map fits again even when the bounds are unchanged.
- **E2E map checks.** Copy the ~20 lines of Mercator/fit math from `support/map.ts` into `support/coverageMap.ts`, because that file is frozen and its helpers read the map screen's region. Parcels show as the magenta outline (`PARCEL_OUTLINE`, part of `coverageStyle`); "in view" = the outline extent matches the fitted area of the expected parcels; colours = each status's `blendedColour([coverageStyle(status)])` over the stubbed satellite tile appears.

## Verification

**Commands:**
- `npx vitest run tests/unit/coverageDistribution.test.ts tests/unit/insuranceFigures.test.ts` -- expected: pass.
- `npx playwright test tests/e2e/coverage-distribution.spec.ts tests/e2e/insurance-overview.spec.ts` (after `npm run build`, as `npm run test:e2e` does) -- expected: pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped, scenarios A to F included.

**Manual checks (if no CLI):**
- Production build at 1440 x 900 as the administrator: the map, legend and charts with no filter and with Ilfov; a bar click and a map click.
