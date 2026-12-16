---
id: 7
type: story
title: "Each client has one APIA code, and the import shows its destination"
parent: epic-clients-and-import
covers: ["E04-REQ-06", "E04-REQ-46", "E04-REQ-51", "E04-REQ-52", "E04-REQ-53", "E04-REQ-54", "E04-REQ-55", "E04-REQ-56", "E04-REQ-57", "E04-REQ-58"]
invariants: ["INV-1", "INV-5"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "docs/spec/agro-harta-spec.md", "tests/e2e/features/a-register-and-import.feature"]
after: [4]
refined: true
hitl: false
risk: medium
---

# Each client has one APIA code, and the import shows its destination

## Description

A company or a farmer gets at most one APIA code, which an administrator can correct until it is used. The import chooses it alone and shows which client receives the parcels.

**Story 4.7. Scenario steps made possible:** None. Steps A4 to A7 must keep working unchanged.

## Requirements

- **E04-REQ-06 — Accept longer codes:** The application shall accept a code of `RO` plus at least nine digits.
- **E04-REQ-06 — Keep codes unique:** IF the code exists or does not match `RO` plus at least nine digits, THEN the form shall save nothing.
- **E04-REQ-06 — Check in the store:** IF a code does not match `RO` plus at least nine digits, THEN the store shall refuse it.
- **E04-REQ-06 — Read the file with the same rule:** The preview shall compare each `farm_id` of `RO` plus at least nine digits with the chosen code.
- **E04-REQ-46 — Enter the first code:** WHEN an administrator enters an RO identifier on the import screen for a client without one, the store shall add it at once.
- **E04-REQ-46 — Focus without a preview:** WHEN a first code is stored and no preview is open, the import screen shall move the focus to "Alege fișierul".
- **E04-REQ-46 — Focus with a preview:** WHEN a first code is stored and the open preview needs an acknowledgment, the import screen shall move the focus to the acknowledgment.
- **E04-REQ-51 — One code per client:** IF a client already has an RO identifier, THEN the store shall refuse another one for that client.
- **E04-REQ-51 — Offer the first code only:** IF a client already has an RO identifier, THEN the clients screen and the import screen shall offer no control to add one.
- **E04-REQ-51 — Focus on the clients screen:** WHEN a first code is saved on the clients screen, the focus shall move to "Modifică" of that client.
- **E04-REQ-52 — Choose the only code:** WHEN the user chooses a client with exactly one RO identifier, the import screen shall choose and show that RO identifier.
- **E04-REQ-52 — Offer no list of one:** IF a client has exactly one RO identifier, THEN the import screen shall show the code as text.
- **E04-REQ-53 — Keep earlier codes:** WHERE stored data has a client with several RO identifiers, the application shall keep them with their imports and parcels.
- **E04-REQ-53 — Choose between earlier codes:** WHERE a client has several RO identifiers, the import screen shall let the user choose one of them.
- **E04-REQ-54 — Name the code:** The application shall name the RO identifier "Cod APIA (RO)" in every text of the interface.
- **E04-REQ-54 — Explain the code:** The application shall show the explanation of the Notes at each field where a user types a code.
- **E04-REQ-55 — Show the destination:** WHILE a preview is open, the import screen shall show the client, the RO identifier and the parcel count directly above the confirmation.
- **E04-REQ-55 — Follow the choice:** WHEN the user chooses another client, the import screen shall update the destination.
- **E04-REQ-56 — Keep the work:** WHEN the user chooses another client, the import screen shall keep the preview and the locations that the user gave.
- **E04-REQ-56 — Acknowledge another client:** WHILE the chosen client differs from the client at the choice of the file, the confirmation shall need an acknowledgment of the destination.
- **E04-REQ-56 — Acknowledge a complete destination:** WHILE no RO identifier is chosen, the import screen shall offer no acknowledgment.
- **E04-REQ-56 — Ask again:** WHEN the chosen client or RO identifier changes, the import screen shall discard an earlier acknowledgment.
- **E04-REQ-57 — Correct an unused code:** WHEN an administrator corrects an RO identifier without imports and parcels, the store shall replace its code.
- **E04-REQ-57 — Keep the rest:** The store shall keep the id and the client of a corrected RO identifier.
- **E04-REQ-57 — Check the correction:** IF a corrected code has a wrong format or another RO identifier has it, THEN the store shall refuse the correction.
- **E04-REQ-57 — Say why:** IF the form refuses a corrected code, THEN it shall show the reason beside the field.
- **E04-REQ-57 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse a correction.
- **E04-REQ-58 — Protect a used code:** IF an RO identifier has an import or a parcel, THEN the store shall refuse a correction of its code.
- **E04-REQ-58 — Offer no control:** IF an RO identifier has an import or a parcel, THEN the clients screen shall offer no control to correct it.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-5` (deterministic data)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the files that its section "Approved on 2026-12-16 for story 4.7" names, the existing tests below, `README.md` and `HANDOFF.md`.
- Must not change: `STORE_VERSION`, the stored data of any browser, the sample files, and the text of the six feature files.
- Must not change: the warning about another RO code in the file. It never stops the import and needs no acknowledgment.
- Must not change: the separate fields for CUI and CNP. No code is derived from them or compared with them.
- Not in this story: a code taken from the file (story 4.8).
- Not in this story: correcting a code with imports or parcels, merging two codes, or moving a code to another client (`deferred-work.md`).
- Not in this story: renaming `RoIdentifier` or other names in the code.

## Verification

"New" means a client without a code that the test creates. The demo data has none.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-06, format | `RO` plus eight, nine, ten and fifteen digits; RO000000001 | Eight refused, the others accepted with every zero; the same answer from both forms, the store and the check of `farm_id` | Unit |
| E04-REQ-06, typing | " ro9000000999 " for a new company | Stored as RO9000000999 | Unit, E2E |
| E04-REQ-06, store | "ABC", "" and `RO` plus eight digits, sent to the store without a form, as a first code and as a correction | Refused; data unchanged | Unit |
| E04-REQ-06, file | `farm_id` RO9000000055 for RO900000001 | The warning names RO9000000055 | Unit |
| E04-REQ-46 | Import screen: a new company, then " ro900000098 " | Stored and shown as its code; the field is gone | E2E |
| E04-REQ-46, focus without a preview | Import screen, with the keyboard only: a new company, type a code, Enter | "Alege fișierul" has the focus and is enabled | E2E |
| E04-REQ-46, focus with a preview | Open a file for "Agro Farm SRL (demo)", choose a new company, type a code, Enter | The acknowledgment has the focus and is not ticked; the preview stays | E2E |
| E04-REQ-46, focus while reading | Open a file for "Agro Farm SRL (demo)"; while it is read, choose a new company and register its code | When the preview is there, the acknowledgment has the focus | E2E |
| E04-REQ-51, focus | Clients screen: register the first code of a new company, then of a new farmer | "Modifică" of that client has the focus each time | E2E |
| E04-REQ-51 | Add a second code to a company with one, and to a farmer with one | Refused; data unchanged | Unit |
| E04-REQ-51, fiscal identity | A new company and a new farmer, each with its own code | Both are saved | Unit |
| E04-REQ-51, known code | Add RO900000001 to "Agro Farm SRL (demo)", which has it | Refused as a duplicate, as today | Unit |
| E04-REQ-51, controls | Administrator: every demo client, then a new company | No control to add a code; then one for the new company only, until it has a code | E2E |
| E04-REQ-52 | Choose "Agro Farm SRL (demo)" | RO900000001 as text; a file can be chosen at once | E2E |
| E04-REQ-52, several files | Import two files for RO900000001 | Two imports under the same code; every earlier parcel stays | E2E |
| E04-REQ-53 | Stored data of version 4 with RO900000001 and RO900000002 for "Agro Farm SRL (demo)", as today's demo data has it | Loaded unchanged; both codes in both trees; 10 parcels for the company user; no control to add a code | Unit, E2E |
| E04-REQ-53, import | The same data; choose the company | A list of both, none chosen; an import for RO900000002 is stored under it | E2E |
| E04-REQ-54 | Every screen, with each message about a code | "Cod APIA (RO)" or its sentence form; nowhere "identificator RO", "identificatorul RO", "cod RO", "codul RO" or "codurile RO", in small or capital letters. The column `COD_RO` of a file keeps its name | E2E, search in the texts |
| E04-REQ-54, explanation | The form of the clients screen, its correction, and the field of the import screen | The explanation at each | E2E |
| E04-REQ-55 | demo-ialomita-stereo70.zip for "Agro Farm SRL (demo)" | Client, RO900000001 and 4 parcels, with nothing between them and the button. An acknowledgment stands above them | E2E |
| E04-REQ-55, two farmers | Two farmers with the same name | The destination shows the CNP too | E2E |
| E04-REQ-55, no client | With an open preview, set the client back to "Alege" | The preview stays; the destination says that no client is chosen; the confirmation is disabled | E2E |
| E04-REQ-55, no code | With an open preview, choose a new company | The company, without a code; the confirmation is disabled | E2E |
| E04-REQ-56 | Two parcels without a location. Give both values, then another locality for one parcel, then choose "Ion Popescu (demo)" | The preview and all answers stay; the destination shows RO900000006; the confirmation is disabled until the acknowledgment; the import is then stored for RO900000006 | E2E |
| E04-REQ-56, again | Acknowledge, then choose a third client | The acknowledgment is needed again | E2E |
| E04-REQ-56, two earlier codes | Stored data with two codes for one client. Open a file for another client, choose this client and its first code, acknowledge, then choose its second code | The acknowledgment is needed again | E2E |
| E04-REQ-56, back | Choose another client, then the first one again | No acknowledgment; the confirmation is enabled | E2E |
| E04-REQ-56, while reading | Choose another client while the file is still read | The acknowledgment is needed | E2E |
| E04-REQ-56, next file | After a change of the client, choose another file | No acknowledgment, because the file was chosen for this client | E2E |
| E04-REQ-56, first code | With an open preview, choose a new company and register its code | The preview stays; no acknowledgment is offered before the code is stored, and it is needed afterwards | E2E |
| E04-REQ-56, warning | demo-braila-apia.zip for RO900000005, then "Ion Popescu (demo)" | The warning about RO900000005 and the acknowledgment; the import is stored with the warning | E2E |
| E04-REQ-57 | A new company with RO900000099; correct it to " ro900000098 " | RO900000098 with the same id and client, also after a reload; RO900000099 is free again | Unit, E2E |
| E04-REQ-57, unchanged | Save the correction without a change | Saved; data the same | Unit |
| E04-REQ-57, refused | Correct it to RO900000001; "ABC" | A message at the field for each; data unchanged | Unit, E2E |
| E04-REQ-57, unknown | Correct an unknown id | `AccessDeniedError`; data unchanged | Unit |
| E04-REQ-57, other roles | Company user, for an unused code of the own company | `AccessDeniedError`; data unchanged; no control | Unit, E2E |
| E04-REQ-58 | Correct a code with an import and parcels; with parcels only; with an import only | Refused each time; data unchanged | Unit |
| E04-REQ-58, control | Administrator: the code of a new company, before and after an import | A control to correct it; then none | E2E |
| Boundary, demo data | `generateSeed` for 2026-06-01, before and after the change | 7 codes, 8 imports, 40 parcels. Different: RO900000002 is gone; its import keeps the id `import-ro-02`, the date and the user, and has the code RO900000001 and the file name `parcele_RO900000001_2_demo.zip`; its four parcels have another `roIdentifierId` and `COD_RO`. All else is identical | Unit, temporary comparison |
| Boundary, one code | `generateSeed` for 2026-06-01 | No client has two codes | Unit |
| Boundary, stored data | `STORE_VERSION`; stored data of version 4 with a user's own changes | 4; loaded unchanged | Unit |

Verify: Open a file for one client, choose another client, and import only after the acknowledgment.

**Gate:** `npm run check` and the complete `npm run test:e2e` pass, with all scenarios A to F and no skipped test.

## Changed test expectations

Measured on 2026-12-16 in a copy outside the repository, with the new format, one code per client and the new demo data: 21 of 772 unit tests and 35 of 330 browser tests failed, and every scenario A to F passed. The cases that follow from the new texts, the chosen code and the acknowledgment were found by reading the tests. No other expected result may change. If the build finds one more, it goes in the plan with its reason, and a change without one of these reasons needs Radu's approval.

| Reason | Why the expectation changes |
| --- | --- |
| **R1** | The format is at least nine digits (E04-REQ-06) |
| **R2** | A client gets one code only (E04-REQ-51), so the test needs a new client. The rule under test stays |
| **R3** | RO900000001 takes over the parcels of RO900000002 in the demo data |
| **R4** | The new name of the code (E04-REQ-54) |
| **R5** | The only code is chosen and shown as text (E04-REQ-52) |
| **R6** | Another client needs an acknowledgment (E04-REQ-56) |

Unit tests:

| File | Test | Change | Reason |
| --- | --- | --- | --- |
| `roIdentifiers` | "puts it last with its own id…", "never changes an existing one…" | New clients as owners | R2 |
| `roIdentifiers` | "is corrected" (3 cases) | A new client as owner | R2 |
| `roIdentifiers` | "is refused the second time, also for the same client" | A new client; still refused as a duplicate | R2 |
| `roIdentifiers` | "is refused by the form without nine digits after RO" | RO9000000999 moves to the accepted codes; the title says "fewer than nine" | R1 |
| `importRequest` | "has the format of a code" | RO9000000999: `false` becomes `true` | R1 |
| `previewParcels` | "are ignored for the value…" | RO9000000055 is named in the warning | R1 |
| `previewParcels` | "name the other RO codes and the chosen one" | Text | R4 |
| `previewParcels` | "say that … numbers are known" (3 cases) | Text | R4 |
| `confirmImport` | "keeps the warnings and the crops of the preview…" | Text | R4 |
| `confirmImport` | The 6 tests of "a confirmed import" that use `OWN_RO` | `OWN_RO` is `ro-01`; no expected result changes | R3 |
| `confirmImport` | The 5 tests of "a storage that refuses the import" | The earlier saved codes belong to new clients; no expected result changes | R2 |
| `access` | "keeps every parcel under…" (3 of 4 cases) | `ro-02` goes away; the single code is `ro-01` | R3 |

Browser tests:

| File | Test | Change | Reason |
| --- | --- | --- | --- |
| `support/clients` | `ALL_ROWS` | RO900000001 has 10 parcels; the row of RO900000002 goes away | R3 |
| `client-tree` | "the administrator sees every client…", "a collapsed holding…", "the company user sees only…", "every level starts expanded…" | The same two rows; 4 rows below the holding instead of 5; 3 rows for the company user instead of 4 | R3 |
| `client-tree` | "a selected node narrows the parcels…", "a collapsed row is marked…" | RO900000003 with 6 parcels, and RO900000001, instead of RO900000002 | R3 |
| `clients` | The 10 tests that read `ALL_ROWS` ("the administrator sees every client…" to "an account switch shows every level expanded") | The rows above; positions in the list one lower | R3 |
| `clients` | "other users see only their own clients…" | Also the number of controls: 3 + 9 + 3, because every demo client has a code | R2, R3 |
| `client-access` | "a new RO code shows under its company or farmer…" | New clients; texts. After the save, the focus is on "Modifică" of the client, because the button for a code is gone | R2, R3, R4 |
| `client-access` | "a collapsed client opens and shows its new code…" | A client without a code has no rows to collapse, so only the corrected typing stays | R2 |
| `client-access` | "the form refuses a code…" | New clients; RO9000000999 is accepted; texts. The case of the same code for the same client goes away, because the form cannot open there; the unit test "is refused the second time, also for the same client" keeps it | R1, R2, R4 |
| `client-access` | "a user with a second company…", "an administrator who limits the own access…" | The rows above | R3 |
| `client-access` | "only an administrator sees the users and the controls…" | Looks for the new names of the controls, also for the correction. With the old name it would pass without testing anything | R4 |
| `client-access` | The 4 tests that use the permission "Administrează clienții și codurile RO" | The new text of the permission | R4 |
| `client-access` | "a user who manages clients or users…" | A new company gets the code | R2 |
| `confirm-import` | "confirm waits for the RO identifier after another client is chosen" | Waits for the acknowledgment; the code RO900000006 is already chosen | R5, R6 |
| `confirm-import` | "a confirmed import is stored…", "the next file replaces the result…" | The chosen code is text, not an option | R5 |
| `confirm-import` | "a company user imports for the own company", "the result and the link keep the RO identifier…" | RO900000001 with 14 parcels instead of RO900000002 with 8 | R3 |
| `confirm-import` | "the same file can be imported again…", "an import with a warning…" | Text | R4 |
| `confirm-import` | "the link turns the parcels on…", "a full storage keeps the earlier data…", "after a refused import…" | A new company with the new code, registered before the file is chosen | R2, R3 |
| `confirm-import` | "a new RO code is stored at once…", "a new RO code of a farmer is corrected" | New clients; the field is gone afterwards instead of empty | R2, R5 |
| `confirm-import` | "a new RO code for the same client keeps the open preview" | The code is the first one of a new client, chosen after the file, so the acknowledgment is needed | R2, R6 |
| `confirm-import` | "only an administrator is told to enter the first code…" | Texts | R4 |
| `confirm-import` | "a bad RO code is refused…", "another client gets an empty field…" | New clients; texts; no code is shown instead of an empty list | R2, R4, R5 |
| `confirm-import` | "a company user gets the own codes…" | RO900000001 as text instead of a list of two | R3, R5 |
| `shp-import` | "no file can be chosen or dropped before…" | A new client without a code, because the demo clients have theirs chosen at once | R5 |
| `shp-import` | "an account switch" and "a data reset" discard the preview and a file that is read (4 tests) | No code is shown instead of an empty list | R5 |
| `shp-import` | "a company user sees only the own company…" | RO900000001 as text instead of a list of two | R3, R5 |
| `shp-import` | "a client without an RO identifier gets a message" | Text; no code is shown instead of a disabled list | R4, R5 |
| `import-check` | "another RO code in the file gives a warning…" | Text | R4 |
| `import-check` | "another client keeps the preview and the answers, without the two warnings…" | Texts. The code RO900000006 is chosen at once, so the warning about the code of the file stays. The warning about known numbers goes away as before | R4, R5 |
| `parcel-details` | The values of the general tab | "Cod APIA (RO): RO900000007" | R4 |
| `dashboard` | "the client selected in the tree narrows the figures…" | RO900000003 with 137,30 ha and 86,49 ha instead of RO900000002 | R3 |

The helpers for the fields and buttons of a code, in `support/clients` and `support/import`, change with R4 and R5.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, sections 3.1, 3.2 and 14
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-9, AD-10, AD-13, AD-14, File ownership
- scenario — tests/e2e/features/a-register-and-import.feature, steps A4 to A7
- regulation — https://legislatie.just.ro/Public/DetaliiDocument/280442, Art. 3 and Art. 4

## Notes

- Decision: 2026-12-16, owner — one APIA code per CUI or CNP. What this replaces in stories 4.2 and 4.4 is in the Notes of the epic. Those stories stay as they are.
- Decision: 2026-12-16, owner — the demo data merges RO900000002 into RO900000001 and keeps both imports. The tests that depend on it change as listed above.
- Decision: 2026-12-16, owner — existing browsers are neither migrated nor reset, and clients with two codes keep both.
- Decision: 2026-12-16, owner — the only code is chosen without a click. The preview and the answers stay when the client changes, the destination stands directly above the confirmation, and another client needs an explicit acknowledgment.
- Decision: 2026-12-16, owner — an administrator can correct a code only while it has no import and no parcel, in the store and on the screen. Other corrections are separate work.
- Decision: 2026-12-16, owner — the frozen files of the architecture section "Approved on 2026-12-16 for story 4.7" may change. `store/types.ts` may change only for the new action that corrects a code.
- Decision: 2026-12-16, owner — the correction is offered on the clients screen only, in the row of the code.
- Decision: 2026-12-16, owner — back at the client for which the file was chosen, no acknowledgment is needed.
- Decision: 2026-12-16, owner — only another client asks for the acknowledgment. Between two earlier codes of the client for which the file was chosen, the destination above the confirmation is enough.
- Decision: 2026-12-16, owner — the focus is never lost when the field for a code goes away. On the clients screen it goes to "Modifică" of the client. On the import screen it goes to the file button without a preview, and to the acknowledgment when the open preview needs one. Browser tests cover both screens.
- The file button is disabled while a file is read, so it cannot take the focus then. The same rule applies when the reading ends: the acknowledgment with a preview, the file button after an unreadable file.
- In this story, an open preview always needs the acknowledgment after a first code: a file is taken only for a client with a code, so the client was changed.
- Decision: 2026-12-16, owner — the new texts below are the ones to use.
- The explanation: "Codul unic de identificare atribuit de APIA, format din RO urmat de cel puțin 9 cifre."
- The texts: field and labels "Cod APIA (RO)"; button "Adaugă cod APIA (RO)"; correction "Corectează"; wrong format "Scrie RO urmat de cel puțin 9 cifre, de exemplu RO900000099."; duplicate "Codul APIA (RO) este deja înregistrat."; no code "Clientul ales nu are un cod APIA (RO), deci nu se poate importa un fișier pentru el."; for administrators "Clientul ales nu are un cod APIA (RO). Adaugă-l mai jos, ca să poți importa un fișier pentru el."; warning "Codul APIA (RO) din fișier (…) diferă de cel ales (…)."; known numbers "… există deja la acest cod APIA (RO)."; before a file "Alege întâi un client cu cod APIA (RO)."; search in the parcel table "Caută număr, proprietar, cod APIA (RO) sau localitate"; permission "Administrează clienții și codurile APIA (RO)"; acknowledgment "Confirm că parcelele se importă pentru clientul {name}, cod APIA (RO) {code}."
- The button of the correction must not contain "Adaugă" or "Modifică": a browser test counts the controls with these words.
- `ParcelPreview` keeps the answers of the user in its own state. Do not give it a key that depends on the client.
- The browser tests read every element with the role `status` in the preview as a warning. The destination is plain text, so it must not use `Message`. It is no heading either, because a test helper expects one heading in the preview.
- The store reports a known code as a duplicate before it looks at the client, so that an existing test keeps its result.
- An open client with a new code is expanded by the clients screen today. A client without a code has no rows below it, so check whether that part is still needed.
- `Field` has no place for an explanation, and `components/ui/` is frozen. The form for a farmer shows its request in a paragraph of its own; do the same here.
- A VAT number of `RO` and nine or ten digits also has the format of a code. Only the explanation helps against this mistake; a comparison with the CUI is not asked for.
- No later amendment of the order was found on 2026-12-16, but the history on the legislative portal did not load.
- The README describes the code, the import and the correction: update it in this story.
