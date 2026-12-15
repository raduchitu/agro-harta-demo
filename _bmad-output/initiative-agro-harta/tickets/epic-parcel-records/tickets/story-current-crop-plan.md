---
title: 'Users assign the current crop'
type: feature
ticket: '2'
created: '2026-12-15'
status: done
baseline_revision: '61c726a75b0570134bd824e473dedb64ad223ec4'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-current-crop.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/c-agricultural-data.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-25, E02-REQ-26, E02-REQ-27, E02-REQ-29, INV-1

**Problem:** The tab "Culturi" is empty and `saveCrop` is a stub, so nobody can record a crop. All parcels have one colour on the map, so crops cannot be compared there.

**Approach:** The tab lists every recorded crop and has one form to add or edit a crop. The store saves it after the access checks. The parcel layer gives each crop type its own colour, and its legend lists the current crops of the client selection in place of "Parcele".

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): read through the hooks of `@/store`; `saveCrop` checks access before any change.
- The ticket's requirements, boundaries and Notes are binding.
- Only `currentCrop` chooses the current crop.
- UI text is Romanian, through `t()`.

**Never:**
- No change to a frozen source file, the parcel outline, the selection highlight or the layer order.
- No deletion of a crop. No content in the other tabs (2.3, 2.4, 2.6). No coverage layer (2.5).
- `@pending` stays on scenario C: story 2.4 completes it and writes its steps.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These are its main groups.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-04 | Replace | 016: "Rapiță" as this year's main crop | One main record this year; tab, general tab, table and map agree, also after a reload | None |
| E02-REQ-04 | Second crop | 016: "Porumb" as this year's second crop, 15,40 ha | Saved; it is the current crop and is listed above "Grâu" | None |
| E02-REQ-04 | Edit | Edit a saved crop | Season and kind are disabled | None |
| E02-REQ-04 | Empty form | Save | Nothing saved | Four messages, each names its field |
| E02-REQ-05 | Legend | Farmer; parcel layer on | Exactly "Grâu", "Porumb", "Orz", no "Parcele" | None |
| E02-REQ-05 | No crop | A selected client's parcel without a crop | Own colour and own entry | None |
| E02-REQ-06 | Area | 100 ha on 016; `0`; `0,001`; `abc` | Nothing saved | Error at the area |
| E02-REQ-07, 26 | Refusal | Foreign parcel; no permission; crop id of another parcel | Data unchanged | `AccessDeniedError` |
| E02-REQ-25 | Read-only | User without `parcels.editRecords` | Crops without controls | None |
| E02-REQ-27 | Season | 1999; the year after next; `abc`; `2025,5` | Nothing saved | Error at the season |
| E02-REQ-29 | Unsaved input | Changed form; each way out | One question; cancel keeps the input, confirm discards it | None |
| E02-REQ-29 | Open form | Edit this year's crop | Other add and edit controls are disabled until save or cancel | None |

</frozen-after-approval>

## Code Map

- `src/store/slices/records.ts` -- stubs inside a `v8 ignore` pair. Guard: `requireParcelAccess` in `store/guards.ts`. Ids: `newId` in `lib/ids.ts`.
- `src/features/parcel-details/CropsTab.tsx` -- stub, already wired in `app/parcelTabs.ts` for both screens. `ParcelPanel` gives the tabs a `key` per parcel, so a form goes with its parcel.
- `src/features/parcel-details/locale.ro.ts` -- texts. Crop names are in `common:crop.*`; "Adaugă", "Modifică", "Salvează", "Renunță" are in `common`.
- `src/map/layers/cropStyle.ts`, `parcels.ts` -- one style and the entry "Parcele" today. `parcelsLayer` already receives the parcels of the client selection and the crops.
- Reuse, frozen: `components/ui/` (`PanelSection`, `TextField`, `SelectField`, `Button`), `parseDecimal` and `formatHectares`, `today`, `exceedsArea` and `currentCrop`, `CROP_TYPES` and `CROP_KINDS`, `useUnsavedForm`, `usePermission`, `useScopedData`, `useParcelSummaries` (parcel area).
- Form pattern: `SampleForm` in `app/screens/ComponentsScreen.tsx`. Pure helper beside a feature: `map-explorer/parcelRows.ts`.
- `tests/e2e/parcel-details.spec.ts` -- `openMapWithAttributes` shows how to store changed data. `SEED` has a fixed date: generate stored crops for today.
- `tests/e2e/support/map.ts` -- `drawnOnMap` finds outlines and highlight by colour limits.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/records.test.ts` (new), `src/store/slices/records.ts` -- tests first: save, replace, second crop, refusals. Narrow the `v8 ignore` pair to the remaining stubs.
- [x] `tests/unit/cropForm.test.ts` (new), `src/features/parcel-details/cropForm.ts` (new) -- tests first: the order of the list, and the checks of the form values -- pure code, because Vitest covers no React.
- [x] `src/features/parcel-details/CropsTab.tsx`, `locale.ro.ts` -- list, empty text, form, unsaved report.
- [x] `tests/unit/cropStyle.test.ts` (new), `src/map/layers/cropStyle.ts`, `parcels.ts` -- tests first: 11 different fills, one outline, legend from the parcels of the layer.
- [x] `tests/unit/legend.test.ts`, `tests/e2e/map-layers.spec.ts` -- change only the expected legend entries (known change in the ticket).
- [x] `tests/e2e/crops.spec.ts` (new) -- every "E2E" case of the ticket, with the colour of a parcel read from the map.
- [x] `README.md`, `HANDOFF.md` -- the tab, the colours, the tests; a section for story 2.2 with what 2.3, 2.5 and 2.6 can reuse.

**Acceptance Criteria:**
- E02-REQ-05: On satellite, street and off, neighbouring parcels with different crops shall be told apart, and the highlight and the block outline shall stay visible (by eye).
- E02-REQ-05: At 1440 x 900 with all panels open, the legend shall be completely visible and cover no other label.
- The other existing tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted, and leave the statuses of the plan and the ticket as they are. Tick each task off here when it is done. Keep trial scripts and screenshots outside the repository.

- Radu approved the plan, and later the status `done`, on 2026-12-15. The commit is Radu's. A subagent implemented it; the diff was read and the gates were run again afterwards.
- No frozen source file changed. Existing tests changed only in the expected legend entries: `tests/unit/legend.test.ts` and `tests/e2e/map-layers.spec.ts`. The colour limits in `tests/e2e/support/map.ts` did not change.
- The fill opacity of the parcels went from 0.35 to 0.75. Rapeseed and alfalfa are green and sunflower is red-brown: the Design Notes ask to stay away from these colours, but eleven fills that can be told apart need them. Story 2.5 must check its colours over these three crops.
- Checked by eye on screenshots of the production build at 1440 x 900: ten crops and a parcel without a crop on the three base maps, a selected parcel, the legend with 12 entries, and the form with its four messages.
- Known limit: the form shows an area at two decimals, so saving an edit also rounds an area that was typed with more.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

Verdicts: 2 low. The reviewer read the code and ran no tests.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| The comment in `cropStyle.ts` and `HANDOFF.md` say that the fills avoid the insurance colours, but rapeseed and alfalfa are green and sunflower is red-brown | low | Patched | True. Both texts are corrected and the colours stay: the ticket asks only to keep those colours in mind, and story 2.5 checks its colours over every crop. |
| An edit of the notes alone rounds a stored area to two decimals | low | Rejected | True, but it needs an area typed with three or more decimals. The change is at most 0.005 ha, every screen and check uses two decimals, and the fix adds a branch. Listed as a known limit. |

## Design Notes

- **Saving:** the pair season and kind decides which record is replaced. A saved crop keeps the id of the record it replaces; every other record with the same pair goes. A crop id that is unknown or belongs to another parcel gives `AccessDeniedError`, so ids cannot be probed.
- **Form:** one form above the list, for both add and edit, so `useUnsavedForm('crop', …)` is called once. A new form starts empty, also season and kind, because the ticket expects four messages. Fields hold text; "unsaved" compares it with the starting text.
- **Zero area:** `exceedsArea(area, 0)` already means "above zero after rounding to two decimals", so no second rounding rule is needed.
- **Legend:** built in `parcelsLayer` from the same `currentCrop` results as the fills, in the order of `CROP_TYPES`, with "Fără cultură" last. Without parcels it is empty.
- **Colours:** stay away from magenta (outline), cyan (highlight), yellow (blocks) and the green, red and orange of story 2.5. The fill may become less transparent. Prefer fills that fit the present limits of `drawnOnMap`; change that helper only if none do, and list it here.

## Verification

**Commands:**
- `npx vitest run tests/unit/records.test.ts tests/unit/cropForm.test.ts tests/unit/cropStyle.test.ts tests/unit/legend.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; 6 `@pending` scenarios stay skipped.

**Manual checks:**
- Screenshots at 1440 x 900: the three base maps with all ten crops and one parcel without a crop, a selected parcel, the legend, and the form in the right panel.
