---
title: 'A reviewer switches demo accounts and resets the demo'
type: feature
ticket: '1'
created: '2026-12-13'
status: built
baseline_revision: 'ba35d322f05df7db0ef83704ee568d3867072457'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/a-register-and-import.feature
  - tests/e2e/features/f-farmer-access.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, INV-1, INV-4

**Problem:** The Phase 0 role switcher does not show what an account may see, shows the import screen to farmers, and gives no way to restore the demo data (`resetDemoData` throws `NotImplementedError`).

**Approach:** Replace the switcher with a user menu that shows the role and scope, switches accounts and resets the data after a confirmation. Hide the import screen, and redirect its address, for users without `shp.import`.

## Boundaries & Constraints

**Always:**
- INV-1: The store shall limit every parcel read and write by the current user's role and ownership. Scope names shown in the menu come from `useScopedData`.
- INV-4: The application shall label generated data as demonstration data on every screen. The header label stays.
- A reset replaces the entity tables only. The current account stays signed in and layer visibility is kept; selections and the client filter are cleared, because they may point at replaced records.
- Decision (Radu, 2026-12-13): every demo account may reset the data. The reset is a demo tool, so `resetDemoData` is a documented exception to the permission check in AD-2.
- UI text is Romanian, through `t()`.

**Never:**
- No change to `store/types.ts`, `store/index.ts` or `domain/`; the contract already has `resetDemoData`.
- No client tree or filter UI (1.2), parcel table (1.5), dashboard figures (1.6), other shared components or common scenario steps (1.7), user access editing (4.2).
- Do not remove `@pending` from a scenario; its other steps are not built yet.
- Do not hide screens other than import.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-01 | Switch account | Select admin, company user, farmer | 40, 10, 4 visible parcels; the menu shows the matching role and scope | Unknown id is ignored (exists) |
| E01-REQ-02 | No permission | Farmer opens any screen | No "Import SHP" item | Opening `/import` shows the dashboard |
| E01-REQ-02 | Switch while on import | Admin on `/import` switches to farmer | The dashboard opens | None |
| E01-REQ-03 | Confirm reset | Parcels missing from the stored data | 40 parcels return and survive a reload; selections are cleared; same account | None |
| E01-REQ-04 | Cancel reset | Same state; cancel button or Escape | Data is unchanged | None |

</frozen-after-approval>

## Code Map

- `src/app/RoleSwitcher.tsx` -- replaced by `src/app/UserMenu.tsx`; only `AppShell.tsx` imports it.
- `src/app/AppShell.tsx` -- `NAV_ITEMS` loop and the permanent demo label (keep).
- `src/app/router.tsx`, `src/app/paths.ts` -- `/import` route; `*` already redirects to the dashboard.
- `src/store/slices/session.ts` -- `switchUser` clears selections (reuse the same fields); `resetDemoData` stub inside a `v8 ignore` pair.
- `src/store/hooks.ts` -- `useCurrentUser`, `useDemoUsers`, `usePermission`, `useScopedData`, `useUi`. No change needed.
- `src/data/generateSeed.ts` -- pure; `store/` may import it. Seeded user ids are constant, so the current account always exists after a reset.
- `src/lib/dates.ts` -- `today()` for the reference date (AD-9).
- `src/lib/locale.ro.ts` -- `common` namespace for the shell text.
- `src/components/ui/` -- owned by E01; no dialog exists yet.
- `tests/unit/access.test.ts` -- `storeFor`, `memoryStorage` and the `session` block to extend.
- `tests/e2e/smoke.spec.ts` -- the account test uses `getByLabel('Cont demo')`, which moves into the menu; `playwright.config.ts` runs every `tests/e2e/*.spec.ts`.
- `README.md` -- quick start names the switcher and the manual `localStorage` reset.

## Tasks & Acceptance

**Execution:**
- [x] `src/store/slices/session.ts`, `tests/unit/access.test.ts` -- implement `resetDemoData` with `generateSeed({ referenceDate: today() })`, share the cleared-selection fields with `switchUser`, remove the stub markers; test first with a fixed clock -- the data rule must hold without the UI.
- [x] `src/components/ui/ConfirmDialog.tsx` -- small modal over the native `dialog` with title, text, confirm and cancel -- AD-12; story 1.7 completes the set.
- [x] `src/app/UserMenu.tsx`, `src/lib/locale.ro.ts`, `src/app/AppShell.tsx` -- menu with name, role, scope, account select and reset; delete `RoleSwitcher.tsx` -- E01-REQ-01, 03, 04.
- [x] `src/app/AppShell.tsx`, `src/app/router.tsx`, `src/app/RequirePermission.tsx` -- hide the import item and redirect its route -- E01-REQ-02.
- [x] `tests/e2e/demo-accounts.spec.ts`, `tests/e2e/smoke.spec.ts` -- cover the matrix; move the account test out of the smoke file -- the tests change data by editing the stored state, because no screen writes data yet.
- [x] `_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md` -- add one line to AD-2 for the reset exception -- the decision must not contradict the architecture silently.
- [x] `README.md`, `HANDOFF.md` -- describe the menu and reset; add a dated story section -- docs change with the code.

**Acceptance Criteria:**
- INV-1: WHEN the company user opens the menu, the menu shall name only "Agro Farm SRL (demo)" as the scope.
- INV-4: The header shall show "Date demonstrative" after an account switch and after a reset.
- E01-REQ-04: WHEN the confirmation opens, the application shall place keyboard focus on the cancel button.

## Implementation Notes

- All tasks are done. `ConfirmDialog` puts cancel first, so the native dialog focuses it without code.
- The menu panel closes before the dialog opens, so that focus returns to the menu button afterwards.
- The browser tests empty the stored parcels first, because the store persists only after a change.
- README status changed from "Phase 0" to "Phase 1 in progress".
- Review patches: role in the menu button, stronger reset, import and sample-file tests, one README sentence, one comment in `store/hooks.ts`, `HANDOFF.md` corrections.
- Final gates after the patches: `npm run check` passes (49 unit tests); `npm run test:e2e` has 7 passes and 8 `@pending` skips.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-13, thorough

Verdicts: high 0, medium 7, low 17, false 7, maybe-false 0. 31 findings, 7 distinct patches, no loopback, nothing deferred.

BH blind-hunter, EC edge-case-hunter, VG verification-gap, IA intent-alignment.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| BH-1 | Reset unit test does not cover `users` | medium | patch | Seeded users equal the expected users, so a reset that keeps them passes. Test now starts with altered users. |
| BH-2 | A failed write leaves the dialog open | low | reject | `persist` does set memory before `setItem`. A reset writes the 58 KB seed, far below the quota, and usually over a larger value; no reachable failure was shown. |
| BH-3 | `ConfirmDialog` ignores `open` set to false | low | reject | True, but the only caller changes `open` in `onClose`, as the prop comment says. The fix guards a state nobody reaches. |
| BH-4 | README lost the manual recovery | low | patch | `currentUser` throws on a broken stored state, so the menu is unreachable. One sentence restored. |
| BH-5 | No message after a reset | low | reject | The dialog closes and the data changes. No requirement asks for a message, and the message component belongs to 1.7. |
| BH-6 | Another open tab can undo a reset | low | reject | True for every write since Phase 0. AD-1 targets one browser tab; the fix adds a listener. |
| BH-7 | Role no longer visible in the header | low | patch | The old switcher showed it all the time. Role added to the button text. |
| BH-8 | Import permission written in two places | low | reject | Two uses of one typed literal, both covered by browser tests. A shared map is more machinery than the rule. |
| BH-9 | Panel position is a fixed offset | low | reject | Measured after the BH-7 patch, with the longest account label: one line and correct from 1240 px up. At 1200 px and below the header wraps and the panel covers 21 px of it, but stays usable. The demo targets desktop. |
| BH-10 | No test of import access for the company user | medium | patch | An admin-only check would pass. Assertions added. |
| BH-11 | `HANDOFF.md` contradicts itself | low | patch | Phase 0 section still said Phase 1 had not started. Corrected. |
| BH-12 | Comment names the deleted switcher | low | patch | `store/hooks.ts`, `useDemoUsers`. Comment corrected. |
| EC-1 | `open` set to false | low | reject | Same claim and evidence as BH-3. |
| EC-2 | `onConfirm` throws | low | reject | Same claim and evidence as BH-2. |
| EC-3 | Blank scope row for a user without clients | low | reject | Every seeded user has clients and `updateUserAccess` is a stub. Story 4.2 makes the state reachable. |
| EC-4 | Second tab overwrites the reset | low | reject | Same claim and evidence as BH-6. |
| EC-5 | Manual recovery removed | low | patch | Same defect as BH-4. |
| EC-6 | Stale comment | low | patch | Same defect as BH-12. |
| VG-1 | Company user's import access is untested | medium | patch | Filed evidence; same defect as BH-10. |
| VG-2 | Sample-files smoke test can pass with no links | medium | patch | `.all()` does not wait. Link count asserted first. |
| VG-3 | Reset test cannot detect unreset users | medium | patch | Filed evidence; same defect as BH-1. |
| IA-1 | Cleared selections and kept layers proven by unit test only | false | reject | No screen sets a selection or a layer yet, and the unit test checks the rule where it lives. |
| IA-2 | Missing import item asserted on one screen | false | reject | All screens share the one `AppShell` navigation. |
| IA-3 | Demo label asserted only on the map after a switch or reset | false | reject | The label is unconditional in `AppShell`; the smoke test checks all six screens. |
| IA-4 | Counts read from the badge, not the polygons | false | reject | Badge and polygons use the same `useScopedData` parcels in `ExplorerMap`. |
| IA-5 | Switch while on import asserts only the address | false | reject | `/` renders only the dashboard, and the same test then asserts its heading. |
| IA-6 | Cancel compares only the parcel count | false | reject | A reset replaces `data` in one assignment, so parcels cannot stay while another table changes. |
| IA-7 | `users` not distinguished in the reset test | medium | patch | Same defect as BH-1. |
| IA-8 | Company user's import access unchecked | medium | patch | Same defect as BH-10. |
| IA-9 | Focus on cancel relies on DOM order | false | reject | Standard `dialog` behaviour, asserted in Chromium. Other browsers are listed as unverified. |
| IA-10 | INV-1 text has no reset exception | low | reject | The decision allows the write and AD-2 records it. INV-1 is the owner's text in the initiative file; reported to Radu, who then asked for the exception to be added (2026-12-13). |

## Design Notes

- The menu panel uses the native `popover` attribute: Escape and an outside click close it without code. The dialog sits beside the panel, not inside it, because opening a modal closes the popover and would hide a nested dialog.
- The route guard is one component that renders its children or `<Navigate to="/" replace />`. It re-renders on an account switch, so the third matrix row needs no extra code.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: smoke and demo-account tests pass; 8 scenarios stay skipped.

**Manual checks:**
- Look at a screenshot of the open menu and the confirmation at 1440 x 900.
