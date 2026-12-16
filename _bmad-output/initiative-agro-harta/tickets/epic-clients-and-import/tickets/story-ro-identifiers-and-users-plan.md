---
title: 'Administrators add RO identifiers and set user access'
type: feature
ticket: '2'
created: '2026-12-16'
status: done
baseline_revision: '3d30e74eea472e322fe2a96e243369ef97e0378a'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-ro-identifiers-and-users.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/a-register-and-import.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-43, E04-REQ-44, INV-1

**Problem:** A client created in the application cannot get an RO identifier, so nothing can be imported for it. Nobody can change what a user sees or may do, and the clients screen does not show who is assigned to a client.

**Approach:** Implement the two stubs in the clients slice. The clients screen gets an RO form per company and farmer, the names of the assigned users in each row, and a list of users that opens an access form.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): the screen reads through `@/store` only. `addRoIdentifier` first requires `clients.manage`, `updateUserAccess` first requires `users.manage`.
- The ticket's requirements, boundaries and Notes are binding. UI text is Romanian, through `t()`.
- The filter and the selected parcel are cleared only when the current user can no longer see them.

**Never:**
- No change to a frozen file, and no new `STORE_VERSION`: no persisted type changes.
- No RO field on the import screen and no scenario steps A2 to A4 (4.4).
- No creating or deleting of users, no change of a role, no edit, move or deletion of an RO identifier.
- No change to an existing test, except those listed under Tasks.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These rows add to it.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-05 | Collapsed client | Collapse a company, add a code to it | It opens and shows the code | None |
| E04-REQ-05 | Unknown owner | Store: a company id that does not exist | Data unchanged | `AccessDeniedError` |
| E04-REQ-06 | Store without the form | " ro900000001 " directly | Data unchanged | `RefusedError`, reason `duplicate` |
| E04-REQ-07 | Unknown user | Store: a user id that does not exist | Data unchanged | `AccessDeniedError` |
| E04-REQ-07 | Cancel | Change clients and permissions, then "Renunță" or Escape; open again | Data unchanged; the stored access shows | None |
| E04-REQ-07 | Farmers with one name | Access form with two such farmers | Each shows its CNP | None |
| E04-REQ-08 | Holding, or a client without users | Any account | The row has no line for users | None |
| E04-REQ-09 | Last administrator, limited | Take both manage permissions and limit to one company | Message about the last administrator; data unchanged | `RefusedError`, reason `lastAdministrator` |

</frozen-after-approval>

## Code Map

- `src/store/slices/clients.ts` -- the stubs, at the end. `requireKnownId` and `requireUnique` fit here too. `saveCompany` has the code that clears the parcel.
- `src/store/types.ts`, `scope.ts`, `guards.ts`, `hooks.ts` -- frozen; contracts `addRoIdentifier(Draft<RoIdentifier>)` and `updateUserAccess(userId, { permissions, scope })`; `scopeData`, `filterParcels`, `currentUser`. `currentUser` reads the stored users, so own changes apply at once.
- `src/auth/permissions.ts` -- frozen; `hasPermission`, `canAccessOwner`. A feature may import it.
- `src/store` `useDemoUsers()` -- every user with permissions and scope; the account menu shows them to everyone already.
- `src/features/clients/ClientsPage.tsx`, `ClientRow.tsx` -- dialogs, expanded state, the column of the edit button (`w-24`). `ClientEditForm.tsx`, `clientForm.ts` -- pattern for a form with a pure check.
- `src/features/parcel-details/ObservationsTab.tsx` -- pattern for a `fieldset` of native checkboxes; `components/ui/` has none and is frozen.
- `src/components/ui/` -- `Dialog` (its child starts fresh, focus returns to the opener), `TextField`, `Message`, `EmptyState`, `Button`.
- `src/features/shp-import/ImportPage.tsx` -- shows the CNP beside a farmer; repeat the format, do not import it.
- The dashboard, map, import, parcel and insurance screens already handle a user without parcels; only tests are needed.
- `tests/e2e/clients.spec.ts` -- local helpers and `ALL_ROWS`; `support/map.ts` -- `switchAccount`, `client`, `parcelSummary`.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/roIdentifiers.test.ts`, `tests/unit/userAccess.test.ts` (new) -- tests first, for every "Unit" case, through the store and the pure checks. Find parcels by owner, not by number.
- [x] `src/store/slices/clients.ts` -- both actions; one helper for the visible filter and parcel, which `saveCompany` uses too. Remove the `v8 ignore` pair.
- [x] `src/features/clients/roCode.ts` (new) -- pure check of a typed code: corrected code, or `invalid` or `taken`.
- [x] `src/features/clients/userAccess.ts` (new) -- pure: the users assigned to a client, and whether an access needs all clients.
- [x] `src/features/clients/RoIdentifierForm.tsx`, `UserAccessForm.tsx`, `UserList.tsx` (new), `ClientsPage.tsx`, `ClientRow.tsx`, `locale.ro.ts` -- the screen. Remove `TODO(4.2)`.
- [x] `tests/e2e/support/clients.ts` (new), `tests/e2e/clients.spec.ts` -- existing test: move the shared helpers out; add the assigned users to two rows of `ALL_ROWS`; the button count becomes 22 (3 add, 9 edit, 7 RO, 3 access).
- [x] `tests/e2e/client-access.spec.ts` (new) -- every "E2E" row of the ticket and the matrix rows about the screen.
- [x] `README.md`, `HANDOFF.md` -- the new controls and rules; a section for story 4.2 with what 4.4 needs.

**Acceptance Criteria:**
- E04-REQ-05, E04-REQ-07: Each new button shall have an accessible name with the name of its client or user.
- E04-REQ-07: The access form shall offer "Toți clienții", every company, every farmer and the six permissions.
- E04-REQ-09, E04-REQ-43: WHEN the user changes a refused access, the message shall disappear.
- All other existing tests shall pass without a change.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`, and the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

One independent reviewer, by inspection only. 0 high, 0 medium, 4 low, 0 false. No intent gap, no plan change. The patches change documents only, so they were applied directly.

QR = Quick review, OW = found by the workflow session itself.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| QR1 | `updateUserAccess` stores client ids without a check, but `HANDOFF.md` says that the store refuses unknown ids | low | Patch | True for a direct call only: the form offers existing clients, and clients cannot be deleted. An unknown id matches nothing in `scopeData`, so it reveals nothing. The sentence in `HANDOFF.md` is corrected. |
| QR2 | `README.md` says that no other client may have the code, but the same client cannot have it twice either | low | Patch | `requireUnique` compares with all codes. The sentence is corrected. |
| QR3 | The focus is lost when administrators take `users.manage` from themselves | low | Reject | True by inspection: the list goes away with its dialog and the opener. Rare, no requirement covers it, and the fix is a new special case. Listed under the known limits in `HANDOFF.md`. |
| OW1 | `README.md` counts five forms with checks | low | Patch | With the RO code and the access there are seven. |

## Design Notes

- **Who checks what:** the store corrects the code and refuses duplicates, unknown ids and the loss of the last administrator. The RO form checks the format and duplicates, for the message at the field. The access form checks E04-REQ-43 alone, because `RefusedError` has no reason for it, and catches `lastAdministrator`, so that this rule exists once.
- **Repeated on purpose:** `trim().toUpperCase()` is in the store and in `roCode.ts`, as the comparison rules of 4.1 are; one table of cases runs through both.
- **Selection:** calculate the scope of the current user from the new data. A change of another user then keeps the selection without a special case.

  ```ts
  // The filter stays while its own node is visible, the parcel while the filter contains it.
  set({ data, ...visibleSelection(state, data) });
  ```
- **Layout:** the list of users is beside the tree, because the tree fills the height at 1440 x 900. It wraps below on a narrow window.
- **Access form:** "Toți clienții" hides the list of clients. Without it, no ticked client means no access.

## Verification

**Commands:**
- `npx vitest run tests/unit/roIdentifiers.test.ts tests/unit/userAccess.test.ts tests/unit/clientRecords.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; one `@pending` scenario stays skipped.

**Manual checks:**
- At 1440 x 900: the tree with both buttons, the list of users, both forms with messages, and the screen of a user without clients.
- Give the company user a second company, switch to that user and see both companies.
