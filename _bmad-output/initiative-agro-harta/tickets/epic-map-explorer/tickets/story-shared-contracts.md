---
id: 7
type: story
title: "Shared components and contracts are ready for parallel work"
parent: epic-map-explorer
covers: ["E01-REQ-25", "E01-REQ-26", "E01-REQ-27", "E01-REQ-28", "E01-REQ-29", "E01-REQ-30", "E01-REQ-31", "E01-REQ-32", "E01-REQ-33", "E01-REQ-34", "E01-REQ-35"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [5, 6]
refined: true
hitl: false
risk: high
---

# Shared components and contracts are ready for parallel work

## Description

The shared form components, rules and contracts exist, and a trial of the boundary editor shows that they hold. Epics 2, 3 and 4 can then run in parallel without a change to a frozen file.

**Story 1.7. Scenario steps made possible:** none; this story enables others.

## Requirements

- **E01-REQ-25 — Provide components:** The component library shall provide button, text field, select, date field, tabs, dialog, confirmation and message components.
- **E01-REQ-25 — Enter long text:** The text field component shall offer a multi-line form.
- **E01-REQ-25 — Show a field error:** IF a field has an error, THEN its component shall show the error text beside the field.
- **E01-REQ-25 — Change tabs by keyboard:** WHEN the user presses an arrow key on a tab, the tabs component shall open the next tab in that direction.
- **E01-REQ-25 — Close a dialog:** WHEN the user presses Escape in a dialog, the dialog component shall close and return the focus to the control that opened it.
- **E01-REQ-25 — Show the components:** The application shall show every shared component on a sample page that the navigation does not list.
- **E01-REQ-26 — Share scenario steps:** The common step definitions shall cover sign-in and parcel selection.
- **E01-REQ-27 — Prove the edit session:** A throwaway trial shall drag a vertex with Terra Draw through `startEdit` on the fallback map.
- **E01-REQ-28 — Freeze contracts:** The architecture document shall record the date on which the shared files were frozen.
- **E01-REQ-28 — Leave no file without an owner:** The architecture document shall list as frozen every source file outside the rows of epics 2 to 5.
- **E01-REQ-29 — Know every county:** The domain shall list the 41 counties and Bucharest with their official codes.
- **E01-REQ-30 — Cover declared crops:** The domain crop types shall include two-row barley, fodder plants and uncultivated land.
- **E01-REQ-31 — Carry parcel data:** The import contract shall carry the number of each parcel and an optional crop with type, season and declared hectares.
- **E01-REQ-32 — Lock other controls:** WHILE a boundary edit is open, the application shall disable the parcel table, the client tree, the layer toggles and the account menu.
- **E01-REQ-33 — Keep clicks in the editor:** WHILE a boundary edit is open, the map shall report no click to the application.
- **E01-REQ-34 — Ask before leaving:** IF the user opens another screen while a boundary edit is open, THEN the application shall ask before it discards the draft.
- **E01-REQ-35 — Share form rules:** The shared code shall provide date formats, decimal input, the two-decimal area check, the policy term and typed refusal errors.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only)
- Must not change: files that the ownership table of the architecture document gives to epics 2 to 5, except during the trial.
- Must not change: the demo data. It keeps the same 7 crops and 5 counties.
- Must not change: the `@pending` tags. No scenario is completed here.
- Not in this story: the boundary editor. `startEditSession` is a stub again when the story ends.
- Not in this story: replacing the existing selects and buttons of epic 1 with the new components. Only the confirmation dialog uses the new button.
- Not in this story: a question before a page reload or a closed tab. Both discard the draft.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-25 | Open `/componente`; use each component, the multi-line text field included, with the keyboard only | Each one works without a mouse and has a visible focus | E2E, by eye |
| E01-REQ-25, field error | A text field, a select and a date field with an error | The text is visible, and a screen reader gets it as the description of the field | E2E |
| E01-REQ-25, tabs | Right arrow on the first tab; left arrow on it | The second tab opens; the last tab opens | E2E |
| E01-REQ-25, narrow tabs | The six tab names of the parcel panel in a width of 320 pixels | Each name is readable and can be opened | E2E, by eye |
| E01-REQ-25, dialog | Open with Enter; press Escape | The dialog closes; the focus is on the button that opened it | E2E |
| E01-REQ-25, navigation | Sign in with each of the three accounts | No link to the sample page | E2E |
| E01-REQ-26 | Run scenario D and the first scenario F | They pass with the shared steps | E2E |
| E01-REQ-26, new steps | A temporary scenario: sign in as the company user, select the parcel "016" | The right panel shows parcel 016 | E2E, then removed |
| E01-REQ-27 | In the trial: drag a point, replace the draft, stop | Each drag reports a new draft; `replace` shows the given shape; `stop` removes the handles | By eye |
| E01-REQ-28 | Compare the files in `src/` with the ownership table | A dated note and the rule for existing tests are present; each file is in a row of epics 2 to 5 or is frozen | Review |
| E01-REQ-29 | `DB`; `B`; `XX` | Dâmbovița; București; no county. 42 entries in total | Unit |
| E01-REQ-30 | The crop type list | 10 types: the 7 from Phase 0 and the 3 new ones. The new ones have the Romanian names from AD-13 | Unit |
| E01-REQ-31 | `ImportParcel` with a crop, with `null`, and without a number | The first two compile; the third does not | Typecheck |
| E01-REQ-32 | In the trial, with the edit open | The four controls do not react to mouse or keyboard. Pan, zoom, base map and right panel still work. All controls work again after the edit | By eye |
| E01-REQ-33 | In the trial: click an empty place, then another parcel | The selected parcel stays selected | By eye |
| E01-REQ-34 | In the trial: choose "Panou general"; cancel; choose it again; confirm. Repeat with the browser's Back button | The draft stays after cancel; the dashboard opens after confirm. There the account menu works, and the next change of screen asks nothing | By eye |
| E01-REQ-35, dates | `2026-03-15`; a timestamp | `15.03.2026`; the same format with the time in the user's time zone | Unit |
| E01-REQ-35, decimal input | `30,90`; `30.90`; `5.000,23`; `5.000`; empty; `abc`; `-5` | 30.9; 30.9; 5000.23; 5000; the other three are rejected | Unit |
| E01-REQ-35, area check | 20.00 ha and 20.01 ha on a parcel of 19.996 ha | Accepted; too large (AD-8) | Unit |
| E01-REQ-35, policy term | A policy that starts tomorrow; ends in 31 days; ends in 30 days; ends today; ended yesterday | Not started; active; ends soon; ends soon; expired | Unit |
| E01-REQ-35, refusal errors | An error for each reason: full storage, duplicate, last administrator | The reason can be read from the error | Unit |
| Boundary, demo data | `generateSeed` for 2026-06-01, before and after the change | Identical tables | Temporary comparison |
| Boundary, demo crops | All crops in the demo data | Only the 7 crops from Phase 0 | Unit |
| Boundary, old browser data | Stored data of version 1 | Replaced by a new seed | Unit |

Verify: For each story of epics 2, 3 and 4, read its requirements and stubs, and name the files it must change. None of them is frozen.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.4 and 9
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-3, AD-5, AD-7 to AD-13, File ownership

## Notes

- Extra check for the high risk: an error here costs three agents rework, so the owner reviews the contracts before the parallel phases start.
- Decision: 2026-12-13, owner — the contract changes of the replan (AD-13) land here, before the freeze.
- Decision: 2026-12-14, owner — during a boundary edit the parcel table, client tree, layer toggles and account menu are locked until the user saves or cancels. Opening another screen asks first. Pan, zoom and the right panel still work.
- Decision: 2026-12-14, owner — after an import, the map shows all parcels of the RO identifier, not only the new ones. `ClientFilter` therefore needs no new kind.
- Decision: 2026-12-14, owner — the components have a sample page outside the navigation, with lasting browser tests.
- Decision: 2026-12-14, owner — the base map choice and the collapse bars stay enabled during a boundary edit, because they cannot end it.
- Decision: 2026-12-14, owner — a number may have a Romanian thousands point: `5.000,23` is 5000.23, and `5.000` is 5000. A point that cannot separate thousands is a decimal mark, so `30.90` is 30.9. This replaces the decision of the same day that allowed no thousands separator.
- Decision: 2026-12-14, owner — a page reload or a closed tab during a boundary edit discards the draft without a question.
- Decision: 2026-12-14, owner — E01-REQ-26 no longer names a page reload. No scenario has a reload step of its own: B6 and F4 check the saved boundary after a reload in one step, which belongs to epic 3.
- Decision: 2026-12-14, owner — a story may update an existing test, and the test helper it uses, only where its own requirement changes the expected result. It lists each change in its plan. Write this rule in the File ownership section. Known cases: stories 2.1, 2.2, 2.5 and 4.3.

Contracts that this story must add, because later stories need them in files they cannot change:

- `UiSlice` gets a flag for an open boundary edit. Story 3.1 sets it; the lock and the question in `app/` read it. Leaving the map screen clears it.
- The map adapter, not the edit session, stops the click reports: epic 3 does not own `createFallbackAdapter.ts`. Write the rule in `adapter.ts`, so that story 5.4 follows it.
- `paths.ts` moves from `app/` to `lib/`. Features must link to the map (story 4.4, epic 5), and lint forbids an import from `app/`.
- `lib/errors.ts` gets one error class for a refused action, with the reasons "storage full", "duplicate" and "last administrator" (stories 4.1, 4.2 and 4.4).
- `package.json` gets `@turf/kinks` for E03-REQ-04. Features cannot use the check inside Terra Draw (AD-3).
- `ImportParcel` in `src/store/types.ts` gets `number` and `crop`, which is `null` or the type, season year and cultivated area of `Crop`.
- `lib/locale.ro.ts` gets the three new crop names and the common form words, such as save, add, edit and delete.
- `map/layers/parcels.ts` moves to the row of epic 2 in the ownership table, because story 2.2 decides what the crop legend lists.
- `tests/e2e/support/map.ts` and `common.steps.ts` are frozen too, except for the test rule above. Each epic puts its own helpers and steps in new files. The tile stub must run for every scenario: today it runs only for `@epic-1`.
- A map layer is never removed. A feature hides one by returning it with `visible: false`; an empty list leaves the old layer on the map. A feature supplies its layers from the first render, because a layer added during an edit lies above the edit handles. Write both rules in AD-3 for stories 2.5 and 3.3.

Facts for the builder:

- A parcel and a client keep storing the county name. The code is only a key for reading files.
- Raise `STORE_VERSION` from 1 to 2, because two persisted types change (AD-10).
- `generateSeed` picks from all of `CROP_TYPES` today. Give it its own list of the current 7 crops: otherwise the demo crops change and uncultivated land can get a policy.
- `tests/unit/generateSeed.test.ts` expects a demo block in every county of `COUNTIES`. Change it to the 5 demo counties.
- Use one temporary change for the whole trial. Record its result and date in AD-5, then remove the code.
- The lock has no lasting browser test here, because no screen can open an edit yet. Story 3.1 adds it.
- No UX design exists (Decision of 2026-12-13 in the initiative Notes). The builder chooses the look of the components.
