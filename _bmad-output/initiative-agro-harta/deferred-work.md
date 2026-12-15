# Deferred work

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-shared-contracts-plan.md`
  summary: Story 3.1 must add lasting browser tests for the lock and the leave question (E01-REQ-32 to 34), and its Verification table does not list them yet.
  evidence: No screen can open an edit before story 3.1. The tests must leave by the browser's Back button and confirm, also with a slowed CPU; that case failed in review and passed a quick check before. They must also check that the account menu works on the next screen and that nothing asks again.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-ready-for-record-forms-plan.md`
  summary: Story 3.1 must also test a confirmed leave of a boundary edit whose next screen redirects.
  evidence: The review of story 1.9 found that the redirect was blocked and a second question appeared. It is fixed, but only a temporary test covers it. Steps: as administrator open "Import SHP", then "Hartă"; switch to the farmer; start an edit; press Back and confirm. The dashboard must open without another question.
