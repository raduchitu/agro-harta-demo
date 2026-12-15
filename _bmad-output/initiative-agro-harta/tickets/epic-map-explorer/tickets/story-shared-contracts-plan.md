---
title: 'Shared components and contracts are ready for parallel work'
type: feature
ticket: '7'
created: '2026-12-14'
status: done
baseline_revision: '25449843ad4b26eadd6b85bf1255ca3fe2f181d4'
route: full
route_source: auto
risk: high
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-shared-contracts.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-25, E01-REQ-26, E01-REQ-27, E01-REQ-28, E01-REQ-29, E01-REQ-30, E01-REQ-31, E01-REQ-32, E01-REQ-33, E01-REQ-34, E01-REQ-35, INV-3

**Problem:** Epics 2, 3 and 4 will run in parallel and may not change shared files. Those files still lack form components, form rules, the lock for a boundary edit, and several contracts that their stories need.

**Approach:** Add the missing components, rules and contracts. Prove the edit session with a temporary Terra Draw trial. Then freeze the shared files in the architecture document.

## Boundaries & Constraints

**Always:**
- INV-3: Features shall reach the map through the `MapAdapter` interface only.
- The ticket's Notes are binding: the owner decisions and the list "Contracts that this story must add".
- During a boundary edit: the table, client tree, layer toggles and account menu are locked. Pan, zoom, base map, collapse bars and the right panel work.
- The demo data stays identical: the same 7 crops and 5 counties.
- UI text is Romanian, through `t()`.

**Never:**
- No boundary editor (3.1): `startEditSession` is a stub again at the end, and no trial code stays.
- No lasting change to files in the ownership rows of epics 2 to 5, `ClientTree.tsx` included.
- No new components in existing screens, except `ConfirmDialog`. No change to `@pending` tags. No question before a reload or a closed tab.
- Nothing from `private-data/` in code, tests or documents.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list. These rows add detail or stand for a group.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-25 | Field error | Text, select and date field with `error` | Text visible beside the field and set as its accessible description; field marked invalid | None |
| E01-REQ-25 | Tabs | Right arrow on the first; left arrow on it | Second opens; last opens; focus follows | None |
| E01-REQ-25 | Narrow tabs | Six parcel tab names in 320 px | All readable and can be opened | None |
| E01-REQ-25 | Dialog | Open with Enter, press Escape | Closes; focus on the opener | None |
| E01-REQ-25 | Sample page | `/componente`; three accounts | Every shared component shown; no link to it | None |
| E01-REQ-26 | Steps | Scenario D, first F; temporary: company user selects "016" | Pass; the panel shows 016 | None |
| E01-REQ-27 | Trial | Drag a vertex, `replace`, `stop` | New draft per drag; given shape shown; handles gone | None |
| E01-REQ-29 | County codes | `DB`, `B`, `XX`, `constructor` | Dâmbovița, București, none, none; 42 entries | Returns `undefined` |
| E01-REQ-30 | Crop types | List | 10 types, names from AD-13 | None |
| E01-REQ-31 | Import type | Crop; `null`; no `number` | First two compile, third does not | Compile error |
| E01-REQ-32 | Lock | Trial, edit open, then stopped | Four controls ignore mouse and keyboard; work again after | None |
| E01-REQ-33 | Click | Trial: empty map, another parcel | No report; selection stays | None |
| E01-REQ-34 | Leave | Trial: link or Back; cancel, then confirm | Draft stays; then the screen opens, menu works, no further question, no console error | None |
| E01-REQ-34 | Same screen | Trial: "Hartă" link | No question; draft stays | None |
| E01-REQ-35 | Decimal | `30,90`, `30.90`, `5.000,23`, `5.000`; empty, `abc`, `-5` | 30.9, 30.9, 5000.23, 5000; rejected | Returns `null` |
| E01-REQ-35 | Area check | 20.00 and 20.01 on 19.996 ha | Fits; too large | None |
| E01-REQ-35 | Policy term | Starts tomorrow; ends in 31, 30, 0 days; ended yesterday | Not started; active; ends soon, twice; expired | None |
| E01-REQ-35 | Refusal | Each of the three reasons | Reason readable from the error | Typed error |
| AD-10 | Old data | Stored version 1 | New seed | None |

</frozen-after-approval>

## Code Map

- `src/domain/types.ts` -- `COUNTIES` (5) and `CROP_TYPES` (7). Only `generateSeed.ts` and its test use the lists. `domain/` may import only relative files.
- `src/data/generateSeed.ts` -- `random.pick(CROP_TYPES)`: the number of items changes the result.
- `src/domain/coverage.ts` -- `coverageStatus`, `EXPIRY_WARNING_DAYS`, private `daysBetween`. `domain.test.ts` covers it; do not change that behaviour.
- `src/store/types.ts`, `slices/ui.ts`, `createAppStore.ts` -- `UiSlice`, `ImportParcel`, `STORE_VERSION`. `partialize` keeps UI state out of storage.
- `src/app/paths.ts` -- used by `AppShell`, `router`, `RequirePermission`. `NAV_ITEMS` in `AppShell` is an explicit list.
- `src/app/screens/MapExplorerScreen.tsx` -- places the tree, layer controls and table; it unmounts on leaving. `UserMenu.tsx` -- the menu button.
- `src/components/ui/ConfirmDialog.tsx` -- native `dialog`. Keep its props, focus on "Renunță" and one `onClose` per close; `demo-accounts.spec.ts` covers them.
- `src/map/fallback/createFallbackAdapter.ts` -- `onClick`, `startEdit`, `destroy`. `MapView` destroys the adapter when it unmounts.
- Terra Draw 1.40, adapter 1.5: `unregister` calls `map.removeLayer`, so `stop` after `map.remove()` fails. It also checks the number of decimals in coordinates, and ours have about 15.
- React Router 8.5: `useBlocker` works with `createBrowserRouter`, the Back button included.
- `tests/e2e/support/map.ts` -- `parcelCount` is every `role="status"` on the page. `stubTiles` runs only for `@epic-1`, in `epic-1.steps.ts`.

## Tasks & Acceptance

**Execution:**
- [x] Scratchpad -- save `generateSeed` for 2026-06-01 before any change, and compare after the domain task.
- [x] `tests/unit/`, `src/domain/counties.ts` (new), `types.ts`, `src/data/generateSeed.ts`, `createAppStore.ts` -- tests first: county codes and lookup, crop types, own list of 7 demo crops, version 2 -- E01-REQ-29, 30.
- [x] `tests/unit/`, `src/domain/coverage.ts`, `parcel.ts`, `src/lib/format.ts`, `errors.ts` -- tests first: `policyTerm` (also used by `coverageStatus`), area check, date formats, decimal input, `RefusedError` -- E01-REQ-35.
- [x] `src/store/types.ts`, `slices/ui.ts`, `tests/unit/` -- `ImportParcel` with `number` and `crop`; `boundaryEditOpen` with a setter; compile checks with `@ts-expect-error` -- E01-REQ-31, 32.
- [x] `src/lib/paths.ts` (moved), `src/lib/locale.ro.ts`, `package.json` -- paths, crop names, form words, texts of the question; add `@turf/kinks`.
- [x] `src/components/ui/` -- `Button`, `TextField`, `SelectField`, `DateField`, `Tabs`, `Dialog`, `Message`; `ConfirmDialog` on `Dialog` and `Button` -- E01-REQ-25.
- [x] `src/app/screens/ComponentsScreen.tsx` (new), `src/app/locale.ro.ts` (new), `router.tsx`, `i18n.ts`, `tests/e2e/components.spec.ts` (new) -- sample page and its tests -- E01-REQ-25.
- [x] `src/map/adapter.ts`, `createFallbackAdapter.ts` -- no click reports while a session is open; `destroy` ends the session first; a second `stop` does nothing -- E01-REQ-33, 34.
- [x] `MapExplorerScreen.tsx`, `LayerControls.tsx`, `UserMenu.tsx`, `src/app/LeaveEditDialog.tsx` (new) -- lock, question, and clearing the flag on leaving -- E01-REQ-32, 34.
- [x] `tests/e2e/steps/common.steps.ts`, `epic-1.steps.ts`, `steps/README.md`, `support/map.ts` -- company user sign-in, "I select the parcel", tile stub for every scenario, `parcelCount` that ignores other status messages -- E01-REQ-26.
- [x] Trial, temporary: `editSession.ts`, `EditToolbar.tsx` -- run the E01-REQ-27, 32, 33 and 34 cases on the production build, look at screenshots, then restore both files with `git diff` empty for them.
- [x] Architecture document -- AD-3 (two layer rules), AD-5 (trial result and date), File ownership (dated freeze, complete frozen list, test rule, `parcels.ts` to epic 2, `ClientTree.tsx` to epic 4) -- E01-REQ-27, 28.
- [x] This plan, Implementation Notes -- for each story of epics 2 to 4, the files it must change; none may be frozen. A frozen one goes to Radu, not around the rule.
- [x] `README.md`, `HANDOFF.md` -- sample page, tests, story section.

**Acceptance Criteria:**
- E01-REQ-28: Each file in `src/` shall be in a row of epics 2 to 5 or in the frozen list, checked with a script against `git ls-files src`.
- E01-REQ-25: Each component shall have a visible focus and work without a mouse.
- INV-3: `npm run lint` shall report no map SDK import outside `src/map/fallback/`.

## Implementation Notes

- Leave all changes uncommitted. Write statuses only as Radu approved them in the conversation.
- All tasks are done.
- Gates before the review fixes: `npm run check` passes (159 unit tests). `npm run test:e2e`: 81 pass, scenario D and the first scenario F included; 6 scenarios stay skipped as `@pending`.
- Final gates, after the review fixes and the new number rule: `npm run check` passes (179 unit tests); `npm run test:e2e` has 85 passes and 6 `@pending` skips.
- A script compared `src/` with the ownership rows and the frozen list: 105 files, each in exactly one of the two.
- Demo data: `generateSeed` for 2026-06-01 gives a byte-identical file before and after the change.
- Temporary scenario (company user, parcel "016"): passed, then removed.

**Outside the task list:** `Page.tsx` let tall content run out of its white box. The sample page showed it, and epics 2 and 4 could not fix a frozen file, so the box now grows with its content. The other screens keep their size. `Field.tsx` is an internal layout that the text, select and date fields share.

**Existing tests changed:** `generateSeed.test.ts` expects the 5 demo counties by name (E01-REQ-29). `access.test.ts` stores version 1 literally (AD-10). `domain`, `format` and `selection` tests only got new cases. `epic-1.steps.ts` lost its tile stub, which is now in `common.steps.ts`.

**Trial, 2026-12-14, production build, removed afterwards:**

- Each of two drags gave one draft; `replace` gave the rounded original; `stop`, called twice, left no Terra Draw layer.
- Locked by mouse: tree, table, toggles, menu. The Tab key does not reach them. An account menu that was open closes.
- Free: pan, zoom, base map, the bar of the right panel.
- Clicks on another parcel and on an empty place kept the selection.
- Leaving by link and by Back: asked; "Renunță" and Escape kept the draft; confirm opened the dashboard, where the menu worked and nothing asked again. No console error. The "Hartă" link did not ask.
- Both adapter rules are needed: without the click rule the selection moved to parcel 017, and without the stop in `destroy` the dashboard did not open. `fallbackAdapter.test.ts` now tests them with fakes.
- Correction after the review: the trial missed a defect. After Back, "Părăsește harta" often did nothing, because the close of the dialog reset the blocker with an old state. A temporary run without a cancel first left the map in 25 of 48 tries before the fix and in 48 of 48 after it, at normal speed and with the CPU slowed 4 times. Story 3.1 must test this case.
- A second Back within about 20 ms of "Renunță" is ignored without a question. The user stays on the map with the draft.

**Files that each story of epics 2 to 4 must change.** Read from its requirements and stubs. None is frozen. Tests and texts (`locale.ro.ts` of the same folder) are not repeated. Paths are under `src/`.

| Story | Files |
| --- | --- |
| 2.1 | `features/parcel-details/ParcelPanel.tsx`, `GeneralTab.tsx` |
| 2.2 | `features/parcel-details/CropsTab.tsx`, `store/slices/records.ts`, `map/layers/cropStyle.ts`, `map/layers/parcels.ts` |
| 2.3 | `features/parcel-details/TreatmentsTab.tsx`, `store/slices/records.ts` |
| 2.4 | `features/parcel-details/ObservationsTab.tsx`, `store/slices/records.ts` |
| 2.5 | `features/insurance/useInsuranceLayers.ts`, `map/layers/insurance.ts` |
| 2.6 | `features/insurance/InsuranceTab.tsx`, `store/slices/insurance.ts` |
| 3.1 | `features/boundary-editing/EditToolbar.tsx` and a new draft store there, `map/fallback/editSession.ts`, `store/slices/geometry.ts` |
| 3.2 | `features/boundary-editing/EditToolbar.tsx`, `map/fallback/editSession.ts`, `store/slices/geometry.ts` |
| 3.3 | `features/boundary-editing/GeometryTab.tsx`, `useComparisonLayers.ts`, `gis/areaDiff.ts`, `map/layers/comparison.ts` |
| 4.1 | `features/clients/ClientsPage.tsx`, `store/slices/clients.ts` |
| 4.2 | `features/clients/ClientsPage.tsx`, `store/slices/clients.ts` |
| 4.3 | `features/shp-import/ImportPage.tsx`, `gis/shpImport.ts`, `scripts/generate-sample-shp.ts`, `scripts/shapefile.ts`, `public/samples/` |
| 4.4 | `features/shp-import/ImportPage.tsx`, `store/slices/imports.ts` |
| 4.5 | `features/shp-import/ImportPage.tsx` |

## Plan Change Log

- 2026-12-14, after the review, owner decision: `parseDecimal` accepts a Romanian thousands point (`5.000,23` is 5000.23). The decimal row of the matrix changed. It avoids that "5.000" is read as 5 without an error (findings B-1, E-5). It also reverses the advice in B-2: a field is filled with `formatHectares`, because the text `12.345` is now read as 12345. A test checks that what `formatHectares` writes is read back as the same number.

## Review Triage Log

### Pass 1, 2026-12-14, thorough

Verdicts: high 1, medium 9, low 20, false 15, maybe-false 1. 46 findings, no loopback. B = blind, E = edge case, V = verification gap, I = intent.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| E-1 | After Back, "confirm" can cancel the leave | high | patch | Reproduced in a scratch build: 3 of 12 exits failed, and 12 of 12 with a slower CPU. `close` runs before React shows `proceeding`. With a ref: 72 of 72 exits by Back and link. |
| B-1 | `1.294` is read as 1.294, against the comment | medium | patch | True. The owner allows a point as decimal mark, so the behaviour stays; comment and test change. Named to Radu. |
| E-5 | Same as B-1 | medium | patch | Same cause. Refusing three digits after a point would refuse valid decimals. |
| B-2 | No shared way to fill a decimal field | low | reject | `String(value)` gives `30.9`, which the field accepts. A story can format it in its own folder. |
| B-3 | `formatDate('')` throws | false | reject | Records hold a date only after a form checked it; a blank date in a file is an attribute (E04-REQ-26). No caller passes `''`. |
| E-7 | Same as B-3 | false | reject | Same. |
| B-4 | `ConfirmDialog` cannot show a refusal | false | reject | The convention is that the caller catches and shows the message on its screen. An uncaught error is loud. |
| E-11 | Same as B-4 | false | reject | Same. |
| B-5 | No shared texts for the refusal reasons | low | reject | Stories 4.1, 4.2 and 4.4 use one reason each; each has its own text file. |
| B-6 | The fact about a full storage left `HANDOFF.md` | low | patch | True; story 4.4 needs it and no other document has it. |
| B-7 | A partly known crop has no rule | false | reject | E04-REQ-28 needs the code, the season and the area together; otherwise there is no crop. |
| B-8 | "Renunță" is ambiguous in the leave question | low | reject | The other button says "Părăsește harta". A new prop is not worth it. |
| B-9 | Nothing explains the lock | low | reject | Not asked for; the toolbar of story 3.1 shows that an edit is open. |
| B-10 | No lasting test for the lock, the question and the adapter rules | medium | patch, defer | Adapter: V-1. Lock and question: V-2. |
| V-1 | The adapter's session rules have no test | medium | patch | Filed evidence. A unit test with fakes is possible. |
| V-2 | Story 3.1's Verification table does not list the lock and the question | medium | defer | Filed evidence. The ticket gives these tests to story 3.1. In `deferred-work.md`. |
| B-11 | `draft` and `replace` still work on an ended session | false | reject | Terra Draw throws "not enabled" after `stop`, and nothing calls them. |
| E-4 | Same as B-11 | false | reject | Same. |
| B-12 | `Field` has no help text | low | reject | No story asks for one. |
| B-13 | Failed validation moves no focus | low | reject | Not required; the error is the description of its field. |
| B-14 | A `status` that appears with its text may stay silent | maybe-false | reject | Would be low. A test with a screen reader would settle it. |
| B-15 | The `key` rule for `Tabs` is only in `HANDOFF.md` | medium | patch | True. Without the key, a form can be saved on another parcel. |
| B-16 | `Tabs` lacks Home, End and a focusable panel | low | reject | The requirement names the arrow keys only. |
| E-10 | An unknown `selected` makes the tabs unreachable | false | reject | The type allows only ids of the list. |
| B-17 | The sample dialog keeps its text | low | patch | True, and it contradicts `Dialog.tsx`. |
| V-3 | No test closes a `Dialog` through `open` | medium | patch | Filed evidence. |
| B-18 | The coverage gate leaves out `src/lib/` | low | reject | Older than this change. The new functions are tested, and the files are frozen. |
| B-19 | An area of 20.004 ha fits a parcel of 20.00 ha | false | reject | AD-8 asks for exactly this, and the dashboard counts at most the parcel. |
| V-5 | No test of an unrounded entry | low | patch | Filed evidence. |
| V-6 | No policy starts today in the tests | medium | patch | Filed evidence. |
| V-4 | No test that the tab panels stay mounted | medium | patch | Filed evidence. |
| V-7 | No test that the `Page` box grows | low | patch | Filed evidence. |
| V-8 | No test that an error is an `alert` | low | patch | Filed evidence. |
| V-9 | Two older tests keep their own `parcelCount` | low | reject | Those tests show no other message, and the rule on existing tests forbids the edit. |
| B-20 | `HANDOFF.md` copies an old status | low | patch | True. |
| I-5 | Same as B-20 | low | patch | Same. |
| B-21 | The old-version test is weaker | false | reject | Any other version takes the same path, and version 1 stays an old version. |
| E-2 | A question after saving and leaving in one step | false | reject | No story does both at once; saving stays on the map. |
| E-3 | No question before a reload | low | reject | Out of scope by owner decision. |
| E-6 | A number of 309 digits becomes infinite | low | reject | Nobody types it. |
| E-8 | A year can have five digits | low | reject | True, but the proposed limit turns 20266 into 0266. The form must check the date. |
| E-9 | A select hides an unknown value | false | reject | The type allows only values of the list. |
| I-1 | "Edit is open" is two signals | false | reject | The ticket decides it: story 3.1 sets the flag. In `HANDOFF.md`. |
| I-2 | The trial record leaves out some controls | low | reject | Checked now, see below. No code defect. |
| I-3 | `Page.tsx` changes existing screens | false | reject | No new component; same size for existing content. Named to Radu. |
| I-4 | The parcel step checks the row, not the panel | false | reject | The panel follows the same selection, and `parcel-table.spec.ts` covers it. |

**Second trial, 2026-12-14, in a scratch copy:** the three collapse bars, the base map and the right panel work during an edit. Real clicks do not reach the tree and the table, and Tab skips them. After `stop`, the tree, table, toggles, menu and map clicks work again. A second `startEdit` ends the first session. Cancel, by button and Escape, keeps the draft after Back and after a link. No console error.

## Design Notes

- **Two rules that the ticket does not name:** the adapter ends an open session in `destroy`, because React destroys the map before the editor can call `stop`. `Message` uses `role="alert"` for errors and `role="status"` otherwise, so the shared test helper must look for the parcel count only.
- **Lock:** the table and the tree sit in a wrapper with `inert` and less opacity. A disabled `fieldset` would leave the click on a table row active, and `ClientTree.tsx` stays untouched. The layer checkboxes and the menu button use `disabled`. `app/` reads the flag; `LayerControls` gets a prop.
- **Question:** `useBlocker` asks only when the path changes. It sits in the map screen, where the edit lives. The dialog closes after "confirm" too, so `onClose` may reset the blocker only while it is still `blocked`.
- **Fields:** each takes `label`, `error` and a value callback, and passes other native attributes through, so a later story does not need a new prop in a frozen file.
- **Tabs:** every panel stays mounted and hidden, like the map panels, so a half-filled form survives a change of tab. The names wrap in a narrow panel.
- **Date field:** the native input. The browser's language, not the page, decides how it shows the date.
- **Freeze and epic 5:** stories 5.3 and 5.4 will need frozen files (`ParcelTable.tsx`, `createMapAdapter.ts`). That is allowed as coordinated work, because epic 5 starts after epics 2 to 4.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: existing and new browser tests, scenario D and the first scenario F pass; 6 scenarios stay skipped.
- `git diff --stat` -- expected: no file of epics 2 to 5 changed.

**Manual checks:**
- Sample page at 1440 x 900 with the keyboard only; the six tabs in 320 pixels.
- Screenshots of the trial: handles, lock, question.
