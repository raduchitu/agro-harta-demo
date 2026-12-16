---
title: 'Users upload an SHP file and preview it'
type: feature
ticket: '3'
created: '2026-12-16'
status: done
baseline_revision: '3b45654907bd6cc7a7f5a9de64e16cb743f182e8'
route: full
route_source: auto
risk: high
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-upload-and-preview.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/a-register-and-import.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-16, E04-REQ-17, E04-REQ-25, E04-REQ-26, E04-REQ-27, E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35, E04-REQ-40, E04-REQ-45, INV-1, INV-3, INV-6

**Problem:** The import screen is a placeholder and `parseShpZip` a stub. A wrong reading would put parcels in the wrong place or show damaged data without a sign.

**Approach:** A parser in `gis/` turns a ZIP into parcels in WGS84, or stops with a reason. The import screen asks for client and RO identifier, takes one file, and shows warnings, a map and a table. Nothing is stored.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): clients and RO identifiers come from `useScopedData` only.
- INV-3 (adapter only): the preview map is a `MapView` with a `PolygonLayer`.
- INV-6 (correct position): every Stereo 70 file goes through `stereo70ToWgs84`, never through its `.prj` or the projection in shpjs.
- The ticket's requirements, boundaries, Notes and known limits are binding. UI text is Romanian, through `t()`.

**Never:**
- No change to a frozen file, or to the bytes of the three existing samples.
- No RO code, name or shape from `private-data/` in code, tests, samples, documents or output.
- No location, crop or RO code warning (4.6); no confirm button, stored import or new RO identifier (4.4); no history (4.5).
- No change to an existing test, except those listed under Tasks.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These rows add to it or make it exact.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-11 | Stereo 70 `.prj` | ESRI or OGC text, either datum name, with or without `TOWGS84` | Same position, no warning | None |
| E04-REQ-33 | Other geographic system | `.prj` of ETRS89 or Pulkovo in degrees | Converted, with the warning | None |
| E04-REQ-13 | Not polygons | Points, lines, multipatch, no rows | No preview | "No polygons" |
| E04-REQ-34 | `.dbf` header that shpjs would misread | Header length other than 33 + 32 per column | No preview | "`.dbf` cannot be read" |
| E04-REQ-25 | Cut-off letter | UTF-8 text cut in the middle of a letter at the end of its column | Still read as UTF-8 | None |
| E04-REQ-27, 35 | Row numbers with a gap | Three rows without numbers, the second without a boundary | Numbers 1 and 3 | Warning: 1 row |
| E04-REQ-10 | Boundary with heights | PolygonZ file | Two coordinates per point | None |
| E04-REQ-10 | Second file | Open preview, then a file that fails | The message only; the old preview is gone | Another file can be chosen |
| E04-REQ-10 | Drop without RO identifier | Drop a file on the screen | Nothing is read; the browser does not open the file | None |

</frozen-after-approval>

## Code Map

- `src/gis/shpImport.ts` -- stub in a `v8 ignore` pair, in this epic's row. The frozen `store/types.ts` imports `ParsedParcel` and adds `number`, so a `number: string` there is compatible. Nothing imports `ParsedShp` yet.
- `src/gis/projection.ts` -- frozen; `stereo70ToWgs84`.
- `src/lib/errors.ts` -- frozen; `RefusedError` is the pattern for an error with a `reason`.
- `node_modules/shpjs/lib/`, `node_modules/parsedbf/index.js` -- `parseShp` and `parseDbf`, without a `.prj`. Header type 31 is read as points; the first data row is assumed at 34 + 32 per column.
- `src/features/shp-import/ImportPage.tsx`, `locale.ro.ts` -- placeholder with three sample links. The route guard for `shp.import` exists.
- `src/map/index.ts` -- `MapView` (pass memoised layers), `boundsOf`, `IS_DEMO_MAP`. `ExplorerMap.tsx` shows the use and the "Hartă demo" label.
- `src/components/ui/` -- `Page`, `SelectField`, `Message`, `Button`. `GeneralTab.tsx` -- `IMPORTED_NUMBER` and the dash rule.
- `src/store/` -- `useScopedData`, `useCurrentUser`, `usePhysicalBlocks` (a new table means a reset).
- `scripts/shapefile.ts`, `scripts/generate-sample-shp.ts` -- the writer and the samples; unit tests can use the writer too.
- `tests/e2e/support/map.ts` -- frozen; `stubTiles`. `demo-accounts.spec.ts` -- account switch and reset, as patterns.

## Tasks & Acceptance

**Execution:**
- [x] `scripts/shapefile.ts`, `scripts/generate-sample-shp.ts`, `public/samples/demo-braila-apia.zip` -- date columns, optional `.cpg`, the new sample as the ticket describes. Run `npm run data:shp` before and after: the three old files stay identical in git.
- [x] `tests/unit/shpImport.test.ts`, `src/gis/shpImport.ts` -- tests first, for every "Unit" row of the ticket and the matrix; then the parser. Remove the `v8 ignore` pair.
- [x] `tests/unit/importPreview.test.ts`, `src/features/shp-import/importPreview.ts` -- pure code: warning texts and cell texts.
- [x] `src/features/shp-import/ImportPage.tsx`, new components beside it, `locale.ro.ts` -- client and RO identifier, file button and drop zone, progress, messages, preview with map and table, four sample links.
- [x] `tests/e2e/shp-import.spec.ts` (new) -- every "E2E" row of the ticket and the last two matrix rows.
- [x] `tests/e2e/steps/epic-4.steps.ts` (new), `a-register-and-import.feature` -- steps A5, A6 and the second scenario; move `@pending` to the first scenario.
- [x] Existing tests, only these two: `sampleShp.test.ts` (four files; the new one lies outside every block and has no `.cpg`) and `smoke.spec.ts` (four links).
- [x] `README.md`, `HANDOFF.md` -- the import preview and the new sample; a section for story 4.3 that also names what 4.6 and 4.4 need.

**Acceptance Criteria:**
- E04-REQ-11: One corner of each sample file shall lie within 1 m of a reference position calculated with PROJ, not with proj4.
- E04-REQ-10: At 1440 x 900, a file with 18 columns and 69 rows shall scroll inside the table, not widen the screen.
- E04-REQ-40: WHEN a file that is still being read finishes after a switch or a reset, the import screen shall stay empty.
- All other existing tests shall pass without a change.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`, and the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted, and do not change the status in this file. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.
- A subagent implemented it and fixed the review findings. The diff was read, and `npm run check` and `npm run test:e2e` were run again after the fixes and the two decisions below: 565 unit tests and 267 browser tests pass; 1 `@pending` scenario is skipped. No frozen file changed.
- Beyond the plan: a `.dbf` whose row length does not match its columns is refused, and so is a `.shp` from which shpjs drops a part. Dates and numbers are read from the raw text of the `.dbf`, so the note in the ticket about local time no longer matters.
- Radu decided after the review: `parcel_nr` counts in capital letters too, and a very old date counts as missing. The limit of 1 January 1900 is the implementer's choice: the forms use 2000, but a file can hold a real older date.
- The real file gives 69 parcels, no skipped row and no warning. Radu previewed it on 2026-12-16: the parcels lie on the fields and follow their direction, seen at a scale of about 1 km.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, thorough

Lenses: B = blind-hunter, E = edge-case-hunter, V = verification-gap, I = intent-alignment. "Tried" means reproduced with the real parser on 2026-12-16. No intent gap, no plan change, nothing deferred. Patches: P1 cells, P2 lost part, P3 to P7 missing tests, P8 texts. All eight are fixed; the fixes had no second review by the lenses.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| B1, E3 | An impossible date becomes another date | medium | P1 | Tried: 2026-02-31 gives 2026-03-03, 2026-00-00 gives 2025-11-30, year 0026 gives 1926. AD-13: a value that cannot be used counts as missing. |
| E4, B11a | A number with a decimal comma loses its decimals | medium | P1 | Tried: `12,5` gives 12. Same cause as B1: shpjs reads a cell loosely. |
| B11b | Whole numbers above 2^53 lose digits | low | Reject | True, but no AD-13 column comes near 16 digits; `AttributeValue` has no other number type. |
| B2, E17, I6 | Parts in opposite directions: one part is lost without a sign | medium | P2 | Tried: two rings in, one out, `skippedRows` 0. The Intent says "or stops with a reason", and the matrix already refuses a `.dbf` that shpjs would misread. |
| B3, E5 | A ring of 1 to 3 points stays beside a good ring | low | Reject | Tried: true. It has no area and draws nothing; a file needs one good and one broken ring in the same row. |
| B4 | An error that is not a `ShpImportError` leaves the screen reading | false | Reject | Every call that can throw in `parseShpZip` is inside `attempt` or `catch`. No input was shown to get past them. |
| B5, E14 | Parsing blocks the page; no size limit | low | Reject | True. The real file has 69 rows and 18 kB of shapes. A limit needs a number and a text that nobody asked for. |
| B6 | The table renders every row, again for each choice | low | Reject | True, and not noticeable at 69 rows. |
| B7, E9 | A row number can equal a number from the file | low | Reject | Tried: true. E04-REQ-27 and its blank-number case ask for exactly this; the table shows the blank `parcel_nr` beside it. |
| B8, E10 | `PARCEL_NR` is not recognised | low | Fixed | Tried: true. First rejected, because the ticket leaves other column names to a second real file. Radu then decided to accept capital letters. |
| B9, E6 | Windows-1250 column names are damaged when all cells are plain ASCII | low | Reject | Tried: true, but it needs a Romanian letter in a column name and none in any cell; the damage is visible. |
| B10, E8 | A letter cut off by the column shows as `�` | low | Reject | Tried: true. The letter is lost in the file; the sign says so, and removing it would hide that. |
| B12a | The drop zone says "choose first" for a client without a code | false | Reject | The message above it explains the case, and choosing another client is the way on. |
| B12b | A file that the browser cannot open is called an unreadable ZIP | low | Reject | True; it needs a file deleted between choosing and reading. |
| B13 | Focus is lost while reading; no `scope`; hint not linked | low | Reject | A browser gives `th` in `thead` the column role. The rest is true and small; the redesign after the demo covers the look and use of the screens. |
| B14 | The README omits the text encoding and two limits | low | P8 | True. |
| B15 | The "still being read" test waits a fixed 500 ms | low | Reject | True; reading takes a few milliseconds. The parser gives the page no other signal. |
| E1 | Rows marked as deleted are shown | low | Reject | A known limit in the ticket, which the plan makes binding. The README will say so (P8). |
| E2 | A blank yes/no value reads as "Nu" | low | Reject | The same: a known limit in the ticket. |
| E7 | ISO-8859-2 keeps the letters with a cedilla | low | Reject | The ticket limits the change to Windows-1250. |
| E11 | A `.prj` with another name counts as missing | low | Reject | Tried: true. The warning still appears and asks to check the position. |
| E12 | A macOS `._` file outside `__MACOSX` gives "several layers" | low | Reject | Tried: true. The file is refused, not misread, and Finder uses the folder. |
| E13 | Changed bytes in a ZIP pass, because fflate checks no CRC | low | Reject | True from its source. Needs a damaged download that still unpacks. |
| E15 | Dragged text is refused on the whole screen | low | Reject | True; the screen has no text field. |
| E16 | Columns named with digits come first | low | Reject | A known limit in the ticket. |
| V1 | No test for the four limits of Romania | medium | P3 | Filed evidence. |
| V2 | No test for a polygon record without a usable ring | medium | P4 | Filed evidence. |
| V3 | No test for PolygonM | low | P5 | Filed evidence. |
| V4 | No test that the preview shows the satellite image | low | P6 | Filed evidence. |
| V5 | No test for a yes/no column | low | P7 | Filed evidence. |
| I1, I2, I4, I5 | Some warnings, dashes and refusals are not seen in a browser | false | Reject | The ticket asks for "Unit" there, or the browser tests cover the message with another file. |
| I3 | The place on the map is not checked against the ground | low | Reject | True. Parser positions are checked against PROJ, and the map code is the same as in the explorer. Radu checks the real file by hand. |
| I7 | Stereo 70 in feet goes through its `.prj` | false | Reject | It is another system; the warning appears. |
| I8 | The ETRS89 and Pulkovo tests pass without a conversion | false | Reject | Without `TOWGS84` the correct result of proj4 is the same numbers, so there is nothing else to see. |
| I9 | Step A5 knows only the RO codes of the demo data | false | Reject | The first scenario waits for story 4.4; HANDOFF and a TODO say so. |
| I10 | The progress test covers the reading only | low | Reject | See B5. |
| I11, I12, I13 | The row length is checked too; rings without four points count as no boundary; a cut-off `.shp` names the row count | false | Reject | Each gives a specific message or the warning that the ticket asks for. |
| I14 | `sown_on` and `obs` are not AD-13 columns, but two comments say so | low | P8 | True; the sample needs a date column. |

## Design Notes

- **Result of the parser:** `fileName`, `crsSource`, `skippedRows`, `dateColumns`, and `parcels` with `number`, `geometry`, `attributes`. It replaces `warnings: string[]`, because `gis/` has no texts. `dateColumns` tells the preview which ISO texts are dates, so that it never guesses from a text column.
- **Errors:** one `ShpImportError` with a `reason`; the screen has one text per reason. Anything that shpjs, fflate or proj4 throws gets the reason of the file that was being read. proj4 throws plain strings for some texts.
- **Stereo 70 is recognised by its parameters,** not by its name: stereographic, 46 and 25 degrees, scale 0.99975, 500000 twice, Krasovsky, metres. Tried 2026-12-16 with proj4: ESRI and OGC texts with both datum names give these values; ETRS89 and Pulkovo in degrees do not count as WGS84.
- **Text:** the importer chooses the encoding itself and always passes it to `parseDbf`. `.cpg` names such as `1250` and `ANSI 1250` count as known. The UTF-8 check looks at the text columns only, because the header and the row counts are binary.
- **Layer:** one `.shp` outside `__MACOSX`; its `.dbf`, `.prj` and `.cpg` have the same path and name, in any case.
- **Discard:** the form is a child of `ImportPage` with a `key` that changes with the account and with the table from `usePhysicalBlocks`. The remount also drops a file that is still being read.
- **Repeated on purpose:** the number format of `GeneralTab.tsx`. Features may not import each other, and `lib/format.ts` is frozen.
- **Map style:** a light fill in the colour of the parcel outline, so that the satellite image shows whether the position is right. No legend, no blocks, no selection.
- **Slow reading in tests:** hold `Blob.prototype.arrayBuffer` in the page until the test releases it.

## Verification

**Commands:**
- `npx vitest run tests/unit/shpImport.test.ts tests/unit/importPreview.test.ts tests/unit/sampleShp.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, the second scenario A included; one `@pending` scenario stays skipped.
- `git status --short public/samples` -- expected: only the new file.

**Manual checks:**
- Preview each of the four samples at 1440 x 900 with real tiles.
- The real file: 69 parcels, no warning, checked without writing its content anywhere. Radu checks the position by hand.
