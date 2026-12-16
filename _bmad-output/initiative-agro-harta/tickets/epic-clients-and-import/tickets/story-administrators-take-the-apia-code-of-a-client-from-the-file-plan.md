---
title: 'Administrators take the APIA code of a client from the file'
type: feature
ticket: '8'
created: '2026-12-16'
status: done
baseline_revision: 'b43dcc8718d384f813f5251ff9e3efb6f6f5ef8c'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-59, E04-REQ-60, INV-1

**Problem:** For a client without an APIA code, an administrator must type the code before a file can be opened, although the file usually contains it.

**Approach:** With `clients.manage`, the import screen takes a file for a chosen client without a code. The only valid `farm_id` of the file fills the existing code field. The administrator registers it with the existing button; nothing is stored before.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): codes and clients are read through `useScopedData`; the store action `addRoIdentifier` stays the only way to register a code.
- A code of the file counts only through `correctedRoCode` (AD-14). "Only" means one distinct valid code; blank and invalid cells are ignored, as in the existing warning.
- A user without `clients.manage` still cannot open a file for a client without a code. No file is taken while no client is chosen, or while a client with several earlier codes has none chosen.
- The import stays impossible until the code is registered. UI text goes through `t()`.

**Never:**
- No change of a frozen file, the store, stored data, `STORE_VERSION`, sample files or feature files.
- No automatic registration, no choice of the client from the code, no proposal on the clients screen.
- No correction of a used code and no merge (`deferred-work.md`).
- Nothing from `private-data/` in code, tests or documents.

**Decisions (Radu, 2026-12-16):**
- After a first code with a preview that needs no acknowledgment, the focus goes to "Alege fișierul", not to "Importă parcelele": a held Enter key could start the import.
- The code is also proposed when the file was opened for another client. The acknowledgment of that client stays required.
- Text that the administrator typed stays; a file never replaces it.
- With several valid codes, nothing is proposed and nothing extra is said.
- Texts: "Codul APIA (RO) a fost completat din fișier. Verifică-l, apoi adaugă-l."; "Codul APIA (RO) din fișier ({code}) aparține clientului {name}, deci nu a fost completat.", with the CNP for a farmer; for administrators without a chosen client "Alege întâi un client."
- Three existing tests change, and no other expected result without Radu's approval: `shp-import.spec.ts:227` (the client without a code is checked as a company user), `shp-import.spec.ts:347` (the file button is enabled for the administrator), `apia-code.spec.ts:332` (the new hint).

## I/O & Edge-Case Matrix

A "new client" has no code. The administrator is signed in unless a row says otherwise.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-59 | New code | New client, file with `farm_id` " ro900000098 " in each row | Field shows RO900000098; storage unchanged; confirm disabled | None |
| E04-REQ-59 | Register it | Press "Adaugă cod APIA (RO)" | Code stored; preview stays; no acknowledgment; confirm enabled; import stored under it | None |
| E04-REQ-59 | Changed proposal | Replace it with RO900000097 and register | RO900000097 stored; the existing warning names RO900000098 | None |
| E04-REQ-59 | Blank cells | One valid code, other cells blank or "ABC" | That code is proposed | None |
| E04-REQ-59 | No valid code | Sample without `farm_id` | Preview opens; field stays empty | None |
| E04-REQ-59 | Next file | A second file with another new code, field untouched | The field shows the code of the second file | None |
| E04-REQ-59 | Damaged file | New client, file that is not a ZIP | Field stays empty | The existing problem message |
| E04-REQ-59 | Several codes | Two different valid codes in the file | Field stays empty; no message about it | After registering, the existing warning names the others |
| E04-REQ-59 | Typed first | Type "RO9", then a file with a new code is read | Field keeps "RO9"; no message that it was filled | None |
| E04-REQ-59 | Client changed | Open a file with a new code for a client with a code, then choose a new client | The code is proposed; once registered, the acknowledgment is needed and has the focus | None |
| E04-REQ-60 | Foreign code | New client, demo-braila-apia.zip | Field stays empty; the screen names RO900000005 and "Teleorman Cereale SRL (demo)" | None |
| INV-1 | Other role | Company user, own company without a code | File button and drop zone disabled, no field | None |

</frozen-after-approval>

## Code Map

- `src/features/shp-import/ImportPage.tsx` -- `ImportForm`: `hasNoCode`, `canManageClients`, `missingChoice`, `disabled` and `hint` of `FileDrop`. `FileState.ready` has `shp` and the client of the file. The focus effect already falls back from the acknowledgment to the file button. `clientChanged` is already false for the client of the file.
- `src/features/shp-import/NewRoIdentifier.tsx` -- the field, keyed by client; owns `typed` and the reasons of the store.
- `src/features/shp-import/previewParcels.ts` -- `checkParcels` already collects the valid `farm_id` values through the private `textIn`; extract that part and use it twice.
- `src/features/shp-import/locale.ro.ts` -- `noRoIdentifierManage`, `chooseFirst`, `dropHint`.
- `src/components/ui/Message.tsx` -- frozen; reuse. It has the role `status`, which tests count inside the preview, so new messages stand beside the field and not in the preview.
- `tests/e2e/support/import.ts`, `apiaCode.ts` -- reuse `addCompany`, `chooseClient`, `chooseFile`, `expectPreview`, `expectDestination`, `newCodeField`, `addCodeButton`, `storedTables`, `holdFiles`. `import-check.spec.ts` shows how a test builds a file with `farm_id`.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/previewParcels.test.ts`, `src/features/shp-import/previewParcels.ts` -- tests first; then a function for the distinct valid codes of a file, used by `checkParcels` too.
- [x] `tests/e2e/code-from-file.spec.ts` (new) -- every row of the matrix and the focus after registering, written first and seen to fail.
- [x] `src/features/shp-import/ImportPage.tsx`, `NewRoIdentifier.tsx`, `locale.ro.ts` -- the file gate, the proposal, the messages.
- [x] Existing browser tests -- only the three changes that the decisions list.
- [x] Architecture document, AD-13, row `farm_id` -- add the proposal for a client without a code.
- [x] `README.md`, `HANDOFF.md` -- the rule for opening a file and the proposal; a section for story 4.8.

**Acceptance Criteria:**
- E04-REQ-59: WHILE the proposed code is not registered, the stored data shall be unchanged.
- E04-REQ-59: WHEN a code is registered for the client of the open file, "Alege fișierul" shall have the focus.
- Scenarios A to F shall pass with unchanged feature files and no skipped test.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`. Radu approved the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted, and do not change the status in this file. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.
- The review added five tests to `code-from-file.spec.ts`, which now has 22.
- Final run on 2026-12-16, after the review fixes: `npm run check` passes with 806 unit tests, `npm run test:e2e` with 392 tests and none skipped.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

One independent reviewer, by inspection only. 0 high, 1 medium, 1 low, 0 false, 0 maybe-false.

QR = Quick review.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| QR1 | After the field is cleared while a file with a new code is open, no later file fills it until another client is chosen (E04-REQ-59) | medium | Patch | True: `typed` becomes `''`, and `typed ?? proposedCode` then hides every later code. No test opened a second file after a deletion. |
| QR2 | The reason for a refused empty field comes back when the next file is chosen | low | Patch | True: the refusal is only hidden while the field has another value, and the field is empty again while the next file is read. The same small reset fixes both. |

## Design Notes

- **The proposal is derived, not stored:** `NewRoIdentifier` gets the proposed code as a prop and shows it until the user types. `typed` starts as `null`. No effect copies the code into state, so another file or another client needs no reset.
- **Foreign code:** the message compares the code of the file with the codes from `useScopedData`, which is every code, because managers of clients have access to all clients. The store still refuses a duplicate.

## Verification

**Commands:**
- `npx vitest run tests/unit/previewParcels.test.ts` -- expected: all pass.
- `npx playwright test code-from-file shp-import confirm-import import-destination apia-code --project=smoke` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped.

**Manual checks:**
- At 1440 x 900: a new company, a file with a new code, register, import. Then demo-braila-apia.zip for another new company.
