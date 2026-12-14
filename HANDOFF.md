# agro-harta-demo handoff

Dated navigation aid, one section per workstream. Not a source of requirements
or approval; see `AGENTS.md`.

## Story 1.7: shared components and contracts (refinement)

Updated: 2026-12-14. Base revision `beb52ea`; the changes are uncommitted. Documents only, no code.

- **State:** approved by Radu and `refined: true`. Not started. The ticket is
  `story-shared-contracts.md` in `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`.
- **Why it grew:** a check of every story in epics 2 to 4 against the code found things that the freeze would
  have blocked. They are E01-REQ-32 to 35 and the list "Contracts that this story must add" in its Notes.
- **Owner decisions:** in the ticket Notes; also recorded in the epic and in stories 3.1 and 4.4.
- **Independent check:** one reviewer, 5 findings and 2 suspicions. All are handled in the ticket; the one
  about existing tests became an owner decision.
- **Verified:** `spec_lint.py` has no findings and `tickets.py trace` is clean. A temporary unit test, now
  removed, showed that a save to a full browser storage throws, keeps the old stored data and leaves the
  new data in memory; story 4.4 must restore the memory itself.
- **Not verified:** the Terra Draw trial. It is part of the story.
- **Next step:** build the story with `bmad-build` in a fresh chat.
- **Approval boundaries:** the start of the story, its status and the commit are Radu's.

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
  nothing. A crop filter stays active when the last parcel with that crop gets another one. Neither can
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
