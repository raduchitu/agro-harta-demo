---
title: 'The map explorer is ready for the record forms'
type: feature
ticket: '9'
created: '2026-12-15'
status: done
baseline_revision: 'd1256f8c656a6cacbeb755c251ffba9dafb5d43a'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-ready-for-record-forms.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-37, E01-REQ-38, INV-1

**Problem:** The forms of epic 2 will lose typed input without a warning when the selection, the screen or the account changes. An active crop filter can also show "Toate culturile" while it still filters. Both fixes need files that are frozen for epics 2, 3 and 4.

**Approach:** The store tracks which parcel forms have unsaved input and holds back an action that would discard it. One dialog in the application shell asks, and it also serves the boundary edit. The crop filter always lists its active crop.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): an account switch leaves no unsaved state behind.
- The ticket's requirements, boundaries and Notes are binding.
- Ask before the whole action: the panel, the table filters, the layer and the map move only after "confirm".
- Cancel changes nothing. Confirm discards the input and completes the action.
- One question at a time, also when a boundary edit and unsaved input are both open.
- The question of a boundary edit alone keeps its present texts and behaviour.
- Unsaved state is never stored in the browser (AD-10).
- UI text is Romanian, through `t()`. The cancel button says "Renunță", so the new texts do not use that word for "discard".

**Never:**
- No parcel form (2.2, 2.3, 2.4, 2.6), no tabs (2.1), no boundary editor (3.1). No trial code stays.
- No question for actions inside a tab, for a reload, a closed tab, a Back that leaves the application, or a demo reset.
- No change to `ClientTree.tsx` or another file of epics 2 to 5. No change to an existing test.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list. "Input" means unsaved input on parcel 016.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-37 | New selection | Input; row 017, or a map click on 017, a block or empty map | One question; cancel keeps everything | None |
| E01-REQ-37 | Hidden parcel | Input; search "Nuci"; click 017 on the map | Cancel: search and map view stay. Confirm: 017 selected, search empty | None |
| E01-REQ-37 | Lost selection | Input; parcel layer off, or a client without 016 | Question; cancel keeps the layer and the client filter | None |
| E01-REQ-37 | Selection kept | Input; click 016 again, collapse the panel, or choose the client of 016 | No question; input stays | None |
| E01-REQ-37 | Leave | Input on the map or the details screen; link, Back or account switch | Question; confirm completes it, and the next change asks nothing | None |
| E01-REQ-37 | Both open | Boundary edit and input; open "Panou general"; confirm | One question that names both; then the dashboard | None |
| E01-REQ-37 | Two forms | Both report; one is saved, then the other | Unsaved, unsaved, saved | None |
| E01-REQ-37 | Cleared | Confirm, account switch or demo reset | No form is unsaved and no action waits | None |
| E01-REQ-37 | Nothing unsaved | Any of these actions | Runs at once | None |
| AD-10 | Not stored | Report unsaved input | No trace in the stored data | None |
| E01-REQ-38 | Active crop gone | Filter "Porumb", no row has corn | List still has "Porumb" | None |
| E01-REQ-38 | Inactive | No filter, no row has corn | No "Porumb" | None |

</frozen-after-approval>

## Code Map

- `src/store/types.ts` -- `UiSlice`; `src/store/slices/ui.ts` -- `setClientFilter` already calculates `keepsParcel`; `setLayerVisible` clears the parcel.
- `src/store/slices/session.ts` -- `CLEARED_SELECTIONS` runs on an account switch and a demo reset.
- `src/store/createAppStore.ts` -- `partialize` stores only `data` and `currentUserId`: no change.
- `src/store/hooks.ts`, `index.ts` -- the public hooks and types.
- `src/app/LeaveEditDialog.tsx` -- `useBlocker` with the `confirmed` ref. Keep the ref: without it, "confirm" after Back often cancels the leave (story 1.7, finding E-1).
- `src/app/AppShell.tsx` -- layout route inside the router, above every screen and `UserMenu`. React Router supports one active blocker.
- `src/app/screens/MapExplorerScreen.tsx` -- `selectRow` turns the layer on, selects, opens the panel and moves the map. It places `LeaveEditDialog`, and clears the edit flag when it unmounts.
- `src/features/map-explorer/ExplorerMap.tsx` -- the `adapter.onClick` handler; `onParcelClick` opens the panel and clears table filters.
- `src/app/UserMenu.tsx` -- the account `select`. "Reset" hides the popover before its dialog, so that focus can return to the menu button.
- `src/features/map-explorer/ParcelFilterBar.tsx`, `parcelRows.ts` -- the crop list comes from the rows.
- `src/components/ui/ConfirmDialog.tsx` -- reuse unchanged. `onClose` also runs after "confirm".
- `tests/unit/selection.test.ts`, `parcelRows.test.ts` -- patterns to follow. Vitest covers no React.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/unsavedForms.test.ts` (new), `src/store/types.ts`, `slices/ui.ts`, `slices/session.ts` -- tests first: track each form; hold, confirm and cancel an action; client filter and parcel layer ask by themselves; cleared on switch and reset; not stored -- E01-REQ-37.
- [x] `src/store/hooks.ts`, `index.ts` -- `useUnsavedForm(form, unsaved)`: reports, and withdraws the report when the form unmounts -- E01-REQ-37.
- [x] `src/lib/locale.ro.ts` -- texts for unsaved input, and for both cases together.
- [x] `src/app/LeaveEditDialog.tsx` renamed to `UnsavedDialog.tsx`, `AppShell.tsx`, `MapExplorerScreen.tsx` -- one dialog in the shell for the blocker and the waiting action; guard `selectRow` -- E01-REQ-37.
- [x] `src/features/map-explorer/ExplorerMap.tsx`, `src/app/UserMenu.tsx` -- guard map clicks and the account switch -- E01-REQ-37.
- [x] `tests/unit/parcelRows.test.ts`, `src/features/map-explorer/parcelRows.ts`, `ParcelFilterBar.tsx` -- tests first (added cases only): `listedCrops(rows, active)` -- E01-REQ-38.
- [x] Trial, temporary: a form in `ParcelPanel.tsx` and a way to set the boundary flag -- run every "trial" case of the ticket on the production build with a temporary Playwright script, look at screenshots, then remove it all.
- [x] Architecture document -- freeze note: date, story 1.9, the new contract, files still frozen.
- [x] `README.md`, `HANDOFF.md` -- tests and story section, with the contract for stories 2.2, 2.3, 2.4, 2.6 and 3.1.

**Acceptance Criteria:**
- E01-REQ-37: WHEN the leave question is confirmed after the Back button, also with a slowed CPU, the next screen shall open every time.
- E01-REQ-37: WHEN the question closes by cancel or Escape, the focus shall return to the control that the user used, or to the menu button after an account switch.
- E01-REQ-37: The browser console shall show no error and no warning about a second blocker.
- Boundary: All existing unit and browser tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted, and leave the statuses of the plan and the ticket as they are. Tick each task off here when it is done. Keep trial scripts and screenshots outside the repository.
- The trial form ran in a copy of the project outside the repository, so `ParcelPanel.tsx` was never changed here.
- Outside the task list: the architecture document went from version 1.2.0 to 1.3.0, because its contract changed.
- Final gates, after the review fixes: `npm run check` passes (199 unit tests); `npm run test:e2e` has 90 passes and 6 `@pending` skips.
- Second trial, after the review fixes, in a copy outside the repository with the flags set in the store: a leave whose next route redirects asked once, 10 of 10 times. Leaving by link and by Back opened the dashboard 48 of 48 times (edit, forms, both; normal CPU and 6 times slower), without a console error or warning.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

Verdicts: high 0, medium 1, low 1, false 0, maybe-false 0. 2 findings, 2 patches, no loopback.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| Q-1 | A confirmed leave of a boundary edit asks again, with the form texts, when the next route redirects | medium | patch | Reproduced 10 of 10 times: farmer, Back to `/import`. The dialog now outlives the map screen, so the flag was still set when the redirect came. "Confirm" now clears it first; 10 of 10 pass. Story 3.1 must add the lasting test, see `deferred-work.md`. |
| Q-2 | A fragment around one child is left in `MapExplorerScreen.tsx` | low | patch | True; removed. |

## Design Notes

**Store contract**, the part that epics 2 and 3 use:

```ts
type ParcelFormId = 'crop' | 'treatment' | 'observation' | 'policy';
unsavedForms: ParcelFormId[];
waitingAction: (() => void) | null;
setFormUnsaved(form: ParcelFormId, unsaved: boolean): void;
/** Runs `action`, which leaves `nextParcelId` selected. Asks first if that discards input. */
askBeforeDiscard(nextParcelId: string | null, action: () => void): void;
answerDiscard(discard: boolean): void;
```

- **Who asks:** `setClientFilter` and `setLayerVisible` ask inside the store, because only the store knows whether the parcel stays selected. `ClientTree` and `LayerControls` then need no change. Row clicks, map clicks and the account switch do more than one store action, so their callers wrap the whole action in `askBeforeDiscard`.
- **Leaving a screen** goes through the blocker, not through `waitingAction`. If Back is pressed while an action waits, leaving wins and the waiting action is dropped.
- **Why a hook:** four forms in two features need the same report and the same withdrawal on unmount, and features cannot share code with each other.
- **Texts:** unsaved input: "Continui fără salvare?", "Datele nesalvate din formularele parcelei se pierd.", "Continuă fără salvare". Both cases: the present title and button, with "Modificările nesalvate ale conturului și datele nesalvate din formularele parcelei se pierd."

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: 90 pass and 6 `@pending` scenarios stay skipped, as before.
- `git status --short` -- expected: no trial code, no file of epics 2 to 5.

**Manual checks:**
- Screenshots of the three question texts at 1440 x 900.
