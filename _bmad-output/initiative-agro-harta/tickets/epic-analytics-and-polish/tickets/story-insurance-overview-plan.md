---
title: 'Users filter insurance coverage and open a policy'
type: feature
ticket: '2'
created: '2026-12-17'
status: done
baseline_revision: '9fd62b06f14263edafc585d840d9986f7afa2de1'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-insurance-overview.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - src/features/insurance/InsurancePage.tsx
  - src/features/map-explorer/ParcelFilterBar.tsx
  - src/store/types.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-14, E05-REQ-16, E05-REQ-18, E05-REQ-19, E05-REQ-20, E05-REQ-21, E05-REQ-22, E05-REQ-23, INV-1

**Problem:** The insurance screen is a "planned for phase 5" placeholder. The table filters live only on the map screen, are cleared when it is left, have no provider, and the dashboard ignores them.

**Approach:** Store one set of filters: the client choice plus county, crop and provider, shared by the dashboard, the parcel table and the insurance screen; the table keeps its own search and three-value status, the insurance screen its own insured-or-uninsured filter, which the dashboard follows. Build the insurance screen (seven filters, six figures, table whose row opens the "Asigurare" tab) and make the dashboard follow the filters.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): every list, figure and row comes from `useScopedData`, `useParcelSummaries` and `useFilteredParcels`; a list holds only clients in the user's scope.
- The ticket's requirements, Notes and Verification table are binding. UI text through `t()`, in Romanian.
- A parcel is insured when `insuredAreaHa > 0` (a policy insures part of it today); otherwise uninsured. One function holds this rule.
- A parcel matches a provider through its policy, in force or expired. The parcel table, the dashboard and the insurance screen use the same match functions, so equal filters give equal parcels.
- Unchanged: the map of the map screen ignores the filters; the parcel table's three statuses; the details screen opened another way starts on "General"; the dashboard's recent imports and client counts follow the client choice only; the chosen-client line of the dashboard; the area figures stay the only `dl` in the dashboard's `main`; scenario E6.
- Filters survive leaving the map screen; an account switch and a demo reset clear all of them.

**Never:**
- No change to a frozen file outside the ticket's approved list (`store/types.ts`, `store/slices/ui.ts`, `store/slices/session.ts`, `store/parcelSummary.ts`, `features/map-explorer/ParcelFilterBar.tsx`, `parcelRows.ts`, `ParcelTable.tsx`, `app/screens/MapExplorerScreen.tsx`, `app/screens/ParcelScreen.tsx`, `features/parcel-details/ParcelPanel.tsx`) unless named in this plan's decisions. No `STORE_VERSION` change; filters are not persisted (AD-10).
- No coverage map or distribution chart, no bar click (story 5.6). No export (5.3). No Google adapter (5.4).
- No column sort on the insurance table, no saved filters.
- Existing tests change only as listed under Tasks.

**Decisions (Radu, 2026-12-17):**
- `src/features/map-explorer/locale.ro.ts`, frozen and outside the ticket's list, may gain the two provider filter texts ("Asigurător", "Toți asigurătorii"). Nothing else in it changes.
- Three existing unit tests may change in type or import only: `parcelSummary.test.ts` (the expected summary gains `provider`), `parcelRows.test.ts` (its fixture gains `provider`), `coverageFigures.test.ts` (imports from `@/lib/parcelFigures`). `ParcelSummary.provider` stays required.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list of cases. Edge cases beyond it:

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-21 | Policy not started | Policy starts tomorrow | Uninsured, 0 insured ha, status column "Necesită atenție" | No error expected |
| E05-REQ-19 | Provider of an expired policy | Provider whose only policy for a parcel expired | The parcel matches and counts uninsured | No error expected |
| E05-REQ-20 | Company chosen | Agro Farm SRL (demo) chosen | Company list shows it; holding list shows Agro Group Câmpia (demo); company list narrowed to that holding | No error expected |
| E05-REQ-20 | Choice cleared in a list | "All" chosen in the company list while a holding narrows it | The holding becomes the choice; "all" in the holding list clears the choice | No error expected |
| E05-REQ-06 | Client without parcels | A new company is chosen | Empty state with "clear filters", no figures, no NaN | No error expected |

</frozen-after-approval>

## Code Map

- `src/store/types.ts` `ParcelFilters` (l.36-42) -- add `provider: string | null` and `insurance: 'insured' | 'uninsured' | null`; update its comment (shared vs table-only fields).
- `src/store/slices/ui.ts` `NO_PARCEL_FILTERS` -- add the two fields as `null`. `session.ts` `CLEARED_SELECTIONS` already spreads it, so switch and reset clear everything; no change there.
- `src/store/parcelSummary.ts` -- add `provider: string | null` to `ParcelSummary`, from the same `policy` that `summarizeParcel` already finds (one policy per parcel, `slices/insurance.ts`).
- `src/app/screens/MapExplorerScreen.tsx` l.49-57 -- the unmount effect clears `parcelFilters`; drop that, keep `setBoundaryEditOpen(false)`.
- `src/features/map-explorer/parcelRows.ts` -- `ParcelColumn` must exclude `provider`; `filterRows` uses the shared match for county, crop, provider; `listedCrops` is the pattern for "values of the rows plus the active one".
- `src/features/map-explorer/ParcelFilterBar.tsx` -- `FilterSelect` pattern; add a provider select. `ParcelTable.tsx` needs no change beyond types (its `reveal` and "clear" reset `NO_PARCEL_FILTERS`, as the ticket Notes accept).
- `src/features/dashboard/coverageFigures.ts` -- moves to the shared module; `DashboardPage.tsx` l.158-168 builds `clientSummaries`, which must also pass the filters. Keep `Totals`, `BarChart`, `clientCounts`, `recentImports` as they are.
- `src/features/parcel-details/ParcelPanel.tsx` -- `ParcelTabs` starts on `'general'` (l.35); add an optional initial tab. `src/app/screens/ParcelScreen.tsx` reads it from the router location state.
- `src/features/insurance/InsurancePage.tsx` -- the placeholder; `policyForm.ts` `formatRon`, `@/lib/format` `formatHectares`, `formatDate`, `NO_VALUE`; `common:crop.*`, `common:coverage.*`; `EmptyState` accepts `children` for the button.
- `src/store/scope.ts` `scopeData` -- holdings in a company user's scope are the parents of its companies; a farmer has no holding or company, so "hide empty lists" falls out of the scoped tables.
- Lint (`eslint.config.js`): features import neither `@/features/*` nor `@/store/*`; `src/lib/` may import `@/store`.
- Tests: `tests/e2e/support/map.ts` (frozen) `tableFilter` accepts only Județ/Cultură/Asigurare, so new specs use their own locator for "Asigurător". `tests/unit/coverageFigures.test.ts` and `dashboardTotals.test.ts` show the unit pattern (`generateSeed({ referenceDate })`, `summarizeParcel`). `tests/e2e/dashboard-totals.spec.ts`, `parcel-table.spec.ts` (`openMapWith…` stores changed data before load).

## Tasks & Acceptance

**Execution:**
- [x] `src/store/types.ts`, `src/store/slices/ui.ts`, `src/store/parcelSummary.ts` -- the two filter fields, their `null` defaults, `ParcelSummary.provider`. -- shared state and the provider match.
- [x] `src/lib/parcelFigures.ts` (new) -- move `coverageFigures`; add `isInsured(summary)`, `matchesSharedFilters(summary, filters)` (county, crop, provider) and `matchesCoverageFilters(summary, filters)` (shared plus `insurance`). Delete `features/dashboard/coverageFigures.ts`. -- one rule for three screens (AD-11).
- [x] `src/features/map-explorer/parcelRows.ts`, `ParcelFilterBar.tsx`, `locale.ro.ts` -- `filterRows` uses `matchesSharedFilters`; a provider select ("Asigurător", "Toți asigurătorii") listing the providers of the scoped rows plus the active one. -- E05-REQ-18.
- [x] `src/app/screens/MapExplorerScreen.tsx` -- keep the filters on unmount. -- E05-REQ-18.
- [x] `src/features/parcel-details/ParcelPanel.tsx`, `src/app/screens/ParcelScreen.tsx` -- optional `initialTab`; the screen passes `'insurance'` only when `location.state` carries it (allowlist against the tab ids). -- E05-REQ-23.
- [x] `src/features/dashboard/DashboardPage.tsx`, `locale.ro.ts` -- summaries pass `matchesCoverageFilters`; a list of the active county, crop, insurance and provider filters with "Șterge filtrele", shown while one is set, clearing the client choice and those four. -- E05-REQ-16.
- [x] `src/features/insurance/insuranceFigures.ts` (new, pure: the six figures and the sorted rows), `InsurancePage.tsx` (+ small components in the folder), `locale.ro.ts` -- replace the placeholder: client lists, five filter selects, six figures, the table, the empty state with "Șterge filtrele"; a row click selects the parcel and navigates to `PATHS.parcel` with state `{ tab: 'insurance' }`. Remove `emptyTitle`/`emptyText`. -- E05-REQ-04 to 06, 14, 19 to 23.
- [x] `tests/unit/parcelFigures.test.ts` and `tests/unit/insuranceFigures.test.ts` (new) -- every Unit row of the Verification table and the matrix rows above, plus: the three screens' match functions give the same parcels for the same filters. -- E05-REQ-04, 05, 16, 21.
- [x] Existing unit tests -- `parcelSummary.test.ts` (expected summary gains `provider`), `parcelRows.test.ts` (fixture gains `provider`), `coverageFigures.test.ts` (import path). No other change. -- type and move only.
- [x] `tests/e2e/parcel-table.spec.ts` -- the test "an account switch, a reset and another screen clear the search and filters" now expects the search to stay after another screen. -- E05-REQ-18, approved in the ticket.
- [x] `tests/e2e/insurance-overview.spec.ts`, `tests/e2e/shared-filters.spec.ts` (new) -- every E2E row of the Verification table, in each role. -- browser proof.
- [x] `_bmad-output/.../arch-spine-agro-harta.md` AD-11 / File ownership, `README.md` -- note the shared module and its owner (E05); describe the insurance screen and the shared filters. -- ticket and project rule.

**Acceptance Criteria:**
- E05-REQ-14: WHEN any role opens the insurance screen, the system shall show no "planned for phase 5" text and every button and link shall lead to a working result.
- E05-REQ-04: WHEN three filters are combined on the insurance screen, its figures shall equal the sums of its table rows, and the dashboard shall show the same parcels and hectares.
- E05-REQ-18: WHILE the insured-or-uninsured filter, the search and the table status are unset, the parcel table shall list the same parcels as the insurance screen.
- E05-REQ-23: WHEN the user clicks an insurance table row, the system shall open the details screen on "Asigurare" for that parcel.

## Implementation Notes

- `listedProviders` sits in `parcelRows.ts` beside `listedCrops`; the insurance screen builds its own lists in `insuranceFigures.ts` (`filterOptions`), so `lib/parcelFigures.ts` keeps only the match rules, `coverageFigures` and `NO_COVERAGE_FILTERS`.
- The client-list rules (`shownClients`, `listedCompanies`, `chosenClient`) are pure functions in `insuranceFigures.ts`, so the E05-REQ-20 matrix rows have unit tests.
- A row click turns the parcel layer on before it selects the parcel, as a row click on the map does, so a selected parcel is never hidden on the map.
- `parcelRows.test.ts`: besides the fixture's `provider`, its `NO_FILTERS` constant gained `provider` and `insurance` (type only). The changed test in `parcel-table.spec.ts` is renamed to "a switch and a reset clear the search and filters; another screen keeps them".
- The architecture spine also got a short "Changed on 2026-12-17 (story 5.2)" entry for the frozen-file contract changes.
- After review: the parcel table's clear button and `reveal` reset `NO_TABLE_FILTERS` (in `parcelRows.ts`), not `NO_PARCEL_FILTERS`, so the insured filter of the insurance screen stays; this replaces the Code Map's "ParcelTable needs no change". Spine `version` 1.8.0 with a "Texts:" line; named indices in `insurance-overview.spec.ts`; one comment fixed in `parcel-table.spec.ts`. The fixes had no second review.
- Verified on 2026-12-17 after the review fixes: `npm run check` passes (884 unit tests); `npm run test:e2e`: 436 pass, none skipped, with all scenarios A to F.
- Approved by Radu on 2026-12-17 and marked done with his approval the same day.
- Not verified: browsers other than Chromium.

## Plan Change Log

## Review Triage Log

**Pass 1, 2026-12-17, lens `quick`:** 7 findings: 0 high, 1 medium, 6 low, 1 false, 0 maybe-false. 4 routed to patch, 3 rejected.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| `InsuranceTable.tsx`: the insured-ha column (policy's `insuredAreaHa`, also expired) does not add up to the "Suprafață asigurată" figure | false | reject | The ticket binds both: E05-REQ-22 lists "insured hectares" among the policy columns and shows expired policies' fields; E05-REQ-05 takes the figure from the part insured today. The AC's "sums of its table rows" holds for the rows' hectares and counts. Different meanings, not a defect. |
| `ParcelTable.tsx` `reveal` and "Șterge căutarea și filtrele" reset `NO_PARCEL_FILTERS`, clearing the insurance screen's insured filter | medium | patch | Confirmed: both call `setFilters(NO_PARCEL_FILTERS)`, which now holds `insurance`; the table neither shows nor uses it (E05-REQ-18, "Keep the status apart"). Fixed: `NO_TABLE_FILTERS` in `parcelRows.ts` leaves `insurance` alone; new e2e check. |
| `ParcelScreen.tsx`: browser Back replays `{ tab: 'insurance' }` from history, possibly for another selected parcel | low | reject | Real, but it only opens a tab of the selected parcel, and the fix (tie the request to a parcel id or clear the history state) adds a guard for a rare path. |
| Arch spine: `version` not bumped; the 5.2 entry omits the approved `map-explorer/locale.ro.ts` texts | low | patch | `git log` shows each earlier change bumped the minor version. Fixed: `version: 1.8.0`, one "Texts:" line. |
| `parcelFigures.test.ts`: the dashboard and insurance sides of the parity test call the same function | low | reject | True, but both pages use `matchesCoverageFilters` with the same client set, and `shared-filters.spec.ts` compares the three screens in the browser. Extracting a helper only to test it adds structure. |
| `insurance-overview.spec.ts`: `row[7]` and `definition.nth(3/4/5)` magic indices | low | patch | Breaks the named-constants rule beside named `STATUS`, `END_DATE`. Fixed: `PROVIDER` and named figure indices. |
| `parcel-table.spec.ts`: comment says the search is shared | low | patch | The search is table-only (E05-REQ-18); it only stays on leaving. Fixed the comment. |

## Design Notes

- **Shared module in `src/lib/parcelFigures.ts`.** Features cannot import each other, and exporting from `store/index.ts` would touch a frozen file outside the approved list; `lib/` may import `@/store` types. It holds only what two or more screens use. The six figures and the table rows stay in `features/insurance/`.
- **Filter state** (one object, so a switch and a reset clear it with the existing code):
  ```ts
  interface ParcelFilters {
    search: string;            // parcel table only
    county: County | null;     // shared
    crop: CropType | null;     // shared
    provider: string | null;   // shared
    status: CoverageStatus | null;              // parcel table only
    insurance: 'insured' | 'uninsured' | null;  // insurance screen and dashboard
  }
  ```
- **Client lists.** Shown value: holding = the chosen holding, else the holding of the chosen company; company = the chosen company, or the owner of a chosen APIA code; farmer likewise. Company options = that holding's companies when a holding is shown, else all. "All" in the company list falls back to the shown holding; "all" elsewhere clears the choice. Each change calls `setClientFilter`, as the tree does. A list with no scoped client is not rendered.
- **Figures:** total, insured and uninsured ha (from `coverageFigures`), insured share `insured / total` with one decimal as text `"{{share}} %"`, insured and uninsured parcel counts by `isInsured`.
- **Table:** plain `table`, rows sorted by parcel number (`Intl.Collator('ro', { numeric: true })`). Parcel cells, then policy number, provider, product, insured ha (the policy's `insuredAreaHa`), insured crop, amount (`formatRon`), start, end; empty cells without a policy. The number cell holds a button for the keyboard, as in `ParcelTable`.
- **Opening "Asigurare":** router state, not store state, so only that one navigation carries it. Opening the details screen from the navigation starts on "General", as today; a click on the active nav item keeps the current tab, as for any tab today.

## Verification

**Commands:**
- `npx vitest run tests/unit/parcelFigures.test.ts tests/unit/insuranceFigures.test.ts tests/unit/parcelRows.test.ts tests/unit/parcelSummary.test.ts tests/unit/dashboardTotals.test.ts` -- expected: pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped, scenarios A to F included.

**Manual checks (if no CLI):**
- Production build, each demo account: combine three filters on the insurance screen; compare its figures with its table, the dashboard and the parcel table.
