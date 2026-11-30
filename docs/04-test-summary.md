# 04. Test summary

Run with `npm test` (from the repo root). 50 tests, all passing at the time of writing. They use an in-memory MongoDB, a fixed clock (30 Nov 2026), the deterministic embedder and a fake LLM, so they need no database, key or network after the first MongoDB binary download.

| Area | Cases | Result |
|---|---|---|
| Rules engine | ready; missing document; income over and exactly at the limit; unknown ID; name mismatch with case and punctuation tolerance; certificate over 365 days and just inside; ineligible outranks fixable; age on the day; scholarship upper age | Pass |
| Retrieval | each reason code in all three schemes returns its mapped clause first; results never cross schemes | Pass |
| API flow | ready then submit; missing document with citation; ineligible cannot be submitted (409); ID not in registry | Pass |
| Invalid input | 10-digit ID, non-numeric ID, negative income, income as text, future date of birth, name with markup, unknown scheme, unknown document, extra field, malformed JSON, bad and unknown ids | Pass (400 or 404 with field messages) |
| AI behaviour | valid output used; LLM error falls back; non-JSON and wrong codes rejected; contradiction rejected; link rejected; no call when nothing to explain | Pass |
| Prompt injection | injected text in the name never reaches the prompt; a contradicting reply cannot change the verdict | Pass |

## Out-of-path cases covered
Rejected application (income over limit), invalid input (400), missing information (unknown ID, missing documents), dependency failure (LLM down), ambiguous input (name casing and punctuation), prompt injection.

## Manual checks
- Full run with real MongoDB and the real MiniLM model: the "certificate expired" sample returned `not_ready` with clauses ECP-7, ECP-5 and ECP-6.
- Design inspector (taste skill, app mode) at 1440, 768 and 390 px: 0 failures, 0 warnings after fixes.
- Screenshot review of the empty and result states on desktop, and the empty state on a phone. The phone result state was not reviewed visually.

## Issues found and fixed while testing
- An empty result panel drawn as a card ended far shorter than the form beside it. It is now plain text with the scheme's rules.
- Form fields in a grid were misaligned by a stray margin.
- Phone navigation labels wrapped onto two lines.

## Not tested
- Live Gemini calls, so real wording quality and failure rates are unknown.
- The React screens have no automated tests.
- Accessibility was checked by markup (labels, `aria-describedby`, focus styles), not with a screen reader.
- Load, concurrency and real-user testing.
- Nothing is validated against real scheme rules.

## Limitations and next steps
See the README limitations. Next: run a small evaluation set against the live model, add UI tests for the check flow, test the wording with real readers, and add authentication.
