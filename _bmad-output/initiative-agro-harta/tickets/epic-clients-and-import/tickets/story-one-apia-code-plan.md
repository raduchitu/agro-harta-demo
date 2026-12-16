---
title: 'Each client has one APIA code, and the import shows its destination'
type: feature
ticket: '7'
created: '2026-12-16'
status: done
baseline_revision: '7d786176248c555830ea602d1bf46a953f570303'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-one-apia-code.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - docs/spec/agro-harta-spec.md
  - tests/e2e/features/a-register-and-import.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-06, E04-REQ-46, E04-REQ-51, E04-REQ-52, E04-REQ-53, E04-REQ-54, E04-REQ-55, E04-REQ-56, E04-REQ-57, E04-REQ-58, INV-1, INV-5

**Problem:** A client can get several RO codes, although APIA gives one per CUI or CNP, and a typing mistake in a code stays forever. After a change of the client, an open preview can be imported for the wrong one without a sign.

**Approach:** One rule in `domain/` checks every code, and the store allows one code per client and corrects an unused one. The import screen chooses the only code, shows the destination above the confirmation, and asks for an acknowledgment when the client is not the one of the file.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): `correctRoIdentifier` first requires `clients.manage`. Screens read through `@/store` only.
- INV-5 (deterministic data): the demo data changes only as the ticket's "Boundary, demo data" row says.
- The ticket's requirements, Notes and Romanian texts are binding. UI text goes through `t()`.
- An existing test changes only as the ticket's section "Changed test expectations" lists. One more needs a reason R1 to R6 and a line in this plan; without such a reason, stop and ask Radu.

**Never:**
- No frozen file beyond the architecture section "Approved on 2026-12-16 for story 4.7". No change of `STORE_VERSION`, stored data, sample files or feature files.
- No code taken from the file (4.8), no list of imports (4.5), no correction of a used code and no merge (`deferred-work.md`).
- No rename of `RoIdentifier` or other names in the code.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These rows add to it.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-06 | Small letters in the file | `farm_id` " ro900000001 " and "ro900000005", RO900000001 chosen | Only RO900000005 is named in the warning | None |
| E04-REQ-46 | The user moved on | A code is stored while a file is read; the user then focuses another control | The focus stays there when the reading ends | None |
| E04-REQ-46 | Unreadable file | As above without moving on; the file is damaged | "Alege fișierul" has the focus | The problem shows |
| E04-REQ-55 | Two earlier codes, none chosen | Open preview, then a client with two codes | The destination says that no code is chosen; confirm is disabled | None |
| E04-REQ-57 | Two rules broken | Correct a used code to a known one | Refused; data unchanged | `RefusedError` |

</frozen-after-approval>

## Code Map

- `src/store/slices/clients.ts` -- `addRoIdentifier`; reuse `requireKnownId`, `requireUnique` (skips the own id) and `withRecord`. `RefusalReason` in `src/lib/errors.ts` has no exhaustive consumer.
- `src/features/clients/roCode.ts`, `src/features/shp-import/previewParcels.ts` -- two copies of `/^RO\d{9}$/`; `checkParcels` also uses one for `farm_id`.
- `src/features/clients/ClientsPage.tsx` -- `savedId` and `focusSaved` already move the focus after a dialog closes. `ClientRow.tsx` has the buttons; the children of a company or farmer are its codes, `[]` without one.
- `src/features/shp-import/ImportPage.tsx` -- `ImportForm` owns the client, the code and `FileState`. `ParcelPreview.tsx` owns the answers: do not key it. `FileDrop.tsx` has the file button, `NewRoIdentifier.tsx` the field.
- `src/data/generateSeed.ts` -- `STRIPS` maps blocks to RO ids, and each import is built from a code. No random pick depends on either.
- `src/components/ui/` -- frozen. `UserAccessForm.tsx` shows the pattern for a checkbox.
- `tests/e2e/support/clients.ts`, `import.ts` -- `roButton`, `roCodeField`, `roField`, `newCodeField`, `chooseRoIdentifier`; `steps/epic-4.steps.ts` uses them.

## Tasks & Acceptance

**Execution:**
- [x] Outside the repository -- save `generateSeed({ referenceDate: '2026-06-01' })` as JSON before any change, for the comparison.
- [x] `src/domain/roCode.ts` (new), `src/lib/errors.ts`, `src/store/types.ts`, `src/store/slices/clients.ts` -- tests first in `tests/unit/roIdentifiers.test.ts` and `correctRoIdentifier.test.ts` (new); then the rule, the new reasons and both actions.
- [x] `src/features/clients/roCode.ts`, `src/features/shp-import/previewParcels.ts` -- use the rule of `domain/` and drop both copies; `importRequest.test.ts`, `previewParcels.test.ts`.
- [x] `src/data/generateSeed.ts`, `tests/support/twoCodes.ts` (new) -- merge RO900000002; the helper rebuilds the earlier data with two codes for unit and browser tests. Compare with the saved JSON.
- [x] `src/features/clients/` -- first code only, explanation, correction, focus, texts. Remove the expanding after a new code if nothing needs it.
- [x] `src/features/shp-import/` -- chosen code as text, list for earlier codes only, field for a first code only, destination, acknowledgment, focus, texts.
- [x] `src/features/map-explorer/locale.ro.ts`, `src/features/parcel-details/locale.ro.ts` -- the new name.
- [x] `tests/unit/`, `tests/e2e/` -- the listed changes of expectations and the helpers.
- [x] `tests/e2e/apia-code.spec.ts`, `import-destination.spec.ts` (new) -- every "E2E" row of the ticket and of the matrix that no existing test covers.
- [x] `README.md`, `HANDOFF.md` -- the code, its correction, the import and the demo data; a section for story 4.7 with what 4.5 and 4.8 need.

**Acceptance Criteria:**
- E04-REQ-54: The texts in `src/` shall contain none of the old names of the code.
- E04-REQ-55: The destination shall be plain text, without the role `status` and without a heading.
- INV-5: The comparison with the saved demo data shall show only the differences that the ticket names.
- Scenarios A to F shall pass with unchanged feature files and no skipped test.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`. Radu approved the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted, and do not change the status in this file. Keep the saved demo data, trial scripts and screenshots outside the repository. Tick each task off here when it is done.
- Every changed test expectation is in the ticket's list; no other one was needed. Titles of changed tests follow their new content.
- `importRequest.test.ts` now runs its table through the rule of `domain/`, the clients form and `farm_id`, because `isRoCode` is gone: the form of the import screen shows the reason of the store instead of a check of its own.
- `tests/support/newClients.ts` and `tests/e2e/support/apiaCode.ts` are additional helper files. `holdFiles`, `heldFileCount` and `releaseFiles` moved from `shp-import.spec.ts` to `support/import.ts`.
- Decision of Radu after the review, 2026-12-16: a client with several earlier codes and none chosen gets its own hint beside the file button, "Alege întâi un cod APIA (RO) din listă." The ticket's text stays for every other case.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

One independent reviewer, by inspection only. 0 high, 1 medium, 3 low, 0 false, 0 maybe-false.

QR = Quick review.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| QR1 | `errors.test.ts` changed, although the ticket does not list it | low | Patch | True: three cases were added, and no expected result changed. The file is restored; the store tests cover the three new reasons. |
| QR2 | No test shows that a user without `clients.manage` gets no control to add a code on the clients screen (E04-REQ-51) | medium | Patch | True for the test, not for the application: in `client-access.spec.ts` an administrator has no such control either, because every demo client has a code. `apia-code.spec.ts` now checks it with a company without a code. |
| QR3 | With two earlier codes and none chosen, the hint says "Alege întâi un client cu cod APIA (RO)." (E04-REQ-53) | low | Intent gap, decided by Radu | True: the client is chosen, and the code is missing. Radu decided on 2026-12-16 to add a separate hint for this case only: "Alege întâi un cod APIA (RO) din listă." Nothing was reverted for one text. |
| QR4 | With a full storage, saving a first code on the import screen loses the focus (E04-REQ-46) | low | Reject | True: the code stays in memory, the raw error is thrown before `onAdded`, and the field goes away. AD-10 accepts the raw error outside an import, the case is rare, and the fix needs another branch. |

## Design Notes

- **One rule:** `domain/roCode.ts` has `correctedRoCode(typed)`, which returns the corrected code or `null`, and `isRoIdentifierUsed(data, id)`, for the store and the control of the clients screen. AD-14 names `farm_id` too, so small letters in a file now count.
- **Order of refusals when adding:** format, known code, second code of the client. Reasons: `invalidRoCode`, `duplicate`, `secondRoCode`, `usedRoCode`.
- **Chosen code is derived:** the only code of the client, else the one chosen in the list. A first code is therefore chosen without more state.
- **Acknowledgment:** `FileState` keeps the client at the choice of the file. The checkbox, the destination and the button are one component with the id of the RO identifier as its `key`, so every change discards the tick. The answers stay in `ParcelPreview`.
- **Focus:** a first code sets a pending flag. Once no file is read, an effect focuses the acknowledgment or the file button, only if nothing else has the focus.
- **Texts that the ticket leaves open:** destination as a list of "Client", "Cod APIA (RO)" and "Parcele", with "Niciun client ales", "Clientul nu are un cod" and "Niciun cod ales"; title of the correction "Corectează codul APIA (RO): {code}".
- **Demo data:** `STRIPS` names the import of each strip, and the import names its code, because RO900000001 now has two imports.

## Verification

**Commands:**
- `npx vitest run tests/unit/roIdentifiers.test.ts tests/unit/correctRoIdentifier.test.ts tests/unit/importRequest.test.ts tests/unit/previewParcels.test.ts tests/unit/generateSeed.test.ts` -- expected: all pass.
- `grep -rniE "identificator(ul)? RO|cod(ul|urile)? RO" src --include=locale.ro.ts` -- expected: no result.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped.

**Manual checks:**
- At 1440 x 900: open a file for one client, choose another, and import only after the acknowledgment. Then the correction on the clients screen, with the keyboard only.
