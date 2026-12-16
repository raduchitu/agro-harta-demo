---
title: 'Users complete and check the parcels in the preview'
type: feature
ticket: '6'
created: '2026-12-16'
status: done
baseline_revision: '9f16c674dc5de16ee10bad1856d77f304c6e52f7'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-check-preview-data.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-14, E04-REQ-15, E04-REQ-24, E04-REQ-28, E04-REQ-29, E04-REQ-30, E04-REQ-36, E04-REQ-37, E04-REQ-38, E04-REQ-39, E04-REQ-47, INV-1

**Problem:** The preview shows the raw columns of a file only. The user cannot see which county, locality and crop each parcel will get, cannot fill a gap, and gets no sign of doubtful data.

**Approach:** Pure code resolves the location and the crop of each parcel from the file and the physical blocks. The preview shows them in the table, asks for what is missing, and adds four warnings. Nothing is stored.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): known parcel numbers and RO codes come from `useScopedData` only. `usePhysicalBlocks` is public.
- The ticket's requirements, boundaries and Notes, and AD-13, are binding. UI text is Romanian, through `t()`.
- County and locality are resolved separately: file, then block, then user. A value that cannot be used counts as missing.
- Decision: 2026-12-16, owner — `farm_id`, `judet`, `commune`, `crop_code`, `year` and `area_dec` also count in capital letters, like `parcel_nr`.

**Never:**
- No change to a frozen file, to `gis/shpImport.ts` or to the four sample files.
- No RO code, name or shape from `private-data/` in code, tests, samples, documents or output.
- No confirm button, stored import or new RO identifier (4.4); no history (4.5).
- No change to an existing test, except those listed under Tasks.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These rows add to it or make it exact.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-14 | Parcel partly outside a block | No location columns | Not contained, so the user is asked | None |
| E04-REQ-14 | Multi-part parcel | All parts in one block; one part outside | The block's location; asked | None |
| E04-REQ-24 | Blank commune | `judet` is `BR`, `commune` is blank, outside all blocks | Brăila from the file; only the locality is asked for | None |
| E04-REQ-24, 28, 30 | Columns in capital letters | `JUDET`, `COMMUNE`, `CROP_CODE`, `YEAR`, `AREA_DEC`, `FARM_ID` | Read like the names in small letters | None |
| E04-REQ-24 | County name in `JUDET` | `Ialomița` instead of `IL`, as in the older samples | Missing, so the block gives the county | None |
| E04-REQ-28 | Crop code as text | `crop_code` is the text `106` | The same crop as for the number | None |
| E04-REQ-30 | No usable RO code | `farm_id` blank or not `RO` plus nine digits | No warning | None |
| E04-REQ-30, 39 | No RO identifier chosen | Open preview, then another client | Neither warning; the preview and the answers stay | None |
| E04-REQ-37 | Blank answer | Only spaces as locality | Still missing | None |
| E04-REQ-38 | Common answer changed later | One parcel has its own locality, then a new common one | The parcel keeps its own; the others change | None |
| E04-REQ-38 | Own value cleared | Clear the locality of one parcel, then change the common one | Missing first, then the new common one | None |
| E04-REQ-39 | Number used twice | Two rows of the file have a number that is already stored | Both count | None |
| E04-REQ-15 | Second file | Answers given, then another file | No answer is kept | None |

</frozen-after-approval>

## Code Map

- `src/features/shp-import/ParcelPreview.tsx` -- warnings, map and table. Keep `shp.parcels` as the only input of the memoised map layers, so that typing does not redraw the map.
- `src/features/shp-import/ImportPage.tsx` -- `ImportForm` holds the RO identifier. Its `key` discards everything below it; a new file unmounts `ParcelPreview`.
- `src/features/shp-import/importPreview.ts` -- `warningTexts(shp, t)`: keep its signature, an existing test calls it. `IMPORTED_NUMBER`, `cellText`.
- `src/gis/shpImport.ts` -- `ParsedParcel`. Blank numbers are `null`; `NUMBER_COLUMN` shows the lookup of a column.
- `src/domain/counties.ts` -- frozen; `countyByCode`, `COUNTIES`. `src/domain/parcel.ts` -- frozen; `exceedsArea` rounds both areas.
- `src/gis/area.ts` -- frozen; `areaHa`. `src/lib/dates.ts` -- `today`. `src/lib/format.ts` -- `formatHectares`, `NO_VALUE`.
- `src/lib/locale.ro.ts` -- frozen; crop names under `common:crop`.
- `src/store/types.ts` -- frozen; `ImportParcel` is the shape that story 4.4 needs from the preview.
- `src/features/parcel-details/cropForm.ts` -- `EARLIEST_SEASON`, `latestSeason`. Do not import it outside a test (AD-11).
- `@turf/boolean-within` -- already a dependency. Tried 2026-12-16: it accepts a multi-part parcel, and finds the block of all parcels in the three older samples.
- `src/components/ui/` -- `SelectField`, `TextField`. `Message` has the role `status`, which `warnings` in `tests/e2e/support/import.ts` counts, so the question must not use it.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/previewParcels.test.ts` (new), `src/features/shp-import/previewParcels.ts` (new) -- tests first, for every "Unit" row of the ticket and the matrix; then the pure code for location, crop, answers and the four counts. One test keeps the season limits equal to the crop form.
- [x] `tests/unit/previewParcels.test.ts`, `importPreview.ts`, `locale.ro.ts` -- the four warning texts, with the three plural forms.
- [x] `src/features/shp-import/ParcelPreview.tsx`, a new component for the question, `ImportPage.tsx` -- the columns "Județ", "Localitate" and "Cultură" after the number; the question; fields in the cells of values from the user. Remove `TODO(4.6)`.
- [x] `tests/e2e/import-check.spec.ts` (new) -- every "E2E" row of the ticket, and the rows about a second file and another client.
- [x] Existing tests of this epic, only where the new columns change the result: `shp-import.spec.ts` (the list of columns and cells; "Însurăței" is now in two cells) and `epic-4.steps.ts` (`LOCALIT` also matches "Localitate", so match exactly).
- [x] `README.md`, `HANDOFF.md` -- the new columns, the question and the warnings; a section for story 4.6 that names what 4.4 needs.

**Acceptance Criteria:**
- E04-REQ-15: WHILE every parcel has a county and a locality from the file or a block, the preview shall show no question.
- E04-REQ-37: WHEN the last gap is filled, the question shall stay open, so that the answer can be corrected.
- E04-REQ-38: Each field in the table shall have an accessible name with the parcel number.
- All other existing tests shall pass without a change.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`, and the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted, and do not change the status in this file. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

One independent reviewer, by inspection only: 3 findings, all low. No intent gap, no plan change. All three are fixed. The fixes had no second review by the reviewer.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| 1 | A text column `area_dec` with `Infinity` or `1e999` gives a crop with an infinite area | low | Patch | Tried: both become infinity and pass the check for an area above zero. E04-REQ-36 asks for no crop. Fixed with a check for a finite area and two test cases. `0x1F` is still read as 31: a hexadecimal text in an area column is not a realistic value. |
| 2 | AD-13 lists the column names in small letters only | low | Fixed | True, also for `parcel_nr` since story 4.3. The architecture document is binding, so this waited for Radu, who approved one new sentence in AD-13. |
| 3 | The section of story 4.3 in `HANDOFF.md` says that the capital letters are still to be decided | low | Patch | True. The sentence is removed, and the section of story 4.6 names the decision. |

## Design Notes

- **Two steps:** the first resolves a parcel from the file and the blocks, once per file. The second adds the answers of the user, on each change. Both are pure.
- **Source of a value:** each county and locality keeps whether it came from the file, a block or the user. Only a value from the user gets a field in the table.
- **Answers:** one common answer, and own values by the position of the parcel, because numbers can repeat. An own value wins over the common answer. A new common answer drops the blank own values.
- **State:** in `ParcelPreview`, so that a new file, an account switch and a reset discard it without extra code.
- **Crop in one cell:** `Orzoaică, 2026, 12,34 ha`, or the dash.
- **Count of known numbers:** the parcels of the file, not the stored ones: the user checks the file.
- **RO codes:** the warning names each different code of the file once, and the chosen one.
- **Repeated on purpose:** the two season limits, as the ticket asks, kept equal by a test.

## Verification

**Commands:**
- `npx vitest run tests/unit/previewParcels.test.ts tests/unit/importPreview.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; one `@pending` scenario stays skipped.
- `git status --short public/samples` -- expected: no output.

**Manual checks:**
- demo-braila-apia.zip for RO900000001 at 1440 x 900: county, commune and crop for each parcel, and one warning that names the other RO code.
- The real file: 69 parcels, no question, and no warning except for another RO code, checked by counts only. Radu also previews it by hand.
