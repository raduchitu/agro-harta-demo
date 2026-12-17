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

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-one-apia-code.md`
  summary: Let an administrator correct an APIA code that already has imports or parcels, and decide what happens to a client with two codes.
  evidence: Deferred by Radu on 2026-12-16. Story 4.7 corrects a code only while nothing uses it, and keeps both codes of a client that already has two. A wrong code with imports therefore stays until the demo data is reset. To settle it, decide whether the imports, the warnings stored with them and the parcels follow the corrected code, and who may merge two codes. Ordinul MADR nr. 102/2024 gives no rule for merged, transferred or inherited codes.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-import-history-plan.md`
  summary: Wrap a long file name without spaces in the heading of the import preview and in the message after an import.
  evidence: Measured in Chromium at 1440 x 900 on 2026-12-16. With a file name of 192 characters, the import screen is 121 px too wide with the preview and 61 px with the result; with 150 characters it fits. The `h2` in `ParcelPreview.tsx` and the first `p` in `ImportResult.tsx` have no class that breaks a long word. Both are older than story 4.5, whose history wraps such a name.

- source_plan: `_bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-google-maps-plan.md`
  summary: Check that a Demo Key over its 100 daily requests switches every map to the labelled demo map (story 5.4, E05-REQ-11).
  evidence: Unverified, medium if false. The fallback after the script loads relies on `gm_authFailure`, which Google documents for authentication failures only; the smoke tried a wrong key and a blocked script, not a spent quota. Settled by opening a map once the day's quota is spent, for example on the Vercel demo, and seeing "Hartă demo" or Google's error map.
