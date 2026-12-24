# ShariahOS prototype: spec, version 2

## 1. Purpose
Help a bank's Shariah officer check a Murabaha deal before it reaches the Internal Shari'ah Supervision Committee (ISSC). The officer sees the facts with their evidence, sees flags against documented rules, and routes each open finding with a full record.

## 2. Users
- **Shariah officer (main user).** Internal Shari'ah control, second line of defence. Checks and routes. Cannot rule.
- **ISSC.** Receives referral notes. The only body that rules.
- **Business.** Receives return notes. Corrects the deal or supplies evidence.

## 3. The flow (5 steps)
1. **Upload.** PDF, Word, Excel or text, a sample deal, or manual entry. Optional bank unit and ISSC reference.
2. **Facts.** Value, quote, location, state. Confirm or correct, one by one or by group. Every edit is logged. A typed value can carry its own source. A value set back to the original gets its quote back.
3. **Findings.** One card per rule: flag, reason, source references, evidence, and what each source says.
4. **Actions.** For each open finding: return to business, refer to ISSC, or close with evidence. Close is for amber only and needs a written reason. The officer says if the deal is already signed. If it is, red goes to the ISSC only. Hand checks cover what the app cannot see.
5. **Record.** Outcome, what was not done, findings, actions, hand checks, facts, audit log, sources. A signed record keeps the findings and sources it was signed with. Print, JSON, and copyable notes for business and the ISSC.

## 4. How the AI part works
- Text is extracted in the browser and sent to a server relay that holds the model key.
- The model returns fact records only, in the schema built from `rulepack-v2.json`.
- Every quote is checked against the document. A quote that is not found is dropped and the fact becomes `Missing evidence`.
- Every value is checked against its own quote: numbers, dates, currency and names. A mismatch becomes `Ambiguous` with the reason shown.
- The file name is not sent. Only this site can call the relay, unless `ALLOWED_ORIGINS` says otherwise.
- Rules are plain code. The same facts always give the same flags.
- If Groq rejects the model output (`json_validate_failed`), the relay keeps the fact records it can still read, if at least half are readable. The page says so. Otherwise it shows the retry message.

## 5. Sources and honesty
- Sources, dates and the rule by rule check are in `SOURCES.md`.
- Red needs a T1 or T2 source and confirmed facts. R5 is never red.
- Do not embed SS8 text. Clause numbers and our own paraphrase only.
- Banner on every screen and every printed page: "Draft readiness check. Not a Shariah ruling."
- Never write that a deal passes, or use the words listed in `tests/review-flow.test.js`.

## 6. Failure rules
- A slow upload never replaces newer work or a signed record.
- Two open tabs show the same review. A stale tab cannot overwrite a newer one.
- Damaged browser storage starts a clean review and says so.
- Wrong input is refused with a reason, and the page shows what is still saved.
- Each of these has a test in `tests/browser/test_failures.py` or `tests/engine-guards.test.js`.

## 7. Scope
**In:** R1 to R10, six planned rules shown as not checked by the app, upload, samples, officer actions, record.

**Out:** scanned documents, other contracts, user accounts, storing documents on a server, legal e-signature.

## 8. Next
1. Scholar and UAE lawyer review of the rules (questions in `SOURCES.md`).
2. R11 agency and R14 instalments. Both need new facts, so the reader must be retested.
3. A private model service before any real bank document is used.
4. Named accounts and a server-side record, so one officer cannot edit another's file.
