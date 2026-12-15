# Deferred work

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-shared-contracts-plan.md`
  summary: Story 3.1 must add lasting browser tests for the lock and the leave question (E01-REQ-32 to 34), and its Verification table does not list them yet.
  evidence: No screen can open an edit before story 3.1. The tests must leave by the browser's Back button and confirm, also with a slowed CPU; that case failed in review and passed a quick check before. They must also check that the account menu works on the next screen and that nothing asks again.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-ready-for-record-forms-plan.md`
  summary: Story 3.1 must also test a confirmed leave of a boundary edit whose next screen redirects.
  evidence: The review of story 1.9 found that the redirect was blocked and a second question appeared. It is fixed, but only a temporary test covers it. Steps: as administrator open "Import SHP", then "Hartă"; switch to the farmer; start an edit; press Back and confirm. The dashboard must open without another question.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-treatments-plan.md`
  summary: Check in Firefox whether the treatment date accepts a year of five digits, and refuse it in `checkTreatmentForm` if it does.
  evidence: Unverified; medium if true. Only `max="9999-12-31"` on the field stops such a year. In Chromium, typing, pasting and the arrow keys cannot enter one. If another browser allows it, the saved treatment sorts wrongly, and `formatDate` could fail and break the parcel panel until the demo data is reset. To settle it, type a year of five digits in Firefox and save.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-edit-policy-plan.md`
  summary: Check in Firefox whether the two policy dates accept a year of five digits, and refuse it in `checkPolicyForm` if they do.
  evidence: Unverified; medium if true. The same question as for the treatment date above. Only `max="9999-12-31"` on the fields stops such a year, and a browser test shows that it does in Chromium. If another browser allows it, an end date such as `20270-12-14` is saved and shown with the year 20270, and the text comparison of dates gives a wrong status at a wrong time. To settle it, type a year of five digits in both fields in Firefox and save.
