---
title: 'Users confirm an import and see the parcels'
type: feature
ticket: '4'
created: '2026-12-16'
status: done
baseline_revision: '0a395c1ee6cb7e0dcd2b3ccfb9f6f400db05a454'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-confirm-import.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/a-register-and-import.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-15, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-21, E04-REQ-31, E04-REQ-46, INV-1, INV-2

**Problem:** The import screen previews a file but stores nothing, so scenario A stops before its last two steps. An administrator must also leave the screen to register a new RO identifier.

**Approach:** Implement `confirmImport` in the store. The preview gets a confirm button, and after the import a message with a link to the map replaces it. Administrators get a field for a new RO code below the two choices.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): the action first requires `shp.import`, then an RO identifier in the user's scope. The screen reads through `@/store` only.
- INV-2 (both geometries kept): the file's boundary is `geometryOriginal`; `geometryModified` is `null`.
- The ticket's requirements, boundaries and Notes are binding. UI text is Romanian, through `t()`.

**Never:**
- No change to a frozen file, the stored data format or `STORE_VERSION`.
- No list of earlier imports (4.5).
- No message for a full storage outside an import (AD-10).
- No changed expected result in an existing test.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These rows add to it.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-15 | Blank answer | Only spaces as the locality of one parcel | Confirm is disabled | None |
| E04-REQ-18 | Same file twice | Import it again for the same RO identifier | The preview warns about known numbers; a second import and its parcels are added | None |
| E04-REQ-18 | Next file fails | After an import, choose a damaged file | The result is gone; the problem shows | None |
| E04-REQ-20 | Retry | Storage refuses, then accepts; confirm again | Stored once; the message is gone | None |
| E04-REQ-20 | Another storage error | Store: `setItem` throws something other than a quota error | Memory as before | The same error is thrown again |
| E04-REQ-46 | Another client | Type a bad code, save, choose another client | The field is empty, without a message | None |

</frozen-after-approval>

## Code Map

- `src/store/slices/imports.ts` -- the stub. `slices/clients.ts` and `records.ts` show the pattern: check, build, one `set`.
- `src/store/guards.ts`, `types.ts`, `src/auth/permissions.ts`, `src/lib/errors.ts`, `ids.ts` -- frozen; `requirePermission` (returns the user), `canAccessOwner`, `ImportRequest`, `ImportParcel`, `RefusedError('storageFull')`, `newId`.
- Zustand `persist`: `set` changes the memory first, then calls `setItem`, which can throw.
- `src/features/shp-import/ImportPage.tsx` -- `FileState` in `ImportForm`; a new file leaves the `ready` step, which unmounts `ParcelPreview`. `useDataSession` discards the form when the `physicalBlocks` table is replaced, so the store must keep that reference.
- `src/features/shp-import/ParcelPreview.tsx` -- `applyAnswers(...)` and `warnings` are what the request needs. The answers live here, so a refused import keeps them while this stays mounted.
- `src/features/shp-import/previewParcels.ts` -- `RO_CODE`, `PreviewParcel`. `checkParcels` compares codes of the file exactly: do not change that.
- `src/features/clients/RoIdentifierForm.tsx`, `roCode.ts` -- pattern for the field and its two messages. Do not import them outside a test (AD-11).
- `src/store/slices/ui.ts` -- frozen; `setClientFilter` clears a parcel outside the filter, `setLayerVisible`. No parcel form is open on the import screen, so neither asks. The map screen clears the table filters when it closes.
- `src/lib/paths.ts` -- `PATHS.map`; React Router `Link`.
- `tests/e2e/support/map.ts` -- frozen; `drawnOnMap`, `parcelCount`, `tableRows`, `client`. `shp-import.spec.ts` has `expectFittedParcels` as a pattern for "the map fits".
- `tests/e2e/shp-import.spec.ts` -- "a client without an RO identifier gets a message" reads the first words of `noRoIdentifier` as administrator.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/confirmImport.test.ts` (new), `src/store/slices/imports.ts` -- tests first, for every "Unit" case of the ticket and the matrix; then the action. Remove the `v8 ignore` pair and the `TODO`.
- [x] `tests/unit/importRequest.test.ts` (new), `src/features/shp-import/previewParcels.ts` -- pure: the `ImportParcel` list, or `null` while a location is missing; the format check of a typed code. One table of codes runs through this check and `checkRoCode`.
- [x] `src/features/shp-import/ParcelPreview.tsx`, `ImportPage.tsx`, `ImportResult.tsx` (new), `locale.ro.ts` -- confirm button below the table, message for a full storage beside it, result with the link. Remove `TODO(4.4)`.
- [x] `src/features/shp-import/NewRoIdentifier.tsx` (new), `ImportPage.tsx`, `locale.ro.ts` -- field and button, only with `clients.manage` and a chosen client; two texts for a client without an RO identifier.
- [x] `tests/e2e/support/clients.ts`, `clients.spec.ts`, `client-access.spec.ts`, `support/import.ts` -- move the helpers for the client and RO forms; `chooseRoIdentifier` also finds codes that the browser stores. No expectation changes.
- [x] `tests/e2e/confirm-import.spec.ts` (new) -- every "E2E" row of the ticket and the matrix rows about the screen.
- [x] `tests/e2e/steps/epic-4.steps.ts`, `features/a-register-and-import.feature` -- steps A2, A3, A4, A7 and A8; remove `@pending` and `TODO(4.4)`.
- [x] `README.md`, `HANDOFF.md` -- the import, the new field and the tests; a section for story 4.4 with what 4.5 needs.

**Acceptance Criteria:**
- E04-REQ-18: The result shall name the RO identifier of the stored import, also after another client is chosen.
- E04-REQ-20: WHEN an import is refused, the message shall say that nothing was stored and what the user can do.
- E04-REQ-46: WHEN a refused code is changed, the message shall disappear or follow the new code.
- All existing tests shall pass with the same expected results.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`, and the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted, and do not change the status in this file. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

One independent reviewer, by inspection only. 0 high, 1 medium, 1 low, 0 false, 1 maybe-false. No intent gap, no loopback.

QR = Quick review.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| QR1 | The restore after a full storage can fail too, so the user gets the raw error and no message (E04-REQ-20) | medium | Patch | Reproduced with a unit test: `addRoIdentifier` fails on a full storage but leaves the code in memory, and the import for that code then throws `QuotaExceededError`. The design note about an accepted limit was too narrow and is corrected. |
| QR2 | Firefox may report a full storage under the name `NS_ERROR_DOM_QUOTA_REACHED`, which the store does not count | maybe-false (medium if true) | Defer | Firefox used that name in the past. One web search did not settle what current versions throw, and Firefox is not installed here. Entry in `deferred-work.md`. |
| QR3 | The link to the map, opened in a new tab, shows the map without the client filter | low | Reject | True: the filter is never stored in the browser, as for every other screen. A normal click works. The fix needs the filter in the address or a button instead of the link that the ticket names. |

## Design Notes

- **Full storage:** restore the same `data` object, so that nothing on the screen restarts.

  ```ts
  try {
    set({ data });
  } catch (error) {
    // The memory changed before the browser refused the data, so restore it. This also writes to
    // the storage, and a failure of that write must not hide the first error.
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new RefusedError('storageFull');
    }
    throw error;
  }
  ```
- **Restore that fails:** an earlier save outside an import can have failed, so the memory can be larger than what the browser has. The restore then fails to write too. The memory is correct by then and the browser keeps its old text, so the user still gets the message. The review corrected this; the plan had accepted the raw error.
- **Confirm once:** the result replaces the preview in the same click event, so a second click finds no button. The button is below the map and the table and the result is at the top, so that the second click does not hit the link.
- **Who checks the code:** the screen checks the format. The store corrects the typing and refuses duplicates; the screen catches `RefusedError('duplicate')`, so that this rule is not repeated a third time.
- **Map link:** a `Link` whose click sets the client filter and turns the layer on, then navigates.

## Verification

**Commands:**
- `npx vitest run tests/unit/confirmImport.test.ts tests/unit/importRequest.test.ts tests/unit/previewParcels.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped as `@pending`.

**Manual checks:**
- Scenario A by hand at 1440 x 900, with the new RO code entered once on the clients screen and once on the import screen.
- The confirm button, the result, the full-storage message and both code messages at 1440 x 900.
