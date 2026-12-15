---
title: 'A parcel can have a main and a second crop in one year'
type: feature
ticket: '7'
created: '2026-12-15'
status: done
baseline_revision: '360e842d4e1d8ceba3609e8c335ff429e9940e7c'
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-two-crops-per-year.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-32, E02-REQ-33, E02-REQ-34, INV-1

**Problem:** A crop record does not say whether it is the main or the second crop of its season, so story 2.2 cannot store two crops for one year. The record is a frozen contract that epics 3 and 4 also use.

**Approach:** Every crop record gets a required mark, main or second. The current crop is the second crop of the latest season, or its main crop. The demo data marks each crop as main, without a new random pick. The store version rises to 3, so older browser data is replaced once. The import contract stays the same. The architecture document records the changed contract.

</frozen-after-approval>

## Implementation Notes

- Route: about 40 lines of code and tests, and the ticket leaves no open choice, so the change is made directly.
- The mark is `Crop.kind`, `'main'` or `'second'`, from the list `CROP_KINDS` in `src/domain/types.ts`. The list exists so that the form
  of story 2.2 needs no change to this frozen file.
- `currentCrop` in `src/domain/parcel.ts` is still the only place that chooses the current crop. The map layer and the parcel summary
  call it, so neither changed.
- Existing tests changed: `domain.test.ts` builds its crops with the mark (the known change in the ticket), and the store test for
  version 1 now also runs for version 2. New tests are in `domain`, `generateSeed` and `contracts`.
- No browser test changed.
- Verified on 2026-12-15: `npm run check` passes (205 unit tests); `npm run test:e2e` has 98 passes and 6 scenarios skipped as `@pending`.
- Demo data compared by hand: generated with the date 2026-12-15 before and after the change, it differs only by 80 added lines
  `"kind": "main"`, one per crop.
- Older browser data checked on the production build in Chromium: altered data of version 2 was replaced by version 3 without an error,
  and the parcel table was the same as in a new browser. The map was not compared.

## Review Triage Log

- 2026-12-15, one reviewer (quick), by inspection: no findings.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests and build pass
- `npm run test:e2e` -- expected: all browser tests pass without a change to them

**Manual checks:**
- The demo data of 2026-12-15, generated before and after the change, differs only by the marks.
