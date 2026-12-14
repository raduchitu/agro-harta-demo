---
title: 'The dashboard shows insured and uninsured area'
type: feature
ticket: '6'
created: '2026-12-14'
status: done
baseline_revision: '37e20cb66b4fbf5e993f2a47d03ace32b2133e8e'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-coverage-figures.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/e-insurance-coverage.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-22, E01-REQ-23, E01-REQ-24, INV-1

**Problem:** The dashboard is a placeholder, so a user cannot see how many hectares are insured, and scenario E has no figure to check in Phase 2.

**Approach:** Calculate the insured area of each parcel in the store, beside its area and status. The dashboard adds up the parcels of the selected client and shows two figures, the client's name and a "clear filter" button.

## Boundaries & Constraints

**Always:**
- INV-1: The store shall limit every parcel read and write by the current user's role and ownership. The client filter only narrows data that is already scoped.
- A policy counts only from its start date to its end date, both included, and for at most the area of its parcel.
- Both figures use the geometry in use (AD-8) and stay unrounded until they are formatted.
- Decision (Radu, 2026-12-14): the client filter narrows both figures. The dashboard names the active client and has a button that clears the filter.
- Decision (Radu, 2026-12-14): a policy that ends within 30 days counts in full; one that has not started counts as zero.
- Decision (Radu, 2026-12-14): the placeholder for the figures of story 5.1 stays below the two figures, with a new title.
- An account switch, a demo reset and a page reload clear the filter (exists).
- UI text is Romanian, through `t()`.

**Never:**
- No totals, charts, recent imports or links (5.1); no percentage or insurance filters (5.2); no policy form (2.6).
- No change to `coverageStatus`, the status names, `domain/`, `store/types.ts` or `features/clients/`.
- Do not remove `@pending` from scenario E (2.6).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-22 | Administrator | Open the dashboard | 809,34 ha insured, 485,37 ha uninsured; no client name, no button | None |
| INV-1 | Scope | On the dashboard, switch to the company user, then the farmer | 185,10 and 93,01; then 95,12 and 90,65, without a reload | None |
| E01-REQ-22 | Sum | All 40 parcels | Unrounded figures add up to the total area, 1294,71 ha | None |
| E01-REQ-22 | Client filter | Select on the map, then open the dashboard: "Agro Group Câmpia (demo)", "Agro Farm SRL (demo)", "Maria Ionescu (demo)", "RO900000002" | 322,40 and 179,50; 185,10 and 93,01; 145,73 and 52,25; 64,67 and 64,68; each with the selected name or code | None |
| E01-REQ-22 | Clear | "Agro Farm SRL (demo)" selected, press "clear filter", open the map | 809,34 and 485,37, no client name; 40 parcels on the map | None |
| E01-REQ-22 | Demo reset | Same selection, reset on the dashboard | 809,34 and 485,37, no client name | None |
| E01-REQ-22 | No parcels | Empty list | 0 and 0 | None |
| E01-REQ-22 | Edited boundary | Parcel with `geometryModified` | Both figures use its area | None |
| E01-REQ-23 | Partial cover | 10 ha parcel, 6 ha insured | 6 and 4 | None |
| E01-REQ-23 | Dates | 10 ha, fully insured; starts today, starts tomorrow, ends today, ended yesterday, ends in 14 days | 10, 0, 10, 0, 10 insured | None |
| E01-REQ-23 | No policy | 10 ha parcel | 0 and 10 | None |
| E01-REQ-23 | Cap | 10 ha parcel, 12 ha insured | 10 and 0 | None |
| E01-REQ-24 | Policy change | Replace, add and remove a policy in the store data | The figures change each time | None |

</frozen-after-approval>

## Code Map

- `src/store/parcelSummary.ts` -- `summarizeParcel` already has the area, the parcel's policy and `today`. Add the insured area here; export the rule so that the tests can use exact areas.
- `src/store/hooks.ts` -- `useParcelSummaries` (scoped, ignores the filter), `useFilteredParcels`, `useScopedData`, `useUi`. Reuse; no change.
- `src/features/map-explorer/ParcelTable.tsx` -- already narrows summaries with a set of the filtered parcel ids. Same approach here.
- `src/features/dashboard/DashboardPage.tsx`, `locale.ro.ts` -- placeholder to fill.
- `src/components/ui/Page.tsx`, `EmptyState.tsx` -- reuse. `EmptyState` is `h-full`, so it needs a parent that takes the rest of the height.
- `src/features/clients/ClientTree.tsx` -- the look and text of "Șterge filtrul". Do not import it.
- `src/lib/format.ts` -- `formatHectares`.
- `src/store/slices/ui.ts`, `session.ts` -- set and clear the filter already. No change.
- `tests/unit/parcelSummary.test.ts` -- its exact comparison needs the new field; it has an edited-boundary example.
- `tests/e2e/support/map.ts` -- `openMap`, `client`, `parcelCount`, `switchAccount`. `demo-accounts.spec.ts` shows the reset dialog.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/parcelSummary.test.ts`, `src/store/parcelSummary.ts` -- test first, then add `insuredAreaHa` to `ParcelSummary`, from an exported `insuredArea(policy, parcelAreaHa, today)` -- stories 5.1 and 5.2 need the same value.
- [x] `tests/unit/coverageFigures.test.ts`, `src/features/dashboard/coverageFigures.ts` -- test first, then a pure function that adds up the insured and uninsured hectares of a list of summaries -- sum, empty list, edited boundary, policy change.
- [x] `src/features/dashboard/DashboardPage.tsx`, `src/features/dashboard/locale.ro.ts` -- two figures, the filter line, and the placeholder below with a new title; drop `TODO(1.6)` -- E01-REQ-22.
- [x] `tests/e2e/dashboard.spec.ts` -- the browser cases of the matrix. Move between screens with the navigation, because a reload clears the filter.
- [x] `README.md`, `HANDOFF.md` -- describe the figures; replace the story section -- docs change with the code.

**Acceptance Criteria:**
- E01-REQ-22: The dashboard shall connect each figure to its label for assistive technology.
- E01-REQ-22: The dashboard shall show hectares with two decimals in the Romanian format and the unit "ha".
- E01-REQ-22: WHILE no client filter is active, the dashboard shall show neither a client name nor a "clear filter" button.

## Implementation Notes

- All tasks are done. Two files outside the task list changed: `src/features/map-explorer/parcelRows.ts` excludes `insuredAreaHa` from `ParcelColumn`, because the table takes its columns from `ParcelSummary`, and `tests/unit/parcelRows.test.ts` has the new field.
- In the browser tests, the map screen has a button with the same name, so each test waits for the dashboard title first.
- The filter line is above the figures, which move down when a filter is active.
- Final gates, after the review fix: `npm run check` passes (127 unit tests); `npm run test:e2e` has 74 passes and 6 `@pending` skips.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-14, quick

Verdicts: high 0, medium 0, low 1, false 1, maybe-false 0. 2 findings, 1 patch, no loopback, nothing deferred.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| Q-1 | The unit test for E01-REQ-24 checks only the insured figure | low | patch | All four expectations read `insuredHa` only, and no browser test covers a policy change. The code was correct. The test now checks both figures after each change. |
| Q-2 | `status: in-review` was written without approval | false | reject | Radu approved the build's status changes up to `built` in the conversation on 2026-12-14. The reviewer could not see it. |

## Design Notes

- **Place of the rule:** the ticket puts the insured area in the store, and `domain/` is not in this epic's file ownership row. It stays separate from `coverageStatus`, because "Necesită atenție" covers policies that count in full and policies that count as zero.
- **Client name:** looked up in `useScopedData` by the kind and id of the filter. Only the dashboard needs it, so it gets no store hook.
- **Repeated code:** the "clear filter" button and the narrowing by id each get a second copy of a few lines. Features cannot import each other, and story 1.7 owns the shared button.
- **Texts (builder's choice):** "Suprafață asigurată", "Suprafață neasigurată", "Client selectat: {{name}}", "Șterge filtrul", and "Ceilalți indicatori nu sunt încă disponibili" for the placeholder.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: existing and new browser tests pass; 6 scenarios stay skipped.

**Manual checks:**
- Select "Green Fields SRL (demo)" in the tree and open the dashboard: 137,30 and 86,49 ha. The sum from `npm run data:dump` gives 137,30 and 86,47, because exported areas are rounded.
- Look at a 1440 x 900 screenshot, with and without a filter.
