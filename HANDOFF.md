# agro-harta-demo handoff

Dated navigation aid, one section per workstream. Not a source of requirements
or approval; see `AGENTS.md`.

## Epic 5: analytics, export and Google Maps, closed

Updated: 2026-12-17. Base revision `741afdc`; the change is uncommitted, together with story 5.4.

- **State:** marked done with Radu's approval, in `epic-analytics-and-polish.md`. Stories 5.1, 5.2, 5.6, 5.3 and 5.4 are done, 5.5 is
  dropped. All five epics are now done. No retrospective was run.
- **"Done when" of the epic:**
  - No scenario has `@pending`, and `npm run test:e2e` passes on the demo map: 463 tests, none skipped (story 5.4 gates).
  - The same parcels for the same filters: the parity tests of story 5.2.
  - The export: checked by Radu in story 5.3.
  - Google with the key, the demo map without it or on a failure: story 5.4, and Radu's check of scenarios B, D and E on Google.
  - No `TODO(` or stub is left in `src/`.
  - Not recorded: Radu's click-through of every screen as the administrator, the company user and the farmer.
- **Next step:** Radu's commit and the Vercel deploy.

## Story 5.4: the Google map

Updated: 2026-12-17. Base revision `741afdc`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-17 after his check of scenarios B, D and E on Google. The plan
  `story-google-maps-plan.md` in `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/` owns the status.
  Its Implementation Notes and Plan Change Log hold the evidence and the two deviations found in the smoke.
- **Built:** `vite.config.ts` reads the key from `google_apy_key_demo` (empty in mode `e2e`, which `playwright.config.ts` now uses);
  `createMapAdapter` picks Google or the demo map and exports `useIsDemoMap()`; `map/google/` has the loader with the failure flag
  (`googleMaps.ts`), the adapter (polygon overlays, dashed polylines, z-indexes below Terra Draw) and its edit session;
  `map/terraDrawSession.ts` is the Terra Draw session shared by both maps. `MapView` creates its map again when Google fails.
  The three features take the label from the hook. Docs: README configuration, `.env.example`, arch spine 1.10.0 (AD-4, AD-5,
  a "Changed on" entry, the deferred row removed). `tsconfig.json` gained the `google.maps` types.
- **Verified:** `npm run check` passes (948 unit tests); `npm run test:e2e` with the key in the file: 463 passed, none skipped; the
  key is in the normal build and absent from the `e2e` build. A headless smoke on Google (about 14 map loads of the day's 100)
  covered the three maps, clicks, edit with a drag, leaving during an edit, the base maps, a wrong key and a blocked script.
- **Review:** lens `quick`, 5 findings, in the plan's Review Triage Log. Patched: the z-index range (1,000,000 per layer), and the
  docs no longer claim that a spent quota falls back (deferred as unverified in `deferred-work.md`). Rejected: a hanging script, and
  the ambient `google.maps` types. The gates ran again after the patches.
- **Fixed after the review, with Radu's approval:** a key rejected while an edit is open let the new demo map report clicks, so
  another parcel could get the draft. `OpenEdit` now keeps its adapter, and `EditToolbar.tsx` ends an edit whose map was replaced,
  as "Renunță" does. Checked on Google with `window.gm_authFailure()` called by hand during an edit (2 map loads): the editor closes,
  the label shows, the table selects again; no console error.
- **Verified by Radu:** scenarios B, D and E by hand on Google Maps, 2026-12-17; they pass.
- **Not verified:** the Vercel deploy, the five-times open-and-leave check of the story Notes, and a spent daily quota.
- **Next step:** Radu's commit and his deploy. Every story of epic 5 is now done or dropped; closing the epic is his call.

## Story 5.3: the Excel export

Updated: 2026-12-17. Base revision `56f85be`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-17 after his check of the export. The plan `story-excel-export-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/` owns the status; its Review Triage Log has the review.
- **Built:** "Exportă în Excel" at the end of the parcel table's filter bar (disabled on an empty table) and above the insurance table (absent
  on no match). Both download `parcele-demo-<today>.xlsx`: the demo label, the Romanian headers, then the rows in the table's order with
  8 table columns, 8 policy columns, "Valabilitate" and the imported attributes.
- **How it works:** `lib/export.ts` has the pure `exportSheet` and `downloadParcels`. Frozen files changed as the plan lists: `ParcelTable.tsx`,
  `ParcelFilterBar.tsx` (a `children` slot) and `lib/locale.ro.ts` (two texts). The arch spine is 1.9.0 with a "Changed on" entry.
- **Review:** lens `quick`, 4 findings: this handoff's stale status fixed, 3 rejected with a reason (no Excel check yet is Radu's manual step;
  imported days before March 1900 would get a wrong serial, judged unlikely; no test of the insurance figures after an export, no defect).
- **Verified locally after the review:** `npm run check` passes (917 unit tests, 18 of them in `export.test.ts`); `npm run test:e2e`: 463 pass,
  none skipped, scenarios A to F included. No existing test changed; `STORE_VERSION` stays 4. The review fix touched only this file.
- **Verified by Radu:** the export, 2026-12-17.
- **Not verified:** browsers other than Chromium.
- **Known cost:** SheetJS adds about 330 kB (110 kB gzip) to the bundle. The sheet tab keeps the SheetJS name "Sheet1".
- **Next step:** Radu's commit. The build order continues with story 5.4, the Google map.

## Story 5.6: the coverage map and the distribution

Updated: 2026-12-17. Base revision `a850bac`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-17 after his check by hand. The plan `story-coverage-map-and-distribution-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/` owns the status. Its Review Triage Log has the review.
- **Built:** on the insurance screen, between the figures and the table:
  - a satellite map of the table's parcels in their coverage colours, with the legend beside it and "Hartă demo";
  - two charts, per company or farmer and per current crop, each bar green and red with both hectares as text.

  The map fits again at each filter change. A parcel click opens "Asigurare", a client bar chooses the client, a crop bar sets the crop
  filter. "Fără cultură" is last and sets nothing. With no match, only the empty state shows.
- **How it works:** `coverageDistribution.ts` (pure) groups the rows, with the hectares of `coverageFigures`. `CoverageMap.tsx` and
  `DistributionChart.tsx` are new in `features/insurance/`. Browser helpers for this map are in `tests/e2e/support/coverageMap.ts`, a copy of
  the fit math of the frozen `support/map.ts`.
- **Review:** four lenses, 33 findings in 25 rows: 12 fixed (mostly missing tests, plus the Romanian "ha asigurate", wrapping names, and
  `coverageFigures` per bar), 13 rejected with a reason. The fixes had no second review.
- **Verified locally after the fixes:** `npm run check` passes (899 unit tests); `npm run test:e2e`: 454 pass, none skipped, scenarios A to F
  included. No frozen file, no existing test changed.
- **Known limit:** with no filter, each of the 40 parcels is a speck of 4 to 5 pixels, so the colours read only after a filter or a zoom.
- **Verified by Radu:** the screen by hand, 2026-12-17.
- **Not verified:** browsers other than Chromium.
- **For story 5.4:** check this map on Google Maps by hand too.
- **Next step:** Radu's commit. The build order continues with story 5.3, which is not refined yet.

## Refinement of story 5.6: the coverage map and the distribution

Updated: 2026-12-17. Base revision `def4bc6`; committed as `a850bac`.

- **State:** approved by Radu on 2026-12-17; `refined: true`, state `backlog` (no plan file yet). File:
  `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-coverage-map-and-distribution.md`.
- **Owner decisions of 2026-12-17**, in the Notes of the story: a map click opens "Asigurare"; one bar per client or crop, split green and red, with
  both hectares; largest first, ties by name; satellite only, legend with the map; companies and farmers get bars, holdings none; "Fără cultură" bar
  last and not clickable; the map fits each filter change; with no match, the empty state alone. The epic assumption on farmer bars is now a `Decision:`.
- **Also changed:** the context of the entry in `tickets.toml`, to match the file.
- **Verified:** `spec_lint.py` has no finding, `tickets.py trace` is clean. The numbers in the Verification table come from a throwaway unit test on
  demo data for 2026-06-01, deleted afterwards. No frozen file needs to change, by reading the code. No application code changed.
- **Next step:** none; see story 5.6 above.

## Story 5.2: the insurance screen

Updated: 2026-12-17. Base revision `9fd62b0`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-17. The plan `story-insurance-overview-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/` owns the status; its Review Triage Log has the review.
- **Built:**
  - **Shared filters:** client choice, county, crop and the new provider, shared by the parcel table, the dashboard and the insurance screen.
    The table keeps its search and three statuses. The insurance screen has its own insured/uninsured filter, which the dashboard follows.
    The filters stay when the map closes; an account switch and a reset clear them.
  - **Insurance screen:** seven filters, six figures, and a table whose row opens the "Asigurare" tab.
  - **Dashboard:** follows the filters, lists the active ones, and has "Șterge filtrele".
- **How it works:** the shared rules are in the new `src/lib/parcelFigures.ts` (E05, noted under AD-11; spine version 1.8.0).
  `ParcelSummary.provider` is new. The table's clear and reveal reset `NO_TABLE_FILTERS`, which leaves the insured filter alone.
- **Owner decisions used:** the two provider texts in the frozen `features/map-explorer/locale.ro.ts`, and type/import-only edits to
  `parcelSummary.test.ts`, `parcelRows.test.ts`, `coverageFigures.test.ts`. The only other existing test changed is the approved one in `parcel-table.spec.ts`.
- **Review:** one reviewer, 7 findings. 4 were fixed (no second review). 3 were rejected, and the plan's Review Triage Log says why:
  - The insured-ha column shows the policy's own area, by the ticket.
  - Browser Back can reopen "Asigurare".
  - Part of a unit parity check repeats the same rule.
- **Verified locally after the fixes:** `npm run check` passes (884 unit tests); `npm run test:e2e`: 436 pass, none skipped, scenarios A to F included.
- **Not verified:** browsers other than Chromium.
- **For later stories:** 5.6 builds the coverage map and the distribution on this screen; 5.3's export follows the table filters and search.
- **Next step:** Radu's commit. The build order continues with story 5.6, which is not refined yet.

## Refinement of story 5.2: the insurance screen

Updated: 2026-12-17. Base revision `370cadd`; the changes are uncommitted and documents only.

- **State:** approved by Radu on 2026-12-17; `refined: true`, state `backlog` (no plan file yet). File:
  `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-insurance-overview.md`.
- **Owner decisions of 2026-12-17**, in the Notes of the story: the status filter is not shared (the dashboard follows the insurance
  screen's); the search narrows the parcel table only; client totals ignore the other filters; the dashboard lists the active filters
  with "clear filters"; the provider matches expired policies; "clear filters" also clears the client choice; a farmer has no holding or
  company list; the insurance table has the full columns. One line in the epic Notes records the narrowing of E05-REQ-18.
- **Also settled:** a list with no client in the scope is hidden (the company user has no farmer list), the table shows three statuses,
  the lists show the owner of a chosen APIA code, and the share has one decimal. All are `Decision:` lines; no assumption is left.
- **Verified:** `spec_lint.py` has no finding, `tickets.py trace` is clean. The numbers in the Verification table come from a throwaway
  unit test on fresh demo data, deleted afterwards. No application code changed.
- **Next step:** Radu's commit, then the build of 5.2 with `bmad-build` in a fresh chat. Starting it is Radu's call.

## Story 5.1: the dashboard

Updated: 2026-12-17. Base revision `2c588d8`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-17 (one reviewer, 3 low findings, all fixed). The plan `story-dashboard-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/` owns the status; its Review Triage Log has the review.
- **Built:** the placeholder is gone. Below the two area figures the dashboard now shows:
  - the totals (holdings, companies, farmers, parcels, hectares); the farmer sees no holding or company total;
  - two HTML bar charts, hectares by current crop and by coverage status, in the map colours and with their hectares as text, or "no parcels" instead;
  - for users with `shp.import`, the five newest imports, each linking to the import screen;
  - "Deschide harta" and "Deschide clienții".

  Everything follows the client choice.
- **How it works:** the pure functions are in `features/dashboard/dashboardTotals.ts`. It copies the rule of `isUnderFilter` from the frozen `store/scope.ts`, and a unit test keeps the copy in step.
- **Decisions in the plan:**
  - The charts use HTML bars, not Recharts.
  - The crop chart lists only crops with parcels, then "Fără cultură", as the map legend does.
  - The area figures stay the only `dl` in `main`, because five existing tests count its two values.
- **For story 5.2:** the 4 functions of `dashboardTotals.ts` and `BarChart` in `DashboardPage.tsx` are what the insurance screen may reuse (see the epic Notes).
- **Existing tests changed:** only the first test of `dashboard.spec.ts`, which now expects no placeholder.
- **Review:** one reviewer, 3 low findings, all fixed: a 2-pixel bar at 0 ha, no browser test for "Fără cultură", and a wrong unit test input. The fixes had no second review.
- **Verified locally after the fixes:** `npm run check` passes (835 unit tests). `npm run test:e2e`: 410 pass, none skipped, with all scenarios A to F.
- **Verified by Radu:** the dashboard by hand, 2026-12-17.
- **README:** the status, the dashboard and the test lists describe the new dashboard.
- **Not verified:** browsers other than Chromium.
- **Next step:** Radu's commit. The build order continues with story 5.2, which is not refined yet.

## Refinement of story 5.1: the dashboard

Updated: 2026-12-17. Base revision `768442c`; the changes are uncommitted and documents only.

- **State:** approved by Radu on 2026-12-17; `refined: true`, state `backlog` (no plan file yet). File: `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-dashboard.md`.
- **Owner decisions of 2026-12-17:** in the Notes of the story: client totals count the chosen client and those under it; five newest
  imports, following the client choice; the farmer does not see the holding and company totals. In the epic Notes: 5.1 keeps its code in
  `features/dashboard/`, and 5.2 moves what it reuses.
- **Also changed:** the open question about counting clients under the other filters moved to the Notes of story 5.2.
- **Also settled:** hectares as text on the charts, file name, client and date per listed import, and the map colours; now `Decision:` lines.
- **Verified:** `spec_lint.py` has no finding, `tickets.py trace` is clean. The numbers in the Verification table come from a throwaway
  unit test on fresh demo data (deleted afterwards). No application code changed.
- **Next step:** Radu's commit, then the build of 5.1 with `bmad-build` in a fresh chat. Starting it is Radu's call.

## Refinement of epic 5: analytics, export and Google Maps

Updated: 2026-12-17. Base revision `6c25102`; the changes are uncommitted and documents only.

- **State:** Radu approved the epic on 2026-12-17; it is `refined: true`. Its stories are `refined: false` until each is detailed. Story 5.5 is `dropped`, with his
  agreement; its plan, `story-full-demo-plan.md`, owns that status.
- **Paths:** `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/`. New: `tickets/story-coverage-map-and-distribution.md`
  (story 5.6). The initiative Notes have the decision on Google Maps.
- **Owner decisions of 2026-12-17:** in the Notes of the epic. New requirements E05-REQ-16 to 27; E05-REQ-02, 03, 09 and 12 changed.
- **Build order:** 5.1, 5.2, 5.6, 5.3, 5.4.
- **Google key:** `google_apy_key_demo` loaded Google Maps with satellite tiles in headless Chromium from `localhost:5173`, `localhost:4173`
  and `example.com`, without an error, so it has no referrer restriction. The key was not printed.
- **Settled after the review:** the map of the map screen keeps ignoring the table filters (E05-REQ-04 binds the insurance screen), and the
  status filter of the insurance screen has two values (E05-REQ-19). Questions for the story refinements are in the Notes of 5.1, 5.2 and 5.6.
- **Verified:** `tickets.py trace` and `status` are clean, `spec_lint.py` has no finding. One independent reviewer ran the set and
  dependency checks: 8 findings, 6 applied, 2 settled by Radu. The fixes had no second review. No application code changed, no test was run.
- **Next step:** Radu's commit, then the detail of story 5.1, preferably in a fresh chat.
- **Approval boundaries:** the commit, the approval of each story and the start of story 5.1 are Radu's.

## Epic 4: clients and import, closed

Updated: 2026-12-17. Base revision `6c25102`; the change is uncommitted, together with the refinement of epic 5.

- **State:** marked done with Radu's approval, in `epic-clients-and-import.md`. All eight stories are done. No retrospective was run.
- **"Done when" of the epic:** both scenarios A run without `@pending` and pass. The tests of stories 4.3, 4.4, 4.2 and 4.7 cover the samples, a
  refused import that leaves the data unchanged, the refusals of the store, and one APIA code per client.
- **Verified:** the gates of story 4.8, above, ran on the code of the whole epic: `npm run check` and `npm run test:e2e`, 392 pass. Not run again
  for the closure.
- **Next step:** Radu's commit.

## Story 4.8: the APIA code of a client from the file

Updated: 2026-12-16. Base revision `b43dcc8`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-16 (one reviewer, 2 findings, both fixed). The plan, `story-administrators-take-the-apia-code-of-a-client-from-the-file-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status and has the owner decisions.
- **Built:** an administrator can open a file for a client without a code. The only valid `farm_id` of the file fills "Cod APIA (RO)", and the existing
  button registers it. A code of another client is not filled in, and a message names that client. Other users still cannot open a file for such a client.
- **How it works:** `roCodesIn` in `previewParcels.ts` gives the distinct valid codes of a file, also for the warning about another code. `ImportPage.tsx`
  derives the code and its client from the open file, and `NewRoIdentifier.tsx` shows it until the user types. No effect copies it into state. Both messages
  stand beside the field, because the preview stores its warnings with the import.
- **Rules that the plan does not state:** a cleared field stays empty while the same file is open, and the next file can fill it, also the same
  file opened again. The reason for a refused empty field goes away when a file fills it, and does not come back. A refused typed text keeps its reason.
  `NewRoIdentifier.tsx` does this during render when the proposed code changes, as `useDataSession` does.
- **Focus:** after a first code without an acknowledgment, the focus goes to "Alege fișierul". The effect of story 4.7 did this already.
- **Existing tests changed:** only the three that the plan lists, in `shp-import.spec.ts` and `apia-code.spec.ts`. No frozen file, stored data, sample
  file or feature file changed.
- **Verified locally:** `npm run check` passes (806 unit tests). `npm run test:e2e`: 392 pass, none skipped, with all scenarios A to F. Before the build, 15 of
  the first 16 new browser tests failed; the one for the company user passed, because that rule already held. Four of the five tests added after the
  review failed before the fixes; the fifth only guards a rule that held. Seen, before these fixes, in screenshots of the production
  build at 1440 x 900, driven by a script: the proposal, the registered code, the import, and the message with `demo-braila-apia.zip`.
- **Not verified:** a check by hand, and browsers other than Chromium. The fixes after the review had no second review, only the full test runs.
- **Next step:** Radu's commit. This is the last story of epic 4 in the build order; epic 5 follows.

## Story 4.5: import history

Updated: 2026-12-16. Base revision `f95773e`; committed as `b43dcc8`.

- **State:** done, marked with Radu's approval on 2026-12-16 (one reviewer, 2 findings: 1 fixed, 1 deferred). The plan, `story-import-history-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status. The owner decisions are in the Notes of the ticket.
- **Built:** "Istoricul importurilor" on the import screen, always visible below the form, the preview and the result. It lists every import in the
  scope of the user, newest first, with the file, client, APIA code, user, date with the time, number of parcels and every warning in full.
- **How it works:** `ImportHistory.tsx` in `features/shp-import/` reads `useScopedData`, and `useDemoUsers` for the names only. It stands outside
  `ImportForm`, so it needs no key. The order is the reversed stored order, not a sort by time. The parcels are counted by `importId`. The table has fixed
  column widths, so long texts wrap.
- **Existing tests changed:** only the count that the ticket names, in `shp-import.spec.ts`: 2 after a data reset, still 0 after an account switch.
  `fillStorage` and `resetDemoData` moved unchanged to `tests/e2e/support/import.ts`. No frozen file, stored type, demo data or feature file changed.
- **Verified locally:** `npm run check` passes (802 unit tests). `npm run test:e2e`: 370 pass, none skipped, with all scenarios A to F. The first 13 new tests
  failed before the build. In a copy outside the repository, they also failed as they should with 10 parts of the rules broken one at a time. Seen in
  screenshots of the production build at 1440 x 900, driven by a script: two imports of `demo-teleorman-fara-prj.zip` with their warnings, and a
  file name of 192 characters that wraps in the history.
- **Added after the review:** a 14th test in `import-history.spec.ts` for such a file name. It fails without `table-fixed` and without `break-words`.
  The full runs above include it.
- **Found and left:** the preview heading and the result message of stories 4.3 and 4.4 do not wrap such a file name, see `deferred-work.md`.
- **Not verified:** browsers other than Chromium.
- **For story 4.8:** the history reads only stored imports, so a code taken from the file changes nothing in it. Existing tests read every `status` on the
  import screen, and every `dd` outside the preview as the chosen code, so the history has neither.
- **For story 5.1:** a feature cannot import another one, so the dashboard needs its own lookup of the client, user and count, as in `ImportHistory.tsx`.
  `useScopedData().imports` is stored oldest first. The dashboard links to each recent import, and its ticket does not say where such a link goes; the
  history has no link or page per import.
- **Next step:** none. Committed as `b43dcc8`; story 4.8 is above.

## Story 4.7: one APIA code per client, and the destination of an import

Updated: 2026-12-16. Base revision `7d78617`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-16 (one reviewer, 4 findings: 3 fixed, 1 rejected with a reason). The plan, `story-one-apia-code-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status.
- **Built:** a company or a farmer gets at most one code, of `RO` and at least nine digits. Administrators correct a code on the clients screen while it
  has no import and no parcel. The import screen chooses the only code, shows the client, the code and the number of parcels above the confirmation, and
  asks for a tick when the client is not the one for which the file was chosen. The interface calls the code "Cod APIA (RO)" everywhere.
- **How it works:** `domain/roCode.ts` has the only rule for the format and `isRoIdentifierUsed`. The store gives the reasons `invalidRoCode`, `duplicate`,
  `secondRoCode` and `usedRoCode`. In `ImportPage.tsx` the chosen code is derived from the client; state holds it only for a client with several earlier
  codes. The step `ready` of `FileState` keeps the client of the file. `ImportConfirmation.tsx` has the destination, the tick and the button, with the RO
  identifier as its key, so each change discards the tick. The answers stay in `ParcelPreview`, which must not get such a key.
- **Focus:** after a first code, an effect in `ImportForm` waits until no file is read, then focuses the acknowledgment or the file button, unless the
  user has moved on. On the clients screen, the focus goes to "Modifică" of the client. Known and left: with a full storage, a first code on the import
  screen stays in memory, the raw error is thrown (AD-10) and the focus is lost.
- **Decision after the review:** Radu, 2026-12-16: with several earlier codes and none chosen, the hint beside the file button is "Alege întâi un cod APIA
  (RO) din listă."
- **Demo data:** 7 codes, 8 imports, 40 parcels. RO900000001 has two imports, so a code no longer names one import. Browsers keep their stored data:
  `STORE_VERSION` stays 4, and the new demo data shows after a reset only. `tests/support/twoCodes.ts` rebuilds the earlier data with two codes.
- **For story 4.5:** "Agro Farm SRL (demo)" has two imports in the demo data, of two users and dates. A client with two earlier codes has imports under both.
  `TODO(4.5)` is still in `ImportPage.tsx`. `confirmImport` did not change.
- **For story 4.8:** it changes the rule that a file needs a chosen code: see `disabled` of `FileDrop`. A code from the file goes through `correctedRoCode`.
  A first code can then come with a preview that needs no acknowledgment, so the refinement must say where the focus goes; today it goes to the file button.
- **Existing tests changed:** only those that the ticket lists, with its reasons R1 to R6. No feature file, sample file or type of the stored data changed.
  Frozen files changed: only those that the architecture approves for this story.
- **Verified locally:** `npm run check` passes (802 unit tests). `npm run test:e2e`: 356 pass, none skipped, with all scenarios A to F.
  The demo data for 2026-06-01, saved before and after, differs only as the ticket says. In a copy outside the repository, the new tests
  failed as they should with 24 parts of the rules broken one at a time. Seen in screenshots of the production build at 1440 x 900, driven by a
  script: both forms with the explanation, the only code as text, the destination, the acknowledgment with the focus, the correction, the map.
- **Manual check:** done by Radu on 2026-12-16, as expected. His screenshots show the warning about another code with `demo-braila-apia.zip`, and the real
  file with 69 parcels in the preview, with the destination, the tick and the disabled button for another client.
- **Not verified:** browsers other than Chromium. The fixes after the review had no second review, only the full test runs.
- **Earlier decisions and the regulation:** in the Notes of the epic and in AD-14. The history of amendments of Ordinul MADR nr. 102/2024 did not load, and no
  source found explains `farm_id`. Corrections of a used code and merging two codes are in `deferred-work.md`.
- **Next step:** Radu's commit. The build order after it is 4.5, 4.8, then epic 5; neither story is refined.

## Story 4.4: confirm an import and see the parcels

Updated: 2026-12-16. Base revision `0a395c1`; committed as `ce39d4c`.

- **State:** done, marked with Radu's approval on 2026-12-16 (one reviewer, 3 findings: 1 fixed, 1 deferred, 1 rejected with a reason). The plan, `story-confirm-import-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status. The owner decisions are in the Notes of the ticket.
- **Built:** "Importă parcelele" below the preview stores the import, its parcels and their main crops in one change. The result replaces the
  preview and links to the map, filtered by the RO identifier of the import. Administrators add an RO identifier on the import screen.
  Scenario A runs completely, so no scenario has `@pending` now.
- **How it works:** `confirmImport` in `store/slices/imports.ts` sets the earlier `data` object again when the browser refuses the new one, then
  throws `RefusedError('storageFull')`. `toImportParcels` in `previewParcels.ts` gives the parcels of the request, or `null` while a location is
  missing. `isRoCode` checks the format of a typed code; one table in `importRequest.test.ts` runs through it and `checkRoCode` of the clients screen.
- **For story 4.5:** each record in `imports` has the file name, the UTC time, the user id, the coordinate source and the warning texts.
  `useScopedData().imports` is limited to the clients of the user. The record has no parcel count: count the parcels by `importId`. The demo
  data has one import per RO identifier. `TODO(4.5)` is in `ImportPage.tsx`. The result is the step `imported` of `FileState` there.
  `storedTables` in `tests/e2e/support/import.ts` reads the tables of the browser.
- **Existing tests changed:** no expected result. The helpers for the client and RO forms moved from `clients.spec.ts` and `client-access.spec.ts`
  to `support/clients.ts`; `roField` of the latter is now `roCodeField`. `chooseRoIdentifier` also finds codes that the browser stores. No frozen file and no `STORE_VERSION` changed.
- **Verified locally:** `npm run check` passes (772 unit tests). `npm run test:e2e`: 330 pass, none skipped. The full storage is tested with the real
  quota of Chromium. In a copy outside the repository, the new unit tests failed as they should with 19 parts of the rules broken one at a time.
  Scenario A ran twice in Chromium on the production build at 1440 x 900 with real tiles, driven by a script, with the new code from the clients
  screen and from the import screen. Seen by eye in its screenshots: the confirm button, the result, the three messages and the map.
- **Known limits:** a full storage while a new RO identifier is saved gives no message (AD-10). A disabled confirm
  button does not say why; the empty fields above it do.
- **Not verified:** a second review of the fix, whether Radu ran scenario A by hand or imported the real file, and browsers other than Chromium. `deferred-work.md`
  has the question whether Firefox reports a full storage under another error name. The link to the map, opened in a new tab, has no client filter.
- **Next step:** none. Committed as `ce39d4c`; story 4.7 changes parts of it, see above.

## Story 4.2: RO identifiers and user access

Updated: 2026-12-16. Base revision `3d30e74`; committed as `e8aaa74`.

- **State:** done, marked with Radu's approval on 2026-12-16 (one reviewer, 3 low findings: 2 corrected in the documents, 1 rejected with a reason). The plan, `story-ro-identifiers-and-users-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status. The owner decisions are in the Notes of the ticket.
- **Built:** on the clients screen, administrators add RO identifiers to companies and farmers, see every user in a list, and set the clients and
  the permissions of each. Each company and farmer names its assigned users. An account without clients gets a message.
- **How it works:** the store corrects the RO code and refuses duplicates, an unknown client or user, and the loss of the last administrator. It does not check the client ids in a new access: the form offers existing clients only. `roCode.ts` checks the
  format and duplicates for the message at the field; it repeats the correction, and one table of cases in `roIdentifiers.test.ts` runs through both.
  `userAccess.ts` has the rule that managers need all clients (E04-REQ-43). Only the access form checks it: the store accepts such an access.
  `visibleSelection` in `store/slices/clients.ts` clears a filter or a parcel that the current user can no longer see; `saveCompany` uses it too.
- **For story 4.4:** step A4 uses the button "Adaugă cod RO: <client>", the field "Cod RO" and "Salvează". `addRoIdentifier` returns the new id, needs
  `clients.manage`, and does not check the format, so the import screen must check it too, without importing `roCode.ts` (AD-11). It may throw
  `RefusedError('duplicate')`. The shared test helpers of the clients screen are in `tests/e2e/support/clients.ts`.
- **Existing test changed:** the one that the plan lists, `clients.spec.ts`. No frozen file and no `STORE_VERSION` changed.
- **Verified locally:** `npm run check` passes (740 unit tests). `npm run test:e2e`: 309 pass; the first scenario A stays skipped as `@pending`. In a copy
  outside the repository, the new unit tests failed as they should with 14 parts of the rules broken one at a time. By eye in Chromium on the
  production build at 1440 x 900: the tree, the list of users, both forms with messages, a very long name, and a user without clients. At
  900 x 900, the list of users is below the tree.
- **Known limits:** the account menu of a user without clients has an empty line for the clients; its file is frozen. The keyboard focus is lost when
  administrators take `users.manage` from themselves, because the list with the button goes away.
- **Not verified:** the manual check by Radu, and browsers other than Chromium.
- **Next step:** none. Committed as `e8aaa74`; story 4.4 is above.

## Story 4.1: administrators create and edit clients

Updated: 2026-12-16. Base revision `cfd5a1e`; committed as `db7662e`.

- **State:** done, marked with Radu's approval on 2026-12-16 (four reviewers, 31 findings: 9 of them fixed with six changes, the others rejected with a reason). The plan, `story-manage-clients-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status.
- **Built:** the clients screen shows the hierarchy with CUI, CNP, county and parcel counts. Administrators add and edit holdings, companies
  and farmers in one dialog. The import screen shows the CNP of each farmer.
- **Frozen files changed, with Radu's approval:** `domain/types.ts` (`Farmer.cnp`), `data/generateSeed.ts` (three CNPs) and
  `store/createAppStore.ts` (`STORE_VERSION` 4). Each browser loses its demo changes once. Architecture version 1.6.0 records it.
- **How it works:** `clientForm.ts` finds the field that is wrong; the store checks the permission, the id and duplicates again. Both files have
  the same two comparison rules, and one table of cases in `clientRecords.test.ts` runs through both: change them together. `clientNodes.ts` has
  `buildTree`, which the tree of the map uses too. `saveCompany` clears the selected parcel when the client filter no longer contains it.
  After a save, the page focuses the "Modifică" button of the saved client, which also scrolls to it.
- **For story 4.4:** steps A2 and A3 use "Adaugă holding" and "Adaugă companie"; A3 must supply a CUI and a county. The helpers for the fields of
  the form are inside `tests/e2e/clients.spec.ts`: move them to `support/clients.ts` when the steps need them. `chooseRoIdentifier` still knows only the demo data.
- **Existing test changed:** the one that the plan lists, in `access.test.ts`.
- **Verified locally:** `npm run check` passes (691 unit tests). `npm run test:e2e`: 293 pass; the first scenario A stays skipped as `@pending`.
  `generateSeed` for 2026-06-01 differs from before only in the three CNPs. In a copy outside the repository, the new unit tests failed as they
  should with 13 parts of the rules broken one at a time. By eye at 1440 x 900 on the production build: the tree, the three forms with messages, a
  very long name, and a new holding with its company in the tree of the map. That check led to one fix: a long name without spaces now wraps
  in the tree of the map.
- **Ticket error:** the two selection cases of the ticket name parcel 001, which belongs to "Maria Ionescu (demo)". The plan and the tests use 006.
- **Known limits:** the tree of the map and the parcel table show two farmers with the same name by name and RO code only, without the CNP.
- **Not verified:** a second review of the fixes, the manual check by Radu, browsers other than Chromium, and screens smaller than 1440 x 900.
- **Next step:** none. Committed as `db7662e`; story 4.2 is above.

## Story 4.6: complete and check the parcels in the preview

Updated: 2026-12-16. Base revision `9f16c67`; the changes are uncommitted.

- **State:** done, marked with Radu's approval on 2026-12-16 (one reviewer, 3 low findings, all fixed). The plan, `story-check-preview-data-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status.
- **Built:** the preview shows the county, the locality and the crop of each parcel, asks once for a missing location, lets the user change
  it parcel by parcel, and gives four new warnings. Nothing is stored. No frozen file, sample file or `gis/shpImport.ts` changed.
- **How it works:** `previewParcels.ts` has two pure steps: `resolveParcels` reads the file and the blocks, once per file, and `applyAnswers`
  adds the answers of the user. `checkParcels` gives the RO codes and the three counts. The answers are state of `ParcelPreview`, so another
  file, an account switch and a data reset discard them.
- **Owner decision, 2026-12-16:** `farm_id`, `judet`, `commune`, `crop_code`, `year` and `area_dec` also count in capital letters, like `parcel_nr`.
- **For story 4.4:** the result of `applyAnswers` in `ParcelPreview` has everything for `ImportParcel`, but `county` and `locality` are
  `{ source, value }`, and `value` is `null` while the user has not answered: then the confirmation stays disabled. Drop `cropIssue`. Store
  the list `warnings` of `ParcelPreview`, which joins `warningTexts` and `parcelWarningTexts`. `ParcelPreview` gets the chosen RO identifier, or
  `undefined`. `chooseRoIdentifier` in `tests/e2e/support/import.ts` knows only the demo data, so the first scenario needs a way to choose its
  own new client and code.
- **Existing tests changed:** the two that the plan lists, `shp-import.spec.ts` and `epic-4.steps.ts`.
- **Verified locally:** `npm run check` passes (651 unit tests). `npm run test:e2e`: 277 pass; the first scenario A stays skipped as
  `@pending`. In Chromium at 1440 x 900 with real tiles: demo-braila-apia.zip for RO900000001 by eye. The real file by counts only: 69
  parcels, each with a county, a locality and a crop, no question, and one warning, about another RO code.
- **Architecture:** AD-13 now says that the seven columns also count in capital letters (version 1.5.0), with Radu's approval.
- **Not verified:** a second review of the fixes, whether Radu previewed the real file by hand, browsers other than Chromium, and files with far more parcels than 69.
- **Next step:** none. Committed as `7cbb965`; story 4.1 is above.

## Story 4.3: upload an SHP file and preview it

Updated: 2026-12-16. Base revision `3b45654`; committed as `9f16c67`.

- **State:** done, with Radu's approval on 2026-12-16 (four reviewers; 3 defects, 5 missing tests and small text corrections fixed, the rest rejected with a reason). The plan, `story-upload-and-preview-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/`, owns the status.
- **Built:** `parseShpZip` in `gis/shpImport.ts` turns a ZIP into parcels in WGS84 or throws a `ShpImportError` with a reason. The import
  screen takes the client, the RO identifier and one file, and shows warnings, a map and a table. Nothing is stored. New sample:
  `demo-braila-apia.zip`, with the AD-13 columns and without a `.cpg`. The second scenario A runs without `@pending`. No frozen file changed.
- **How it works:** `ImportForm` has a `key` that changes with the account and with a data reset. The new form drops the client, the preview
  and a file that is still being read. Keep new state of the screen inside that form.
- **For story 4.4:** see story 4.6 above.
- **Existing tests changed:** the two that the plan lists, `sampleShp.test.ts` and `smoke.spec.ts`.
- **Verified locally:** `npm run check` passes (565 unit tests). `npm run test:e2e`: 267 pass; the first scenario A stays skipped as `@pending`.
  One corner of each sample is within 1 m of PROJ 9.5.1. `npm run data:shp` leaves the three older samples unchanged. By eye at 1440 x 900
  with real tiles: the four samples. The real file gives 69 parcels and no warning. Radu previewed it on 2026-12-16:
  the parcels lie on the fields and follow their direction, seen at a scale of about 1 km. A shift of a few metres would not show at that scale.
- **Known limits:** those in the Notes of the story. Also, shpjs 6.2 drops a part of a parcel whose points run in the opposite direction to
  the other parts, which the format does not allow. The importer refuses such a file as an unreadable `.shp`.
- **Decided by Radu after the review:** `parcel_nr` is also recognised in capital letters, and a date with a very old year counts as missing. The limit,
  1 January 1900, is the implementer's choice.
- **Not verified:** a second review of the fixes, browsers other than Chromium, and screens smaller than 1440 x 900.
- **Next step:** none. Committed as `9f16c67`; story 4.6 is above.

## Refinement of epic 4: clients and import

Updated: 2026-12-16. Base revision `9a44a36`; the changes are uncommitted and documents only.

- **State:** story 4.3 was refined again and split. Radu approved the epic and stories 4.3 and 4.6 on 2026-12-16; all three are `refined: true`. Stories 4.1 and 4.2 were approved later that day, see above. Story 4.4 was approved after that, see above. Story 4.5 is not approved. Story 4.3 is done, see above.
- **Paths:** `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/`. New: `tickets/story-check-preview-data.md` (story 4.6).
- **Owner decisions:** in the Notes of the epic and the stories. New in this round: the split, E04-REQ-45 (reject positions outside Romania),
  E04-REQ-46 (administrators enter an RO identifier during an import, story 4.4), E04-REQ-47 (warn about a larger crop area), and ISO dates in the attributes.
- **Build order:** 4.3, 4.6, 4.1, 4.2, 4.4, 4.5. Story 4.3 completes the second scenario A, story 4.4 the first.
- **Open:** nothing in stories 4.1 and 4.2, see above.
- **Verified:** `tickets.py trace`, `status` and `spec_lint.py` are clean. One independent reviewer checked the split: nothing was lost; four
  findings, three applied, one rejected (leaving the map already clears the table filters). The fixes had no second review. Cut-off files and degrees without a `.prj` were tried with shpjs and proj4. No application code changed, no test was run.
- **Not verified:** the preview of the real file, whose structure only was read; sample positions against PROJ.
- **Next step:** see story 4.3 above.
- **Approval boundaries:** the commit, the start of story 4.3 and the approval of the other four stories are Radu's.

## Epic 3: boundary editing, closed

Updated: 2026-12-16. Base revision `5013cc4`; the change is uncommitted, together with story 3.3.

- **State:** marked done with Radu's approval, in `epic-boundary-editing.md`. All three stories are done. No retrospective was run.
- **"Done when" of the epic:** scenario B and the second scenario F run without `@pending` and pass. Tests show that the original
  boundary is identical after an edit, a save and a reset, and that the store refuses a save or a reset without the permission or the ownership.
- **Verified locally:** the gates of story 3.3, below, ran on the code of the whole epic.
- **Next step:** Radu's commit, then the refinement of epic 4. It and its stories are not refined yet, so no story is ready to build.
  Epic 5 waits for epic 4.
- **Approval boundaries:** the commit and the start of another epic are Radu's.

## Story 3.3: compare the original and the edited boundary

Updated: 2026-12-16. Base revision `5013cc4`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, 2 findings, both fixed). The plan, `story-compare-boundaries-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/tickets/`, owns the status.
- **Built:** `areaDiff` gives the added and the removed land, `comparisonLayers` three layers with three legend entries, and the tab
  "Modificări contur" the figures. The comparison is always on during an edit; afterwards the switch "Compară cu conturul importat"
  on the map controls it, for every user. Scenario B runs without `@pending`. No frozen file changed.
- **How it works:** `comparisonStore.ts` holds the open edit and the switch, only in memory. `useComparisonLayers` clears it when the
  map screen closes: keep that, otherwise a lost draft stays in the details screen. `areaDiff` rounds both boundaries to the decimals of
  the edit session before it looks for changed land, and calculates the figures from the exact ones.
- **Colours:** a solid white line with a dark edge for the imported boundary, green for added and dark blue for removed land, in
  `COMPARISON_STYLE`. No single line colour shows on every background, so the line is two features of one layer: 5 pixels of black,
  then 2.5 pixels of white. The fills have an opacity of 0.4, so that the saved boundary shows through them during a second edit.
- **Existing tests changed:** the three that the plan lists, in `boundary-edit.spec.ts`. Eight helpers of that file moved unchanged to
  `support/boundary.ts`, because the new `boundary-comparison.spec.ts` needs them too; `blendedColour` in `support/colours.ts` is now exported.
- **Verified locally:** `npm run check` passes (443 unit tests). `npm run test:e2e`: 239 pass, also scenario B; 2 scenarios stay skipped
  as `@pending`. In a copy outside the repository, the new tests failed as they should with eleven parts of the change broken one at a
  time. A script walked through scenario B on the production build with real tiles. By eye at 1440 x 900, on satellite, street and
  off: all crops and "no crop" with the coverage off and on, each coverage status, a second edit, a crossing shape, and the switch.
  The review gave the imported boundary its dark edge. Both commands ran again after it, with the same results. By eye after it, on the
  three base maps: the saved comparison and a crossing shape in a second edit, with corn and with wheat. The other checks ran before it.
- **Known limits:** the two in the Notes of the story. Where the imported and the edited boundary are the same, the line of the
  comparison covers the cyan highlight of the selected parcel. Each figure is rounded by itself, so the difference can be 0,01 ha off the other two.
- **Verified by Radu:** scenario B by hand, 2026-12-16.
- **Not verified:** browsers other than Chromium, touch screens, screens smaller than 1440 x 900, and the colours
  for people with a colour vision deficiency.
- **Next step:** Radu's commit. This was the last story of epic 3, see above.
- **Approval boundaries:** the commit is Radu's.

## Story 3.2: move a parcel, reset the boundary

Updated: 2026-12-16. Base revision `3bf629c`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, 2 findings, both fixed, see "Fast drags"). The plan, `story-move-and-reset-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/tickets/`, owns the status.
- **Built:** in an open edit, a drag from the inside moves the whole parcel and the map stays still; a fourth hint says so. "Resetează
  conturul" asks first, with and without an open edit. `resetBoundary` shares the access check and the write with `saveBoundary`.
  No frozen file changed. One existing test changed, as planned: it now expects four hints.
- **Fast drags:** Terra Draw chooses what to drag at the first mouse move of 5 or more pixels, not at the press. A fast drag could so
  move the parcel instead of the map, or a point instead of the parcel. `PressSelectMode` in `editSession.ts` gives it the place of the
  press, and leaves a press beside the parcel to the map. This also ended the lag of 5 pixels that the Notes of the story accept.
- **For story 3.3:** `BoundaryEditor` has one question for both states, and its `ConfirmDialog` is outside the parts that depend on
  the open edit. Keep it there: otherwise the question opens again after a reset during an edit. A reset makes `geometryModified`
  `null`, so there is nothing to compare. `boundary-edit.spec.ts` has `saveSmallerParcel`, `confirmReset` and `dashboardFigures`;
  `support/boundary.ts` has `resetButton`.
- **Verified locally:** `npm run check` passes (381 unit tests). `npm run test:e2e`: 226 pass; 3 scenarios stay skipped as `@pending`. Four
  tests, for fast drags and for a press without a mouse move, fail without that fix. A drag of 40 pixels moves the parcel 40 pixels.
  In a copy outside the repository, the browser tests failed as they should with seven parts of the change removed one at a time.
  A script did the manual check on the production build with real tiles: 30,90 ha, moved and saved, then reset to the imported
  boundary. By eye at 1440 x 900: the four hints, the toolbar without an edit, and both questions.
- **Known limits:** without messages, 94 pixels are free between the editor and parcel 001. With the crossing message and the warning
  together, the toolbar covers 58 pixels of its top, 15 more than in story 3.1. A drag in one single mouse step moves nothing.
- **Not verified:** whether Radu did the manual check by hand; browsers other than Chromium, touch screens, and screens smaller than 1440 x 900.
- **Next step:** Radu's commit, then story 3.3.
- **Approval boundaries:** the commit and the start of story 3.3 are Radu's.

## Story 3.1: move, add and remove boundary points

Updated: 2026-12-15. Base revision `f737fbd`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (four independent reviewers, 35 findings: 11 fixed, the others rejected with a reason).
  The plan, `story-edit-boundary-plan.md` in `_bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/tickets/`, owns the status.
- **Built:** `EditToolbar` on the map starts, saves and cancels an edit of the selected parcel, and warns about a crop or policy
  larger than the parcel. `editSession.ts` runs Terra Draw. `saveBoundary` checks the access first and writes `geometryModified`
  only. The second scenario F runs without `@pending`. No frozen file and no existing test changed.
- **For story 3.3:** the draft is local state of `BoundaryEditor` and changes once per finished change. Move it to a store in the
  feature folder when the comparison needs it. `EditSession.replace` also calls `onChange`, but nothing uses or tests it
  yet, and it throws when Terra Draw refuses the boundary.
  Scenario B stays `@pending`; its steps B2 and B3 are not written. Its step "the parcel keeps the edited boundary after a page
  reload" is in `epic-3.steps.ts`, but checks the farmer's parcel 019 only.
- **Browser tests:** `tests/e2e/support/boundary.ts` has `startEdit`, `cornersOnMap`, `drag`, `draftOnMap` and `savedPointsOnMap`. They
  expect a parcel with four corners, in the view of a row click on its imported boundary. Compare `geometryOriginal` only with a
  value from the same browser: Node calculates the last decimal of the demo data differently.
- **Verified locally:** `npm run check` passes (376 unit tests). `npm run test:e2e`: 212 pass; 3 scenarios stay skipped as `@pending`.
  The browser tests failed as they should with the Terra Draw settings and fixes switched off. By eye at 1440 x 900 with real
  tiles: the hint, a crossing shape and the warning beside a legend of 15 entries; the draft on satellite, street and off. A script
  did the manual check of the ticket on the production build. All 69 parcels of the real file pass the shape check.
- **Known limits:** with the message about a crossing shape and the warning together, the toolbar covers about 43 pixels of the top of
  the parcel at 1440 x 900; moving the map shows the points again. Points can be changed only with the mouse. A reload of the page
  loses the draft without a question, like the input of the other forms.
- **Verified by Radu:** the manual check of the ticket by hand, 2026-12-15.
- **Not verified:** browsers other than Chromium, touch screens, screen readers, and screens smaller than 1440 x 900.
- **Next step:** Radu's commit, then story 3.2.
- **Approval boundaries:** the commit and the start of story 3.2 are Radu's.

## Refinement of epic 3: boundary editing

Updated: 2026-12-15. Committed as `8b6d143`. The second check of story 3.1 is uncommitted and changes documents only.

- **State:** approved by Radu on 2026-12-15. The epic and its three stories are `refined: true`. No story has started.
- **Paths:** `_bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/`.
- **Owner decisions:** in the Notes of the epic: comparison during an edit, reset during an edit, and the warning for a smaller parcel.
  More are in the Notes of the stories. No assumption is open.
- **Moved:** the two entries for story 3.1 in `deferred-work.md` are now cases in its Verification table.
- **Changed order:** story 3.3 waits for story 3.2, because both change the same toolbar and texts. Story 3.1 also names story 1.9.
- **Verified:** `tickets.py trace`, `status` and `spec_lint.py` are clean. One independent reviewer checked the tickets against the code, the demo data
  and Terra Draw: 6 findings, all applied; the fixes had no second review. No frozen file has to change. No application code changed, no test was run.
- **Not verified:** the editor in a real browser; it does not exist yet.
- **Second check of story 3.1:** two owner decisions, in its Notes: an edit starts in the view of a row click, and turns "Parcele" on.
  Also new: a check that the legend covers no part of the editor, and a note on the keyboard shortcuts of Terra Draw.
  Checked against the code, the demo data and the source of Terra Draw; the hidden parcel was reproduced in the running application,
  up to the edit. No second review.
- **Next step:** Radu's commit of the second check, then story 3.1 in a fresh chat.
- **Approval boundaries:** the commit and the start of story 3.1 are Radu's.

## Epic 2: parcel records, closed

Updated: 2026-12-15. Base revision `b815d82`; the change is uncommitted, together with story 2.6.

- **State:** marked done with Radu's approval, in `epic-parcel-records.md`. All seven stories are done. No retrospective was run.
- **"Done when" of the epic:** scenarios C and E run without `@pending` and pass. Unit tests show that the actions for crops,
  treatments, observations and policies refuse a user without the permission or the ownership.
- **Verified locally:** the gates of story 2.6, below, ran on the code of the whole epic.
- **Still open in `deferred-work.md`:** whether Firefox accepts a year of five digits in the treatment and policy dates.
- **Next step:** Radu's commit, then the refinement of epic 3 or 4. Neither they nor their stories are refined yet, so no story is
  ready to build. After that, the two epics can run in parallel.
- **Approval boundaries:** the commit and the start of another epic are Radu's.

## Story 2.6: add and edit a policy

Updated: 2026-12-15. Base revision `b815d82`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, 2 findings: 1 was the check by hand, since done, 1 deferred; no code change).
  The plan, `story-edit-policy-plan.md` in `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/`, owns the status.
- **Built:** the tab "Asigurare" shows the status, the term and every field of the policy, has one form to add or edit it, and asks
  before a deletion. `savePolicy` and `deletePolicy` check the access first; the parcel decides which policy is replaced.
  Scenario E runs without `@pending`. No frozen source file and no existing test changed.
- **Owner decisions:** the earliest start date is 1 January 2000, and an amount that rounds to 0,00 RON counts as zero.
- **For story 5.2:** `policyForm.ts` in `src/features/insurance/` has `formatRon` and `INSURABLE_CROPS`. The texts of the fields and
  of the four terms are under `policy` in `locale.ro.ts` beside it. `policyTerm` in `src/domain/coverage.ts` gives the term. The
  "Asigurări" page is still the placeholder.
- **Browser tests:** `policy.spec.ts` compares the dashboard before and after a change. The last step of scenario E expects the demo
  figure of 809,34 ha plus 32,71 ha, so new demo data changes that step too.
- **Verified locally:** `npm run check` passes (339 unit tests). `npm run test:e2e`: 175 pass, also scenario E; 4 scenarios stay
  skipped as `@pending`. Scenario E was also walked through by a script on the production build with real tiles, and checked by eye at
  1440 x 900: the policy, the "none" text, the form with its eight messages, the deletion question, names of 100 letters without
  a space, and the details screen.
- **Verified by Radu:** scenario E by hand, 2026-12-15.
- **Not verified:** browsers other than Chromium, and screen readers. Open in `deferred-work.md`: whether
  Firefox accepts a year of five digits in the policy dates.
- **Next step:** Radu's commit.
- **Approval boundaries:** the commit is Radu's.

## Story 2.5: coverage layer

Updated: 2026-12-15. Committed as `06f0b9d`.

- **State:** done, marked with Radu's approval (one reviewer, 1 low finding in this file, fixed). The plan, `story-coverage-layer-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/`, owns the status.
- **Built:** the toggle "Asigurări" shows the parcels of the client selection in green, red or orange, with three fixed legend
  entries. `useInsuranceLayers` takes each status from `useParcelSummaries`, like the table. No frozen source file changed.
- **Owner decision:** crop colours need not be readable while the coverage layer is on.
- **For story 2.6:** the layer follows a saved policy without more code. `expectColour` in `tests/e2e/support/colours.ts` checks the
  colour of a parcel after a click on its row; give it the fills from bottom to top, with `coverageStyle(status)` last.
  `coverage-layer.spec.ts` shows how. Steps E1 to E3 work in the application, but their scenario steps are not written:
  scenario E stays `@pending`.
- **For story 5.2:** `coverageStyle` in `src/map/layers/insurance.ts` has the colour of each status. `src/map/index.ts` does not
  export it yet. The layer follows the client tree, not the filters of the table.
- **Limit of a test helper:** `blocks` of `drawnOnMap` can also match the orange. Do not use it while the coverage layer is on.
- **Existing tests changed:** only the number of toggles in `map-layers.spec.ts`, from two to three, with the test name.
- **Verified locally:** `npm run check` passes (292 unit tests). `npm run test:e2e`: 157 pass; 5 scenarios stay skipped as
  `@pending`. Checked by eye at 1440 x 900 with real tiles: each crop and "no crop" under each status on satellite, street and off,
  the coverage alone, a selected parcel, the legend with 15 entries, and parcels 001 to 005 against the table.
- **Not verified:** browsers other than Chromium, and the colours for people with a colour vision deficiency.
- **Next step:** none; see story 2.6.

## Story 2.4: observations

Updated: 2026-12-15. Committed as `026cbc6`.

- **State:** done, marked with Radu's approval (one reviewer, 1 low finding in this file, fixed). The plan, `story-observations-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/`, owns the status.
- **Built:** the tab "Observații" lists the observations and has one form to add a text with any of nine fixed labels.
  `addObservation` checks the access, then adds the author and today's date. Scenario C runs without `@pending`.
- **Owner decisions:** the nine labels and the form rule of story 2.2, in the ticket Notes. Observations can only be added.
- **Labels:** `OBSERVATION_LABELS` in `observationForm.ts` is the list. The record stores the texts themselves, so a changed
  spelling there does not change saved observations.
- **For stories 2.5 and 2.6:** `tests/e2e/steps/epic-2.steps.ts` is new; the steps of scenario E go there. "I save the changes"
  saves the three forms of scenario C only. The step for the colour of a parcel expects no coverage layer above the crop.
- **Browser tests:** `npx playwright test` alone runs the old scenario files; `npm run test:e2e` generates them first.
- **Verified locally:** `npm run check` passes (284 unit tests). `npm run test:e2e`: 148 pass, also scenario C; 5 scenarios stay
  skipped as `@pending`. No existing test changed. Checked by eye at 1440 x 900: the list with all labels and a text of 120
  letters without a space, the form with its message, and the details screen.
- **Not verified:** browsers other than Chromium, and screen readers.
- **Next step:** none; see story 2.5.

## Story 2.3: treatments

Updated: 2026-12-15. Committed as `3852ad0`.

- **State:** done, marked with Radu's approval (one reviewer, 2 findings: 1 comment fixed, 1 deferred). The plan, `story-treatments-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/`, owns the status.
- **Built:** the tab "Tratamente" lists the treatments, has one form to add or edit, and asks before a deletion. `saveTreatment`
  and `deleteTreatment` check the access first. The order of the stored table is the order of adding, so an edit keeps its place.
- **For story 2.6:** `TreatmentsTab.tsx` shows a deletion with `ConfirmDialog`; `deleteTreatment` finds the record first, then
  checks its parcel, and an unknown id gives the same error. The policy dates have the same problem with a typed year "26", which
  gives year 0026, and no rule refuses it. `max="9999-12-31"` on a `DateField` stops a year of five digits.
- **Browser tests:** `openMapWith` in `treatments.spec.ts` stores its data only before the first load, so a test can reload.
- **Verified locally:** `npm run check` passes (270 unit tests). `npm run test:e2e`: 136 pass; 6 scenarios stay skipped as
  `@pending`. No existing test changed. Checked by eye at 1440 x 900: the form with its messages, the date error and the details
  screen; the list and the deletion question also with a name of 100 letters without a space.
- **Not verified:** browsers other than Chromium, and screen readers. Open in `deferred-work.md`: whether Firefox accepts a year of
  five digits in the treatment date.
- **Next step:** none; see story 2.4.

## Story 2.2: the current crop

Updated: 2026-12-15. Committed as `5d8bbf9`.

- **State:** done, marked with Radu's approval (one reviewer, 2 low findings: 1 fixed, 1 kept as the known limit below). The plan, `story-current-crop-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/`, owns the status.
- **Built:** the tab "Culturi" lists the crops and has one form to add or edit a crop. `saveCrop` checks the access, then
  replaces the record of the same season and kind. Each crop type has its own colour on the map; the legend lists the current crops
  of the client selection in place of "Parcele".
- **For stories 2.3 and 2.6:** `CropsTab.tsx` shows the pattern. The tab holds which record is edited and disables its other
  controls; the form is mounted only while it is open and calls `useUnsavedForm` once. The checks are pure code in `cropForm.ts`.
  `saveCrop` refuses an unknown record id and the id of another parcel with the same error.
- **For story 2.5:** the crop fills have an opacity of 0.75 and lie below the coverage layer. Three are close to its colours:
  rapeseed and alfalfa are green, sunflower is red-brown. Check these three by eye under the green, red and orange
  (E02-REQ-15, "Stay readable over crops").
- **Browser tests:** `tests/e2e/crops.spec.ts` has `openMapWith`, which stores changed demo data of today, and `expectColour`, which
  reads the colour of a parcel from the map. After "cancel" in the question, wait until its text is gone: for a few
  milliseconds the application drops another way out. Nothing is lost.
- **Existing tests changed:** only the expected legend entries, in `legend.test.ts` and `map-layers.spec.ts`. The colour limits in
  `support/map.ts` did not change.
- **Verified locally:** `npm run check` passes (245 unit tests). `npm run test:e2e`: 122 pass; 6 scenarios stay skipped as
  `@pending`. Checked by eye at 1440 x 900: all ten crops and a parcel without a crop on the three base maps, with a selected
  parcel, the legend and the form.
- **Known limit:** the form shows an area at two decimals, so saving an edit also rounds an area that was stored with more.
- **Not verified:** browsers other than Chromium, and the colours for people with a colour vision deficiency.
- **Open for the refinement of other stories:** in story 4.3, what the import does with a season that the crop form refuses; in
  story 5.1, which crops "area by crop" counts.
- **Next step:** none; see story 2.3.
- **Approval boundaries:** the commit and the start of another story are Radu's.

## Story 2.7: a main and a second crop in one year

Updated: 2026-12-15. Committed as `61c726a`.

- **State:** done, marked with Radu's approval (one reviewer, no findings). The plan, `story-two-crops-per-year-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/`, owns the status.
- **Built:** `Crop` has a required `kind`, `'main'` or `'second'`. `currentCrop` returns the second crop of the latest season, or its
  main crop. Every demo crop is a main crop. `STORE_VERSION` is 3, so each browser gets new demo data once.
- **Contract for story 4.4:** `ImportParcel` has no `kind`; store an imported crop with `kind: 'main'`.
- **Architecture document:** version 1.4.0 has the change in its freeze note. The files stay frozen.
- **Verified locally:** `npm run check` passes (205 unit tests). `npm run test:e2e`: 98 pass; 6 scenarios stay skipped as `@pending`.
  No browser test changed. The demo data differs only by the 80 marks. On the production build, data of version 2 was replaced
  without an error, and the parcel table was the same as in a new browser.
- **Not verified:** browsers other than Chromium.
- **Next step:** none; see story 2.2.

## Story 2.1: parcel details in tabs

Updated: 2026-12-15. Committed as `02a7bae`.

- **State:** done, marked with Radu's approval (one reviewer, 2 findings, 1 fix in the README). The plan,
  `story-parcel-details-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/`, owns the status.
- **Built:** `ParcelPanel` shows six tabs in the right panel and on the details screen. "General" has the summary and the
  imported attributes; the other five tabs are empty. Scenario C uses parcel 016 and stays `@pending`.
- **Contract for stories 2.2, 2.3, 2.4, 2.6 and 3.3:** fill the existing tab component; it receives `parcelId`. The tabs have
  the parcel id as `key`, so another parcel opens "General" and discards the forms of the old one.
- **Builder decision:** a parcel without imported attributes shows no attributes section.
- **Verified locally:** `npm run check` passes (199 unit tests). `npm run test:e2e`: 98 pass; 6 scenarios stay skipped as
  `@pending`. No existing browser test changed. Both screens checked by eye at 1440 x 900.
- **For the refinement of story 4.3:** JavaScript lists a column whose name is only digits, such as `2024`, before the others.
- **Not verified:** a very long imported value without spaces in the right panel; browsers other than Chromium.
- **Next step:** none; see story 2.2.

## Epic 1: map explorer, closed

Updated: 2026-12-15. Base revision `79fe469`; the change is uncommitted and documents only.

- **State:** marked done with Radu's approval, in `epic-map-explorer.md`. All nine stories are done. No retrospective was run.
- **Verified locally on `79fe469`:** `npm run check` passes (199 unit tests). `npm run test:e2e`: 90 pass; 6 scenarios
  of later epics stay skipped as `@pending`. Scenario D and the first scenario F run.
- **No lasting browser test yet:** unsaved form input (story 2.2), dashboard figures after a policy change (story 2.6),
  and the lock and leave question of a boundary edit (story 3.1).
- **Not proven:** that epics 3 and 4 need no change to the frozen files. Their stories are not refined yet.
- **Next step:** Radu's commit, then story 2.1 in a fresh chat.
- **Approval boundaries:** the start of story 2.1 and the commit are Radu's.

## Story 1.9: ready for the record forms

Updated: 2026-12-15. Committed as `79fe469`.

- **State:** done, marked with Radu's approval (one reviewer, 2 findings, 2 fixes). The plan, `story-ready-for-record-forms-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** the application asks before unsaved input in a parcel form is lost. `UnsavedDialog` in the shell
  replaces `LeaveEditDialog` and also serves the boundary edit. The crop filter always lists its active crop.
- **Contract for stories 2.2, 2.3, 2.4 and 2.6:** call `useUnsavedForm(form, unsaved)` from `@/store`, with
  `'crop'`, `'treatment'`, `'observation'` or `'policy'`. `unsaved` is true while the values differ from the
  saved record, or from the empty form. The report ends when the form unmounts. Give the form a `key` per parcel:
  after "confirm" the store counts it as saved, so its input must go with the old parcel. Call the hook once
  per form id, also when a tab has several records.
- **A new control that changes the parcel, the block or the account:** wrap its whole action in
  `askBeforeDiscard(nextParcelId, action)`. `setClientFilter` and `setLayerVisible` ask by themselves, so code
  after them can run before the user answers.
- **Contract for story 3.1:** unchanged, `setBoundaryEditOpen`. Do not add a second `useBlocker`. With unsaved
  input too, the same question names both.
- **Verified locally:** `npm run check` passes (199 unit tests). `npm run test:e2e`: 90 pass; 6 scenarios stay
  skipped as `@pending`. No existing test changed.
- **Trial, 2026-12-15:** a temporary form on the map and the details screen, in a copy outside the repository.
  Every "trial" case of the ticket passed on the production build and on the development server, without a console error or
  warning. "Back" and then "confirm" opened the next screen 48 of 48 times per build, half of them with a CPU six times slower.
- **Found in review and fixed:** a confirmed leave of a boundary edit asked again when the next screen redirects. Story 3.1
  must add a lasting test; the steps are in `_bmad-output/initiative-agro-harta/deferred-work.md`.
- **Known limits:** no lasting browser test until story 2.2, because no form exists yet. A "Back" within a few
  milliseconds after the question closes is ignored; nothing is lost.
- **Not verified:** browsers other than Chromium, screen readers, and screens smaller than 1440 x 900.
- **Next step:** none; committed as `79fe469`.

## Refinement of epic 2, and story 1.9

Updated: 2026-12-15. Committed as `d1256f8`, and the second check of story 2.1 as `08bb2a1`.

- **State:** approved by Radu on 2026-12-15. Epic 2, its six stories and the new story 1.9 are `refined: true`.
  Story 1.9 is done; story 2.1 has its own section above.
- **Second check of story 2.1, after story 1.9:** Radu approved four changes to the ticket: imported values in the
  Romanian style, a dash for empty text too, a test for INV-1, and a separate heading for the imported attributes.
  Checked against the code and the demo data; no browser test was run.
- **Paths:** `epic-parcel-records/` and `epic-map-explorer/tickets/story-ready-for-record-forms.md`, both in
  `_bmad-output/initiative-agro-harta/tickets/`.
- **Owner decisions:** in the Notes of both epics and of stories 1.9 and 2.2. No assumption is open.
- **New story 1.9:** changes frozen files for the question about unsaved input and for the crop filter. It lands
  before epics 2, 3 and 4.
- **Corrected:** E02-REQ-19 contradicted the dashboard rules of story 1.6. Stories 2.4, 2.5 and 2.6 missed a
  prerequisite. Scenario C will use parcel 016; story 2.1 edits the file.
- **Verified:** `tickets.py trace` and `status` are clean for both epics. One independent reviewer checked the
  tickets against the code and the demo data: 8 findings, all applied; the fixes had no second review. No application code changed, no test was run.
- **For story 3.1:** the boundary question and the new question share one dialog, because React Router supports
  one active blocker.
- **For the refinement of story 4.3:** a file can hold a crop season after next year or before 2000, which the form of
  story 2.2 refuses. Say what the import does with it.
  In a small test file, shpjs read a blank number as `NaN`, a blank date as an invalid `Date` and a blank yes/no as
  `false`. `AttributeValue` has no dates; say what the import stores for each.
- **Next step:** none; see story 2.1.

## Story 1.8: message for a client without parcels

Updated: 2026-12-15. Base revision `22545fb`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, no findings). The plan, `story-client-without-parcels-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** the parcel table says "Nu există parcele pentru selecția curentă.", without a button, when the
  client selection has no parcels. "No match" and its button stay for a selection with parcels.
- **Owner decisions:** a separate story before epics 2 to 4; a message only, without a button.
- **Verified locally:** `npm run check` passes (179 unit tests). `npm run test:e2e`: 90 pass; 6 scenarios stay
  skipped as `@pending`. The tests add a company without parcels to the browser's stored data.
- **Not verified:** the ticket's manual check, which needs story 4.1; browsers other than Chromium.
- **Next step:** Radu's commit. `ParcelTable.tsx` and `locale.ro.ts` then stay frozen for
  epics 2, 3 and 4.
- **Approval boundaries:** the commit is Radu's.

## Story 1.7: shared components and contracts

Updated: 2026-12-14. Base revision `2544984`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (four reviewers, 46 findings, 9 fixes, 1 item deferred). The plan, `story-shared-contracts-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** the shared components and their sample page `/componente`; counties, crop types and import
  contract; form rules; the lock and the question during a boundary edit; common scenario steps. The
  architecture document has the freeze of 2026-12-14 and the complete list of frozen files.
- **Contract for later stories:** story 3.1 calls `setBoundaryEditOpen(true)` when it starts an edit and
  `false` when it ends. The lock, the question and the clearing on leaving then work by themselves. The
  session must round coordinates to 9 decimals (AD-5). Fill a number field with
  `formatHectares`, not `String(value)`: `parseDecimal` reads `12.345` as 12345. `Dialog` removes its
  content while closed, so a form inside starts fresh. `Tabs` keeps every panel mounted: give the tabs a
  `key` per parcel.
- **Owner decision after the review:** a number may have a Romanian thousands point, so `5.000,23` is 5000.23
  and `5.000` is 5000. It is in the ticket Notes.
- **For story 4.4:** a save to a full browser storage throws, keeps the old stored data and leaves the new
  data in memory, so story 4.4 must restore the memory itself. A temporary unit test showed this during
  the refinement.
- **Terra Draw trial:** passed, and its code is removed. The result is in AD-5.
- **Outside the task list:** `Page` let tall content run out of its white box; it now grows with it.
- **Verified locally:** `npm run check` passes (179 unit tests). `npm run test:e2e`: 85 pass; 6 scenarios stay
  skipped as `@pending`. The demo data is identical before and after the change.
- **Known limits:** the lock and the question have no lasting browser test until story 3.1 adds one; the
  cases are in `_bmad-output/initiative-agro-harta/deferred-work.md`. Review found that "Back" and then
  "Părăsește harta" often did nothing. It is fixed, and 72 of 72 exits worked in a trial. The import contract
  is checked by the typecheck only.
- **Not verified:** browsers other than Chromium, screen readers, and screens smaller than 1440 x 900.
- **Before the parallel phases:** story 1.8 must land first: it
  changes the frozen `ParcelTable.tsx` for a client without parcels, which is possible after story 4.1.
- **Contract review, 2026-12-15:** the store actions and types in `src/store/types.ts` were compared with the
  tickets of epics 2 and 4 and the spec. Every form can save its fields; no change is needed. Add-only
  observations and no crop deletion are Radu's decision, in the Notes of epic 2. The actions are still stubs.
- **Contract review closed, 2026-12-15:** Radu accepts the raw browser error when the storage is full outside an
  import (AD-10), and the look of the components. A UI redesign and a mobile version come after the demo.
- **Boundary edit contract, 2026-12-15:** `src/map/adapter.ts` and AD-5 were checked against the code: one
  draft at a time, no map clicks during an edit, and leaving the map ends it. No change is needed. Radu
  decided that the saved boundary stays visible during an edit without the selection highlight; see the
  Notes of epic 3, and stories 3.1 and 3.3. Not seen on a real map: the editor does not exist yet.
- **For the refinement of story 4.3:** say what happens to a known crop code without a season or an area. The
  contract allows only a complete crop or none.
- **Approval boundaries:** the commit is Radu's.

## Story 1.6: insured and uninsured area

Updated: 2026-12-14. Base revision `37e20cb`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, 2 findings, 1 fix in a test). The plan,
  `story-coverage-figures-plan.md` in `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** the dashboard shows the insured and uninsured hectares of the parcels under the client filter,
  the name of the selected client and a "clear filter" button. The placeholder for story 5.1 stays below.
- **Owner decisions:** in the ticket Notes.
- **Contract for later stories:** `ParcelSummary` has `insuredAreaHa`, from `insuredArea` in
  `src/store/parcelSummary.ts`: the area insured today, at most the area of the parcel. Stories 5.1 and 5.2
  must use it and not calculate it again. It is not a column of the parcel table (`ParcelColumn`).
- **Verified locally:** `npm run check` passes (127 unit tests). `npm run test:e2e`: 74 pass; 6 scenarios stay
  skipped as `@pending`. Dashboard checked by eye with and without a filter, at 1440 x 900. The figures of
  "Green Fields SRL (demo)" agree with a manual sum from `npm run data:dump`, except for its rounding.
- **Known limit:** no screen can change a policy yet, so E01-REQ-24 has unit tests only. Story 2.6 covers it
  in the browser with step E6, and removes `@pending` from scenario E.
- **Not verified:** browsers other than Chromium, screen readers, and screens smaller than 1440 x 900.
- **For later refinements:** story 5.1 must say whether its totals follow the client filter too. E02-REQ-19
  (story 2.6) says that a saved policy always adds its insured area; a policy that has not started adds
  nothing.
- **Approval boundaries:** the commit is Radu's.

## Story 1.5: parcel table and selection

Updated: 2026-12-13. Base revision `69230dd`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, 5 findings, 2 fixes). The plan,
  `story-parcel-table-plan.md` in `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** `ParcelTable` with sort, search and three filters; one selection shared by map and table; a
  parcel summary in `ParcelPanel`. The first scenario F runs without `@pending`.
- **Owner decisions:** in the ticket Notes. One changed during the build, and the ticket now has it: a click on
  a row shows the parcel at the scale where the scale bar reads "500 m", not as large as possible. A parcel
  too large for that gets a smaller scale; a very small one is enlarged to about half of the map.
- **Contract for later stories:** `useParcelSummaries` gives owner, RO code, area, crop and status of each
  scoped parcel. `parcelFilters` is in the store and not persisted. Crop and status names are in
  `common:crop` and `common:coverage`, for the legends of 2.2 and 2.5. `fitBounds` has an optional
  `maxZoom`, in MapLibre levels: story 5.4 must add 1 for Google Maps. `ExplorerMap` treats a click on
  the `insurance` layer as a click on the parcel and sends that layer the selection, so story 2.5 must
  use parcel ids as feature ids and set `highlight`.
- **Builder decisions:** the block highlight is shared (`SELECTION_HIGHLIGHT`); the table panel is 256
  pixels high; "very small" means a longer side under 300 m (`parcelView` in `src/map/bounds.ts`).
- **Verified locally:** `npm run check` passes (112 unit tests). `npm run test:e2e`: 70 pass, scenario D and
  the first scenario F included; 6 scenarios stay skipped as `@pending`. Highlight, table and summary
  checked by eye with real tiles on satellite, street and off, at 1440 x 900.
- **Known limits:** the keyboard must pass every row's number button to leave the table. The demo data has no
  parcel under 300 m or too large for the "500 m" view: a browser test covers the first, none the second.
- **Not verified:** browsers other than Chromium, screen readers, and screens smaller than 1440 x 900.
- **For epic 4 and story 2.2:** a client without parcels gets the "no match" message, with a button that does
  nothing; story 1.8 fixes this. A crop filter stays active when the last parcel with that crop gets another one. Neither can
  happen yet; `ParcelTable.tsx` and `ParcelFilterBar.tsx` belong to epic 1.
- **For story 2.1:** scenario C cannot pass as written. The company user selects parcel 001, which is outside
  that user's scope. Radu decided that story 2.1 handles it; its Notes hold the proposed correction.
- **Approval boundaries:** the commit is Radu's.

## Story 1.4: physical block details

Updated: 2026-12-13. Base revision `68c8ff2`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, 4 findings, 2 fixes). The plan, `story-physical-block-details-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** a click on the map selects the topmost drawn block or parcel. A block gets a highlight and
  its details (`BlockDetails`) in the right panel, renamed "Detalii". Scenario D runs without `@pending`.
- **Contract for later stories:** `PolygonLayer` has an optional `highlight` outline, and
  `adapter.setSelection` draws it. Story 1.5 adds one to `parcelsLayer` and calls `setSelection` in
  `ExplorerMap`, which already stores a clicked parcel. `selectParcel` and `selectBlock` clear each other;
  with `null` they clear only their own kind. `MapExplorerScreen` holds `rightOpen`. Story 5.4 must support
  `highlight`, `setSelection` and `onClick`.
- **Owner decisions:** details in the right panel; turning the blocks layer off clears the selection; the
  client filter and a change of screen keep it. Shared with story 1.5, in the epic Notes: one selection at
  a time, and a collapsed right panel opens on a selection.
- **Builder decision:** the highlight is a solid cyan outline, `#22d3ee`, 5 pixels wide.
- **Tests:** `tests/e2e/support/map.ts` holds the map helpers. `fitTo` calculates where a block or parcel
  is on the screen. `common.steps.ts` has only the administrator sign-in; story 1.7 completes it.
- **Verified locally:** `npm run check` passes (71 unit tests). `npm run test:e2e`: 44 browser tests pass,
  scenario D included; 7 scenarios stay skipped as `@pending`. Highlight and details checked by eye with
  real tiles on satellite, street and off, at 1440 x 900.
- **Known limits:** a double-click on empty map zooms and also clears the selection. A block can be
  selected only with a pointer, not with the keyboard. A clicked parcel is stored but not shown, and no
  automated test covers that click until story 1.5.
- **Not verified:** browsers other than Chromium, and screen readers.
- **For later refinements:** story 1.5 must say whether turning the parcel layer off clears the parcel
  selection. Story 3.1 must say what a map click does during a boundary edit.
- **Approval boundaries:** the commit is Radu's.

## Story 1.3: layers, base map and panels

Updated: 2026-12-13. Committed as `6a4fc44`.

- **State:** done, marked with Radu's approval (one reviewer, 1 finding, 1 fix). The plan, `story-map-layers-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** two layer toggles and the base map choice (satellite, street, off) in `LayerControls`, the
  legend box `MapLegend`, and a collapse bar beside each panel in `MapExplorerLayout`.
- **Contract for later stories:** `PolygonLayer` has a required `legend` list, whose labels are
  translation keys with their namespace. Story 2.2 extends `PARCEL_LEGEND` in `cropStyle.ts`; stories
  2.5 and 3.3 fill `legend` in their own layer. The insurance toggle appears when `extraLayers` holds
  a layer with the id `insurance`, so `useInsuranceLayers` must return that layer also while it is
  off (`visible: false`). Story 5.4 must support the base map `'off'`.
- **Builder decisions:** parcel outline magenta `#f21bd8`, plain background dark grey `#44403c`, legend
  at the bottom left. The yellow block outline needs a dark background, so the legend samples have one too.
- **Verified locally:** `npm run check` passes (66 unit tests). `npm run test:e2e`: 30 browser tests pass, 8
  scenarios stay skipped as `@pending`. Outlines, legend and labels checked by eye with real tiles on
  satellite, street and off, at 1440 x 900.
- **Not verified:** browsers other than Chromium, screen readers, and screens smaller than 1440 x 900.
- **For later refinements:** the crop colours of story 2.2 must also be readable on the street map.
- **Approval boundaries:** the commit is Radu's.

## Replan: real parcel file

Updated: 2026-12-13. Committed as `5b9086b`.

- **Why:** the owner supplied a real APIA-style parcel file. It is in `private-data/`, which is not
  git-ignored (Radu's decision). Never use its RO code, names or shapes in code, tests or documents.
  Clean the git history before the repository is shared or pushed.
- **Changed, documents only:** AD-13 is new and AD-8 has a rounding rule; stories 1.5, 1.7, 2.2, 2.6,
  4.2, 4.3 and 4.4, their epics and the initiative decisions follow. New requirements: E01-REQ-29
  to 31 and E04-REQ-24 to 31. No application code changed.
- **Where the code lands:** counties, crop types, import contract and `STORE_VERSION` 2 in story 1.7;
  the importer and the invented sample in story 4.3.
- **Story 1.1:** marked `done` with Radu's approval. Its code reads no county, crop or import type.
- **Verified locally:** on `39cc199`, `npm run check` passes (49 unit tests) and `npm run test:e2e`
  passes (7 browser tests, 8 scenarios skipped as `@pending`).
- **Assumption:** other exports use the same columns and crop codes. Only one file was checked.

## Story 1.2: client tree

Updated: 2026-12-13. Base revision `5b9086b`; the changes are uncommitted.

- **State:** done, marked with Radu's approval (one reviewer, 6 findings, 4 fixes). The plan, `story-client-tree-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** `ClientTree` shows the scoped clients with parcel counts and sets `clientFilter`.
  `useFilteredParcels` in `store/hooks.ts` returns the parcels under the selected node; the map uses
  it and story 1.5 must too. `useScopedData` stays unfiltered. `MapView` has a `fitTrigger`, because
  two nodes can have the same parcels. `PanelSection` has an optional `action`.
- **Owner decisions:** a company user's tree starts at the parent holding and shows only the user's
  own company under it; a "clear filter" button beside the tree title clears the filter; story 1.2
  may add the tree's texts to `src/features/clients/locale.ro.ts`. All three are in the ticket. The
  file ownership table in the architecture document still gives that folder to epic 4 and is
  unchanged.
- **Builder decisions:** every level starts expanded; the selected row is green and has
  `aria-current`.
- **Decided on 2026-12-14:** the tree filter narrows the dashboard figures of story 1.6.
- **For later refinements:** no requirement says that the table of story 1.5 follows the tree
  filter; only the description of 1.2 does. The same question applies to the map layers of stories
  2.5 and 3.3, and `store/hooks.ts` is frozen by story 1.7.
- **Verified locally:** `npm run check` passes (59 unit tests). `npm run test:e2e`: 17 browser tests
  pass, 8 scenarios stay skipped as `@pending`. Tree and map checked by eye at 1440 x 900.
- **Not verified:** browsers other than Chromium, and screen readers.
- **Approval boundaries:** the commit is Radu's.

## Story 1.1: demo accounts and reset

Updated: 2026-12-13. Committed as `982baf6`.

- **State:** done (four reviewers, 31 findings, 7 fixes). The plan, `story-demo-accounts-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** `UserMenu` replaces `RoleSwitcher`; `resetDemoData` works; `RequirePermission` guards
  `/import`; `ConfirmDialog` is the first shared dialog (story 1.7 completes the set).
- **Owner decision:** every demo account may reset the data. Recorded as an exception in AD-2
  and INV-1.
- **Verified locally:** `npm run check` passes (49 unit tests). `npm run test:e2e`: 7 browser tests
  pass, 8 scenarios stay skipped as `@pending`.
- **Known limits:** below about 1240 px the header wraps and the open menu covers part of it. A second
  open tab can write old data back after a reset.
- **Not verified:** browsers other than Chromium. Clearing the parcel and block selection on a reset has
  a unit test only. Story 1.2 covers the client filter in the browser.

## Phase 0: architecture, backlog, skeleton

Updated: 2026-12-13. Committed as `ba35d32`.

- **State:** Phase 0 is complete. Phase 1 has started with story 1.1 (section above). Radu approved
  the architecture and epic 1 on 2026-12-13.
- **Architecture:** `_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md`,
  `status: final`.
- **Backlog:** 5 epics, 26 stories in `_bmad-output/initiative-agro-harta/tickets/`. Epic 1 is
  `refined: true`. Its story files and epics 2 to 5 are still `refined: false`, which means "waiting
  for Radu's approval". `tickets.py trace` is clean.
- **Owner decisions:** no Google key, Romanian UI, local only, no commits by agents, coverage
  figures on the dashboard in Phase 1. Recorded in the initiative file.
- **Verified locally:** `npm run check` passes (47 unit tests). `npm run test:e2e`: 4 smoke tests
  pass, 8 scenarios are skipped as `@pending`. Block positions checked by eye on satellite images.
- **Not verified:** Terra Draw editing, SHP import in the app, Google Maps, browsers other than Chromium.
- **Removed from the root:** `rou_admin_boundaries.shp.zip` and `Test.zip`, both unused. They are still
  in the git history; clean it before the repository is shared.
- **Worktrees:** `.agents/`, `.claude/` and `_bmad/custom/config.user.toml` (active initiative) are
  git-ignored, so worktrees for parallel phases must get them separately.
- **Google key:** a file `google_apy_key_demo` appeared in the repository root during Phase 0. It was
  not read or used, and is now git-ignored. If it is the key, story 5.4 can be unblocked.

## BMad and agent instruction setup

Updated: 2026-12-13. Committed as `d67745b`.

- **Set up:** BMad 7.2.1 (`_bmad/`, monorepo). VNRP's team policy ported to
  `AGENTS.md`, `CLAUDE.md`, `docs/agent-workflow.md`, `docs/project-context.md`
  and seven `_bmad/custom/bmad-*.toml` overrides. The mapping is in
  `docs/agent-workflow.md`.
- **Owner decisions:** BMad setup defaults accepted; `.agents/`, `.claude/`
  and `.idea/` git-ignored; `core.standalone = true`, so `~/_bmad` (cars2click) is not inherited.
- **Verified (configuration only):** all seven overrides resolve with the policy
  hooks and pass the schema check. `bmad-agent-po` was checked by hand, because
  `verify_overrides.py` reads only `workflow.*` keys and reports it `MISSING`.
  Output resolves to `_bmad-output/` in this repo.
- **Not verified:** that an agent obeys the hooks. This needs a fresh
  conversation running a read-only BMad task.
