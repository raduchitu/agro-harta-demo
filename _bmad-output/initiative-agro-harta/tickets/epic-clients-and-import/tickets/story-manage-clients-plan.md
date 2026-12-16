---
title: 'Administrators create and edit clients'
type: feature
ticket: '1'
created: '2026-12-16'
status: done
baseline_revision: 'cfd5a1e9bdfae80ed66d2c868e2e4414b4dea9de'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-manage-clients.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/a-register-and-import.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-41, E04-REQ-42, E04-REQ-48, E04-REQ-49, E04-REQ-50, INV-1

**Problem:** The clients screen is a placeholder and the three save actions are stubs, so nobody can register a client. Farmers have no identifying code, so two with the same name look the same.

**Approach:** The clients screen shows the hierarchy with CUI, CNP and county. Administrators add and edit clients in one modal form. The store checks the permission and the uniqueness, and farmers get a CNP.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): the screen reads through `@/store` only, and each save action calls `requirePermission(state, 'clients.manage')` first.
- The ticket's requirements, boundaries and Notes are binding. UI text is Romanian, through `t()`.
- Frozen files that change, and no others: `src/domain/types.ts`, `src/data/generateSeed.ts`, `src/store/createAppStore.ts`.
- An edited client keeps its position in its table.

**Never:**
- No RO identifiers, assigned users or access (4.2); no scenario steps A2 to A4 (4.4).
- No format check of a CUI or a CNP, and no 13-digit CNP anywhere, also not in tests.
- The clients screen neither reads nor sets `clientFilter`.
- No change to an existing test, except the one listed under Tasks.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These rows correct it or add to it.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-02 | Both selection cases of the ticket | Parcel 006 instead of 001: 001 belongs to "Maria Ionescu (demo)", 006 to "Agro Farm SRL (demo)" | As in the ticket | None |
| E04-REQ-02 | Move to a collapsed holding | Collapse the other holding, then move a company to it | It opens and shows the company | None |
| E04-REQ-02 | Unknown id | Save a holding, a company and a farmer with an id that does not exist | Data unchanged | `AccessDeniedError` |
| E04-REQ-03, 41, 48 | Store without the form | Save a duplicate name, CUI or CNP directly | Data unchanged | `RefusedError`, reason `duplicate` |
| E04-REQ-03, 41 | Several wrong fields | New company, nothing filled in | A message at the name, the CUI and the county together | None |
| E04-REQ-03 | Cancel | Change a field, then "Renunță" or Escape; open the form again | Data unchanged; the stored values show | None |

</frozen-after-approval>

## Code Map

- `src/store/slices/clients.ts` -- stubs to replace. Keep the `v8 ignore` pair around the two 4.2 stubs only.
- `src/store/slices/insurance.ts` -- pattern for a save: guard, unknown id gives `AccessDeniedError`, `newId`, then `set`. Unlike it, replace in place.
- `src/store/scope.ts` -- frozen; `scopeData`, `filterParcels`. `slices/ui.ts`, `setClientFilter`, shows how a selection is cleared.
- `src/store/types.ts` -- frozen; `Draft<T>`, and the save actions return the id. `src/lib/errors.ts` -- frozen; `RefusedError('duplicate')`.
- `src/features/clients/ClientTree.tsx` -- the map's tree. `buildTree` gives nodes, order and counts; reuse it. Its click sets the map filter, so do not reuse `TreeItem`. `client-tree.spec.ts` must pass unchanged.
- `src/features/parcel-details/treatmentForm.ts`, `TreatmentsTab.tsx` -- pattern for a pure form check and messages after the first submit. Do not import them (AD-11). Do not use `useUnsavedForm`: it is for parcel forms.
- `src/components/ui/` -- frozen; `Dialog` removes its children while closed, so a form starts fresh. `SelectField` has `emptyLabel`. `Message`, `TextField`, `Button`, `Page`.
- `src/domain/counties.ts` -- frozen; `COUNTIES`.
- `src/features/shp-import/ImportPage.tsx` -- `clients` builds the list of E04-REQ-50. Existing tests choose by id.
- `tests/e2e/support/map.ts` -- `SEED`, and helpers for the map. Switching accounts: see `client-tree.spec.ts`.
- ESLint forbids `@/store/*` and `@/data/*` in features.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/types.ts`, `src/data/generateSeed.ts`, `src/store/createAppStore.ts` -- required `Farmer.cnp`; `DEMO-1001` to `DEMO-1003` as constants; `STORE_VERSION` 4.
- [x] `tests/unit/access.test.ts` -- existing test: add version 3 to the stored versions that a new seed replaces.
- [x] `tests/unit/clientRecords.test.ts` (new), `src/store/slices/clients.ts` -- tests first, for every store case; then the three actions. `saveCompany` also clears the selected parcel when the filter no longer contains it.
- [x] `tests/unit/clientForm.test.ts` (new), `src/features/clients/clientForm.ts` (new) -- tests first; then the pure check of the form values for the three client types.
- [x] `src/features/clients/clientNodes.ts` (new), `ClientTree.tsx` -- move `buildTree` and its types unchanged, so that both trees use it.
- [x] `src/features/clients/ClientsPage.tsx`, new components beside it, `locale.ro.ts` -- the hierarchy, three add buttons, an edit button per client, and the form in a `Dialog`. Remove the placeholder texts and `TODO(4.1)`; keep `TODO(4.2)`.
- [x] `src/features/shp-import/ImportPage.tsx`, its `locale.ro.ts` -- the CNP beside the name of each farmer.
- [x] `tests/e2e/clients.spec.ts` (new) -- every "E2E" row of the ticket and the matrix rows about the screen.
- [x] Architecture document -- a paragraph "Changed on 2026-12-16 (story 4.1)" under File ownership, with the new field and version 4; document version 1.6.0.
- [x] `README.md`, `HANDOFF.md` -- the clients screen and its rules; a section for story 4.1 that names what 4.2 and 4.4 need.

**Acceptance Criteria:**
- E04-REQ-42: Each expand control and each edit button shall have an accessible name with the client's name.
- E04-REQ-42: WHEN the account changes, the clients screen shall show every level expanded.
- E04-REQ-03: WHEN the user corrects a refused field, its message shall disappear.
- All other existing tests shall pass without a change.

## Implementation Notes

- Radu approved the start of story 4.1 on 2026-12-16, with the status changes up to `in-review`, and the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, thorough

Four independent reviewers, by inspection only. 0 high, 1 medium, 21 low, 9 false. No intent gap, no plan change. Nine rows give six patches. "Probe" is a script in Chromium on the production build at 1440 x 900.

BH = Blind Hunter, EC = Edge Case Hunter, VG = Verification Gap, IA = Intent Alignment.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| BH1 | `saveCompany` accepts an unknown `holdingId` | low | Reject | True, but only the form calls it, and it offers existing holdings only. Holdings cannot be deleted. The fix is a new guard. |
| BH2 | The save actions do not check the scope of the user | false | Reject | Only the administrator has `clients.manage`, with access to all clients. E04-REQ-43 rules out other managers in story 4.2; a note there says so. |
| BH3 | "needs no `catch`" is true only for a user who sees all clients | low | Patch A | The form compares with scoped data, the store with all data. The comment must name the condition. |
| BH4 | The CUI "RO" passes as filled in | low | Patch B | `comparableTaxId('RO')` is empty, so the form saves a company without a real CUI. |
| BH5 | The store saves empty and untrimmed values | low | Reject | True for a direct call, but no caller exists. The ticket gives these checks to the form. |
| BH6 | Two farmers with one name have edit buttons with the same accessible name | low | Reject | True. The CNP is visible in the row, and the plan asks for the name of the client only. Needs two such farmers and a screen reader. |
| BH7 | The map tree and the parcel table show such farmers by name only | low | Reject | True. E04-REQ-49 and 50 name the clients screen and the import list only. The RO code is visible beside the name in both places. |
| BH8 | Inner double spaces and cedilla letters pass the comparison | low | Reject | The owner decided the rule: outer spaces and capital letters, nothing else. |
| BH9 | A save gives no sign of the saved client | medium | Patch C | Probe: a new farmer is at 991 pixels of 900, so nothing visible changes. Every new farmer in the demo data meets this. |
| BH10 | A refused save does not move the focus to the first error | low | Reject | True, and the same in the four other forms of the application. Not a matter for one form. |
| BH11 | A user without clients sees a blank panel | false | Reject | No such user exists before story 4.2, which can create one. A note there says so. |
| BH12 | A failed lookup in `clientOf` looks like a new client | false | Reject | The tree and the lookup use the same `scoped` object, so the lookup cannot fail. |
| EC1 | The CUI "RO" passes as filled in | low | Patch B | Same as BH4. |
| EC2 | "ROMA-1" and "MA-1" count as the same CUI | low | Reject | True, and literally what the owner decided: "RO" in front makes no difference. Real codes are digits. |
| EC3 | Unknown `holdingId` | low | Reject | Same as BH1. |
| EC4 | Blank or untrimmed values in the store | low | Reject | Same as BH5. |
| EC5 | Inner spaces and decomposed diacritics | low | Reject | Same as BH8. |
| EC6 | Same accessible names for two farmers | low | Reject | Same as BH6. |
| EC7 | The focus is lost after a company moves | low | Patch C | Probe: the focus is on `body`, because the row with the button is built again elsewhere. |
| VG1 | No test changes a client to the CUI or CNP of another one | low | Patch D | Filed evidence: these cases pass no id, only the names do. |
| VG2 | No test shows that the clients screen ignores the filter of the map | low | Patch E | Filed evidence: every check of the rows runs without a filter. |
| VG3 | No test keeps the selection when another company leaves the holding | low | Patch F | Filed evidence: every case moves the owner of the selected parcel. |
| VG4 | No test for a long name in the tree of the map | low | Reject | True. Such a name is unusual, and the layout changes with the redesign after the demo. |
| IA1 | Empty values and trimming are only in the form | low | Reject | Same as BH5. |
| IA2 | The comparison rules exist twice | false | Reject | Approved in the plan; one table of cases runs through both. |
| IA3 | The refusal for RO identifiers is not exercised | false | Reject | Story 4.2 has E04-REQ-04 too and builds that action. |
| IA4 | "Every screen" is tested for a name, not for a CUI or a CNP | false | Reject | All screens read the same record; the ticket's row asks for the name. |
| IA5 | The filter is tested only indirectly | low | Patch E | Same as VG2. |
| IA6 | The disappearing message is tested for missing values only | false | Reject | Both kinds of message come from the same check on every change. |
| IA7 | The tests do not show that the permission is checked first | false | Reject | The code checks it first in all three actions. |
| IA8 | No permanent test that the demo data is the same | false | Reject | The ticket asks for a temporary comparison. It ran twice: only the three CNPs differ. |

## Design Notes

- **Repeated on purpose:** the form and the store both need the two comparison rules, and no file that this story may change is open to both. Each gets its own two one-line functions; one table of cases in the unit tests runs through both. The alternative, a new file in the frozen `domain/`, needs Radu's approval.

  ```ts
  const comparable = (text: string) => text.trim().toLowerCase();
  const comparableTaxId = (text: string) => comparable(text).replace(/^ro\s*/, '');
  ```
- **Who checks what:** the form checks empty fields and duplicates, for the message at the field. The store checks the permission, the id and duplicates. Because both use the same rules, the form needs no `catch`.
- **One form for three types:** the type decides which fields show. One set of values and one check is smaller than three forms.
- **Expanded state:** in the page and not in each row, because a save must open the holding of the saved company. A `key` with the user id resets it.
- **CNP and CUI in the tree:** one short line under the name, for example `CUI DEMO-0001, Ialomița`.

## Verification

**Commands:**
- `npx vitest run tests/unit/clientRecords.test.ts tests/unit/clientForm.test.ts tests/unit/access.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; one `@pending` scenario stays skipped.
- Temporary comparison of `generateSeed` for 2026-06-01 with `/private/tmp/claude-501/s/642631806922/scratchpad/seed-before.json`, written before any change -- expected: only the three CNPs differ.

**Manual checks:**
- At 1440 x 900: the tree, the three forms with messages, and a long client name.
- Create a holding with one company, and find both in the map explorer tree.
