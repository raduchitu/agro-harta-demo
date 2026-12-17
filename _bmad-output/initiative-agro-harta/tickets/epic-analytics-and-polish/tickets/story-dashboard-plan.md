---
title: 'Users see totals, charts and recent imports'
type: feature
ticket: '1'
created: '2026-12-17'
status: done
baseline_revision: '2c588d885be840162ad3a40cb6b2dcc0c735142b'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-dashboard.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - src/features/dashboard/DashboardPage.tsx
  - src/features/shp-import/ImportHistory.tsx
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-14, E05-REQ-17, INV-1

**Problem:** Below the two area figures, the dashboard still shows the "planned for phase 5" placeholder. It has no client and parcel totals, no charts, no recent imports and no links onwards.

**Approach:** Replace the placeholder with the client and parcel totals, two bar charts (hectares by current crop and by coverage status), the five newest imports and two links. All of them follow the client choice. The numbers come from pure functions in `features/dashboard/`.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): every number and import comes from `useScopedData`, `useParcelSummaries` and `useFilteredParcels`.
- The requirements, Notes, Verification table and Romanian texts of the ticket are binding. UI text goes through `t()` in `features/dashboard/locale.ro.ts`.
- The two area figures, the chosen-client line with "Șterge filtrul", and scenario E6 stay as they are. The area figures stay the only `dl` in `main`: five existing tests count exactly two `definition`s there.
- Status order: insured, attention, uninsured. Crop order: `CROP_TYPES`, then the no-crop group.

**Never:**
- No change outside `src/features/dashboard/`, `tests/unit/` and `tests/e2e/`. No frozen file, no store, demo data or `STORE_VERSION`. If one is needed, stop and ask Radu.
- No description list, role `status` or `Message` in the new parts, and no level-1 heading. No link whose name contains "Import SHP" or "Client selectat".
- No filters other than the client choice (5.2, E05-REQ-16). No shared module for the insurance screen (5.2). No click on a bar (5.6). No change to the import history (4.5).
- Existing tests: only the first test in `tests/e2e/dashboard.spec.ts` changes. It now expects the placeholder to be absent (E05-REQ-14). Any other change needs Radu's approval.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list. The edge cases:

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-01 | Holding chosen | Agro Group Câmpia (demo) | 1 holding, its 2 companies, 0 farmers, 16 parcels | No error expected |
| E05-REQ-01 | APIA code chosen | RO900000003 | Its owner counts as 1 company. Holdings and farmers are 0 | No error expected |
| E05-REQ-01 | Client without parcels | A new company is chosen | 1 company, 0 parcels, 0,00 ha, and "no parcels" in place of both charts | No error expected |
| E05-REQ-01, INV-1 | Farmer | user-farmer | No holding or company total. 1 farmer, 4 parcels, 185,77 ha | No error expected |
| E05-REQ-02 | Groups add up | Any role or choice | Crop groups sum to the total, and so do the status groups. The status chart always has 3 groups | No error expected |
| E05-REQ-17 | More than five imports | Administrator, no choice | 5 items, RO900000008 file first, RO900000004 file last | No error expected |
| E05-REQ-17 | APIA code with two imports | Agro Farm SRL (demo) | Both imports, newest first | No error expected |
| E05-REQ-17, INV-1 | No `shp.import` | Farmer; company user after losing the permission | No import list and no "no imports" message | No error expected |
| E05-REQ-17 | No imports under the choice | A new company is chosen | "no imports" message | No error expected |

</frozen-after-approval>

## Code Map

- `src/features/dashboard/DashboardPage.tsx` -- holds the area figures, the client line and the placeholder (`EmptyState`, lines 82-88), which goes away. `clientParcels` × `summaries` (lines 54-57) already gives the summaries under the choice. Reuse it.
- `src/features/dashboard/coverageFigures.ts` -- pattern for a pure figure function over `ParcelSummary[]`.
- `src/store/scope.ts` -- `isUnderFilter` (not exported, frozen) is the rule for which APIA codes are under a choice. Holding: codes of its companies. Company or farmer: its codes. APIA code: that code.
- `src/features/shp-import/ImportHistory.tsx` -- looks up the code, client (company or farmer by `ro.owner.id`) and time of each import. Newest first means `[...imports].reverse()`, not a sort.
- `src/map/layers/cropStyle.ts` `parcelStyle(crop).fill` and `src/map/layers/insurance.ts` `coverageStyle(status).fill` -- the map colours. Import these files directly, as `ParcelPreview.tsx` does; `map/index.ts` is frozen.
- `src/lib/locale.ro.ts` -- `common:crop.<type>`, `common:coverage.<status>`. `src/lib/format.ts`: `formatHectares`, `formatDateTime`. `src/lib/paths.ts`: `PATHS.map`, `PATHS.clients`, `PATHS.import`.
- `useCurrentUser().role === 'farmer'` and `usePermission('shp.import')` from `@/store`.
- `tests/e2e/dashboard.spec.ts` -- `selectClientAndOpenDashboard`, `openScreen`. `tests/e2e/support/map.ts`: `client`, `openMap`, `switchAccount`, `stubTiles`. `tests/e2e/support/clients.ts`: `addButton`, `textField`, `countyField`, `submit`. `crops.spec.ts`: `openMapWith` stores changed demo data before the load.
- `tests/unit/coverageFigures.test.ts` -- unit pattern on `generateSeed({ referenceDate: '2026-06-01' })` and `summarizeParcel`.

## Tasks & Acceptance

**Execution:**
- [x] `src/features/dashboard/dashboardTotals.ts` -- add pure `clientCounts(scoped, filter)`, `cropGroups(summaries)`, `statusGroups(summaries)` and `recentImports(scoped, filter)`. The last one returns the five newest imports, each with its file name, client name and `importedAt`. -- keeps the rules testable without React.
- [x] `tests/unit/dashboardTotals.test.ts` -- cover every Unit row of the ticket and the matrix rows above. Also check that the codes of `recentImports` are under the same choice as the parcels of `filterParcels`, for every client node of the demo data. -- the rule copies `isUnderFilter`.
- [x] `src/features/dashboard/DashboardPage.tsx` and `locale.ro.ts` -- remove the placeholder and its texts. Add the totals, both charts or the "no parcels" message, the import list or the "no imports" message (with `shp.import` only), and the links "Deschide harta" and "Deschide clienții". -- E05-REQ-01 to 03, 14, 17.
- [x] `tests/e2e/dashboard.spec.ts` -- the first test expects no placeholder. -- E05-REQ-14.
- [x] `tests/e2e/dashboard-totals.spec.ts` -- cover every E2E row of the ticket's Verification table. -- browser proof per role.

**Acceptance Criteria:**
- E05-REQ-01: WHEN the administrator opens the dashboard on fresh demo data, the system shall show 2 holdings, 4 companies, 3 farmers, 40 parcels and 1.294,71 ha.
- E05-REQ-02: WHILE parcels are under the choice, each chart group shall show its label and its hectares as text, with a bar in its map colour.
- E05-REQ-03, E05-REQ-14: WHEN any role clicks "Deschide harta" or "Deschide clienții", the system shall open that screen.
- E05-REQ-17: WHEN a listed import is clicked, the system shall open the import screen with "Istoricul importurilor".
- E05-REQ-14: The dashboard shall show no "planned for phase 5" text in any role.

## Implementation Notes

- 2026-12-17: built by one implementation agent from this plan. Only `src/features/dashboard/`, `tests/unit/` and `tests/e2e/` changed; no frozen file, store, demo data or `STORE_VERSION`.
- `dashboardTotals.ts` has a private copy of `isUnderFilter` (`isUnderChoice`). A unit test checks it against `filterParcels` for every client node of each role.
- The e2e tests change a crop and add a policy through the real forms. The cases for the no-crop group and for a company user without `shp.import` use stored demo data of today.
- After the review, a group with 0 ha draws no bar; its track and its text stay.
- Verified on 2026-12-17, after the review fixes: `npm run check` passes (835 unit tests); `npm run test:e2e`: 410 pass, none skipped, with all scenarios A to F.
- Checked by hand by Radu on 2026-12-17: as expected. Marked done with his approval the same day.
- Not verified: browsers other than Chromium.

## Plan Change Log

## Review Triage Log

**Pass 1, 2026-12-17, lens `quick`:** 3 findings: 0 high, 0 medium, 3 low, 0 false, 0 maybe-false. All 3 routed to patch.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| `DashboardPage.tsx` `BarChart`: a 0 ha group draws a 2px coloured bar | low | patch | Under border-box sizing, `width: 0%` keeps the two 1px borders, and the background paints under them. "Necesită atenție" is 0 ha under several client choices. Fix: no coloured bar at 0 ha. |
| `dashboard-totals.spec.ts`: no browser test shows "Fără cultură" | low | patch | Every demo parcel has a crop, so the label `t('noCrop')` and the colour `parcelStyle(undefined).fill` never render in a test. An imported parcel can have no crop. Fix: one test with stored data. |
| `dashboardTotals.test.ts`: the row "the farmer with an own APIA code" passes a farmer choice | low | patch | `FARMER` is `{ kind: 'farmer' }`. Fix: pass `ro-06`, which farmer-01 owns. This also covers an APIA code with a farmer owner. |

## Design Notes

- **Charts in HTML, not Recharts.** Each chart is a `ul`. Each `li` holds the label, a bar and the hectares (for example "Grâu", a bar, "123,45 ha"). The bar's width is the group's share of the total, and its colour is an inline `backgroundColor` with a thin stone border, so the near-white wheat shows on white. Recharts is in the stack, but it draws SVG text that a test cannot pair with its label, and it needs a sized container. Two lists of bars meet the ticket with less code.
- **Crop groups:** only crops with parcels, then "Fără cultură" when a parcel has no crop. This is the rule of the map legend. **Status groups:** always all three.
- **Totals:** a `ul` with an accessible name. Each `li` holds a label and a number: holdings, companies, farmers, parcels, and total hectares. For a farmer, the holding and company items are not rendered.
- **Recent imports:** a `ul` of `Link`s to `PATHS.import`. Each link's name is the file name, client and date (`formatDateTime`, as in the history). A missing client shows `NO_VALUE`.
- `clientCounts` resolves an APIA-code choice to its owner. It counts only clients in `scoped`, so a choice outside the scope counts 0.

## Verification

**Commands:**
- `npx vitest run tests/unit/dashboardTotals.test.ts tests/unit/coverageFigures.test.ts` -- expected: pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped, including scenarios A to F and `dashboard.spec.ts`.

**Manual checks (if no CLI):**
- Production build at 1440 x 900, as each demo account: the totals against the parcel table and the client tree. Then choose a client and compare again. Check that both charts and the import list are readable.
