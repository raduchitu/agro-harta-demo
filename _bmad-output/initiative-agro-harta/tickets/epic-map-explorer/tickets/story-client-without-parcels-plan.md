---
title: 'The table says when a client has no parcels'
type: feature
ticket: '8'
created: '2026-12-15'
status: done
baseline_revision: '22545fb1de5340a56ac841c158e9b7a6c4d964a1'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-client-without-parcels.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-36, INV-1

**Problem:** For a client selection without parcels, the table shows "no match" and a button that changes nothing. Story 4.1 makes this state reachable, and `ParcelTable.tsx` is frozen for epics 2 to 4.

**Approach:** When the client selection has no parcels, the table shows "Nu există parcele pentru selecția curentă." without a button, whatever the search and filters are. "No match" and its button stay for a selection with parcels that the search or filters hide. The search, filters and column names stay visible and keep their values. No change in the demo data, the stored data, the map or the dashboard.

</frozen-after-approval>

## Implementation Notes

- Oneshot, because the change is one condition and one text in the map explorer, plus browser tests.
- Radu approved the status `done` on 2026-12-15. The commit is Radu's.
- `ParcelTable.tsx` decides on `useFilteredParcels()`, which the search and table filters do not change. The new text is in `locale.ro.ts` beside it; `README.md` has one new sentence.
- Five new browser tests in `tests/e2e/parcel-table.spec.ts`. The four for the new message failed before the change. The story 1.5 test is unchanged.
- Gates: `npm run check` passes (179 unit tests); `npm run test:e2e` has 90 passes and 6 `@pending` skips.
- Not tested: a county, crop or status filter that is active while an empty client is selected. The code does not depend on them.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

No findings. The reviewer read the code only and ran no tests.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npx bddgen && npx playwright test tests/e2e/parcel-table.spec.ts` -- expected: the new cases and the unchanged "no match" test pass.
- `npm run test:e2e` -- expected: all pass; 6 `@pending` scenarios stay skipped.
