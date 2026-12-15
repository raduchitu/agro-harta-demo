---
id: 9
type: story
title: "The map explorer is ready for the record forms"
parent: epic-map-explorer
covers: ["E01-REQ-37", "E01-REQ-38"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [5, 7]
refined: true
hitl: false
risk: medium
---

# The map explorer is ready for the record forms

## Description

The application can ask before unsaved input in a parcel form is lost, and an active crop filter always shows its crop. Both change frozen files, so they land before epics 2, 3 and 4 start.

**Story 1.9. Scenario steps made possible:** none; this story enables the forms of epic 2.

## Requirements

"Unsaved input" means that a parcel form reports values that differ from the saved record, or from the empty form for a new record.

- **E01-REQ-37 — Ask on a new selection:** IF the user selects another parcel, a block or empty map while a form has unsaved input, THEN the application shall ask first.
- **E01-REQ-37 — Ask on a lost selection:** IF turning off the parcel layer or choosing a client would clear the selected parcel with unsaved input, THEN the application shall ask first.
- **E01-REQ-37 — Ask before leaving:** IF the user opens another screen or switches the account while a form has unsaved input, THEN the application shall ask first.
- **E01-REQ-37 — Stay:** WHEN the user cancels the question, the application shall keep the input, the selection, the client filter, the layers, the account and the screen.
- **E01-REQ-37 — Leave table and map alone:** WHEN the user cancels the question, the application shall keep the table's search and filters and the map view.
- **E01-REQ-37 — Continue:** WHEN the user confirms the question, the application shall discard the input and complete the action.
- **E01-REQ-37 — Ask once:** IF a boundary edit and unsaved input are both open when the user leaves the screen, THEN the application shall ask one question.
- **E01-REQ-37 — Track each form:** WHILE at least one of several parcel forms has unsaved input, the application shall treat the parcel as unsaved.
- **E01-REQ-37 — Stay silent:** WHILE no form has unsaved input, the application shall change the selection, the screen and the account without this question.
- **E01-REQ-38 — Name the active crop filter:** WHILE a crop filter is active, the filter shall show the chosen crop, also when no parcel has that crop.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: the lock and the question of a boundary edit (E01-REQ-32 to 34).
- Must not change: selecting the parcel that is already selected and collapsing the right panel keep the input and ask nothing.
- Must not change: the "no match" message and its button (story 1.5). A table filter is cleared only by the user, by a click on a parcel that it hides (E01-REQ-17), by an account switch, by a demo reset or by leaving the map.
- Must not change: what the browser stores (AD-10). Unsaved input is never stored.
- Not in this story: the forms themselves (stories 2.2, 2.3, 2.4 and 2.6).
- Not in this story: actions inside a tab, such as opening another record. Stories 2.2, 2.3 and 2.6 have a rule for them.
- Not in this story: a question before a page reload, a closed browser tab or a Back that leaves the application. Each discards the input, as for a boundary edit.
- Not in this story: a second question before a demo reset. Its own question already says that changes are lost.

## Verification

No parcel form exists yet. The cases marked "trial" use a temporary form in the right panel and on the details screen, because the tabs come with story 2.1. The trial code is removed at the end. Story 2.2 adds the lasting browser tests.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-37, new selection | Trial: select row 016 and type in the form; select row 017; cancel. Repeat with a click on parcel 017 on the map, on a block and on empty map | One question each time; the input and parcel 016 stay | By eye |
| E01-REQ-37, lost selection | Trial: with input on parcel 016, turn the parcel layer off; cancel. Then choose "Maria Ionescu (demo)" in the tree; cancel | The layer stays on; the client filter does not change; the input stays | By eye |
| E01-REQ-37, hidden parcel | Trial: with input on parcel 016, search "Nuci"; click parcel 017 on the map; cancel. Then click it again and confirm | After cancel the search stays and the map does not move; after confirm parcel 017 is selected and the search is empty | By eye |
| E01-REQ-37, selection kept | Trial: with input on parcel 016, choose "Agro Farm SRL (demo)" in the tree | No question; the input stays | By eye |
| E01-REQ-37, leaving | Trial: with input, open "Panou general"; press the browser's Back button; switch the account. Cancel each, then confirm each | Cancel keeps everything; confirm completes the action, and the next change asks nothing | By eye |
| E01-REQ-37, details screen | Trial: with input on "Detalii parcelă", open "Hartă"; cancel; confirm | The same as on the map screen | By eye |
| E01-REQ-37, ask once | Trial: set the flag of an open boundary edit by hand, because no editor exists yet; type in the form; open "Panou general"; confirm | One question, then the dashboard | By eye |
| E01-REQ-37, several forms | Two forms report unsaved input; one is saved; then the other | Unsaved, unsaved, saved | Unit |
| E01-REQ-37, cleared | Unsaved input; confirm, switch the account or reset the demo data | Nothing is unsaved afterwards | Unit |
| E01-REQ-37, not stored | Report unsaved input and read the browser's stored data | No trace of it | Unit |
| E01-REQ-38 | The active filter is "Porumb" and no row has corn | The list of crops still has "Porumb" | Unit |
| E01-REQ-38, inactive | No filter, and no row has corn | The list has no "Porumb" | Unit |
| Boundary, existing tests | All tests of stories 1.4, 1.5 and 1.7 | They pass without a change | Unit, E2E |

Verify: After story 2.2, change a crop without saving and select another parcel. The application asks first.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.5 and 13
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-10, AD-11, File ownership
- related — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-shared-contracts.md, E01-REQ-32 to 34

## Notes

- Decision: 2026-12-15, owner — the application asks before it discards unsaved input when the user selects another parcel.
- Decision: 2026-12-15, owner — the misleading crop filter is fixed before epic 2, not accepted.
- Decision: 2026-12-15, owner — the question also covers every other action that closes the form: a block, empty map, the parcel layer, the client tree, another screen and an account switch.
- Decision: 2026-12-15, owner — the crop filter stays active and names its crop, because a changed crop is not one of the events that clear a filter in story 1.5.
- One story holds both changes, because both prepare frozen files for the same forms and neither can be seen in the browser before story 2.2.
- This is the coordinated story that the freeze of 2026-12-14 asks for. Add its date and the new contract to the freeze note in the architecture document. The files stay frozen afterwards.
- A click on a parcel or a row does more than select: it can open the right panel, clear the table filters, turn the parcel layer on and move the map. Ask before all of it, not only before the selection.
- Four forms in two features can have unsaved input at the same time, and features cannot import each other (AD-11). The store contract must therefore track each form, not one shared yes or no.
- React Router supports one active blocker at a time. `LeaveEditDialog` already uses it, so one question must serve both cases. It sits only in the map screen today; the details screen needs it too.
- For story 3.1: its browser tests of the boundary question must still pass through this shared question.
- Why the filter misleads: its list holds only the crops found in the rows. When the last corn parcel changes, "Porumb" leaves the list and the browser shows the first option, "Toate culturile", while the filter still works.
