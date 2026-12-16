# Deferred work

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-treatments-plan.md`
  summary: Check in Firefox whether the treatment date accepts a year of five digits, and refuse it in `checkTreatmentForm` if it does.
  evidence: Unverified; medium if true. Only `max="9999-12-31"` on the field stops such a year. In Chromium, typing, pasting and the arrow keys cannot enter one. If another browser allows it, the saved treatment sorts wrongly, and `formatDate` could fail and break the parcel panel until the demo data is reset. To settle it, type a year of five digits in Firefox and save.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-edit-policy-plan.md`
  summary: Check in Firefox whether the two policy dates accept a year of five digits, and refuse it in `checkPolicyForm` if they do.
  evidence: Unverified; medium if true. The same question as for the treatment date above. Only `max="9999-12-31"` on the fields stops such a year, and a browser test shows that it does in Chromium. If another browser allows it, an end date such as `20270-12-14` is saved and shown with the year 20270, and the text comparison of dates gives a wrong status at a wrong time. To settle it, type a year of five digits in both fields in Firefox and save.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-confirm-import-plan.md`
  summary: Check in Firefox that an import into a full browser storage shows the message, and also accept the older error name in `confirmImport` if it does not.
  evidence: Unverified; medium if true. The store counts only a `DOMException` with the name `QuotaExceededError` as a full storage. Firefox has used `NS_ERROR_DOM_QUOTA_REACHED` for this, and no source found on 2026-12-16 says what current versions throw. If it is the older name, the earlier data is still restored, but the user sees no message (E04-REQ-20). To settle it, fill the `localStorage` of the demo in Firefox and confirm an import.
