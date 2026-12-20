# ShariahOS prototype: spec for 24 Dec 2026

## 1. Purpose
Prove one thing to the backer: a Shariah scholar can upload a Murabaha deal document, see the facts the system found with their evidence, get red and green flags against a documented rule set, and sign a verdict with a full record.

Success on the day: the backer runs the sample pack alone, then uploads a document and understands every flag without help.

## 2. Users
- **Scholar (main user).** Uploads the deal document, reviews facts and flags, signs the verdict.
- **Backer.** Acts as the scholar for the demo. Must need no training.
- **Presenter.** Guides, answers questions, owns the pitch.

## 3. The flow (5 screens)
1. **Upload.** Drop a PDF, Word or Excel file, or press "Use sample pack". Notice: "Use synthetic documents only."
2. **Facts found.** A table: fact, value, quote, location, confidence. Each row has Confirm and Edit. Missing facts show "Missing evidence". Every edit is logged.
3. **Findings.** One card per rule: flag (symbol and text), plain-language reason, the SS8 clause and source tier, the evidence quote. Filter: red, amber, missing, green.
4. **Verdict.** The system proposes ("N red flags", "no red flags"). The scholar confirms or overrides each flag with a written reason, then signs. The scholar's decision is the verdict, not the tool's.
5. **Record.** Export as JSON and a printable page: document name, facts with quotes, flags, decisions, reasons, scholar name, time, rule pack version.

## 4. How the AI part works
- Text is extracted from the file in the browser (PDF, Word, Excel libraries bundled locally).
- The text goes to a small server relay that holds the model API key. The key never ships in the page.
- The model returns fact records only, in the schema in `rulepack-v1.json`.
- The page checks every quote against the extracted text. A quote that is not found is rejected and the fact becomes "Missing evidence".
- Rules run as plain code over confirmed facts. The same facts always give the same flags.
- If the relay fails, the sample pack and manual entry still work. A banner says "Reader unavailable".
- Scanned PDFs (images) need OCR. Not in scope. Say "Scanned file: text not readable" and fall back to manual entry.

## 5. Sources and honesty
- Tier ladder is in `rulepack-v1.json`. Red needs T1 or T2. R5 is T3 and never red. R9's article mapping is unverified.
- T1 (official CBUAE text) is not obtained. Every screen that shows a rule shows its tier.
- The SS8 copy is Pakistan-annotated. Do not use its "Amendment" notes. Verify the current AAOIFI edition.
- Do not embed SS8 text. Clause numbers and our own paraphrase only.
- Banner on every screen: "Draft readiness check. Not a Shariah ruling."
- Footer: "AI-assisted fact extraction. Rules are fixed and documented. A scholar signs every verdict."

## 6. Scope
**In for 24 Dec:** R1 to R10 (R10 is new), fact schema, upload for PDF and Word and Excel, sample pack (4 synthetic deals), scholar sign-off, record export, landing page, commodity murabaha guided view.

**Listed, not checked:** R11, R12, R13. Show on the Coverage section as "Planned".

**Out:** scanned documents, other contracts (Ijara, Istisna'a and so on), user accounts, storing documents on a server, the governance workspace, IslamicFlow.

## 7. Test plan
- Sample pack has 4 synthetic deals: clean (all green), R1 issue, mixed red and amber, sparse (many missing).
- Document variants: the same deal as PDF, Word and Excel. All three must give the same facts.
- Tricky wording tests: a security deposit must not flag as a fee (R7). A charity undertaking must not flag as added debt (R8). Index mentioned only at promise stage must be amber (R2).
- Hallucination test: a document with no fee clause must not produce a fee fact. A rejected quote must show "Missing evidence".
- Real browser checks at 390, 820 and 1366 px in light and dark. Backer-alone run-through, timed.

## 8. Open items
- Official CBUAE text (T1). Not obtained.
- Scholar review of the rule pack. None before 24 Dec. The review itself is the 24 Dec demo.
- Server relay host and model API key. Owner to confirm.
- Whether the UAE Higher Shari'ah Authority adopts SS8 unchanged. Reported by a secondary source only.
