# 60-second scholar walkthrough

## Walkthrough

1. Open `review.html`. On step `1. Upload`, open `Choose a sample deal`, choose `Mixed issues`, and click `Use sample pack`. The page moves to `2. Facts`.
2. On `2. Facts`, review the loaded values and their evidence. Click `Next: Findings`.
3. On `3. Findings`, the summary should read `Items to resolve: 3`, `Red: 1`, `Amber: 2`, `Missing: 0`, `Met: 7`, and `Planned: 3`. The cards should show:
   - R1, `Own and possess before sale`: `[✓] Met`.
   - R2, `Price and profit fixed and known at sale`: `[!] Issue found` in red. The reason is `Sale price (895,000) differs from cost price plus profit (880,000).`
   - R3, `No prior client-supplier sale contract`: `[✓] Met`.
   - R4, `Promise is separate from the sale and not bilateral-binding`: `[✓] Met`.
   - R5, `Essential terms of the sale stated in the promise`: `[✓] Met`.
   - R6, `Breach compensation covers actual damage only`: `[✓] Met`.
   - R7, `Fees and deposits at the promise stage`: `[~] Needs scholar`.
   - R8, `Late payment and rescheduling do not increase the debt`: `[~] Needs scholar`.
   - R9, `No sell-back to the client and no refinance of the same item`: `[✓] Met`.
   - R10, `Supplier is an independent third party`: `[✓] Met`.
   - R11, `Agency separation when the client buys as the bank's agent`: `Planned. Not checked.`
   - R12, `No deferred Murabaha on gold, silver or currencies`: `Planned. Not checked.`
   - R13, `Cost disclosure and composition`: `Planned. Not checked.`
4. Click `Next: Verdict`. In the field labelled `Scholar name (required to confirm or sign)`, enter the scholar's name. For each open flag, R2, R7, and R8, choose either `Confirm flag` or `Override` and enter a written reason in `Reason or scholar note`. If you choose `Override`, the written reason is required. Click `Sign record`.
5. The page moves to `5. Review record`. The signed record shows the flags, decisions, reasons, facts, evidence, and audit log. Click `Download JSON` to export the record. `Print` is also available for a printable copy. To run another review, download first, then click `Start new review`.

## What the tool is

This is a draft readiness check showing proposed flags with source clauses. The scholar's signed decision is the record. The page presents rule results and evidence for review; it does not issue a religious ruling, certify an outcome, or replace the scholar's decision.

## Limits to say out loud

- This uses rule pack `v1-draft`.
- No Shariah scholar or UAE lawyer has reviewed the rules.
- Official CBUAE text has not yet been checked.
- The sample deals are synthetic.
- Document reading is planned and is not part of this demo.
- Do not present the screen as a ruling, a certification, an accuracy claim, or a customer-use product.

## Five questions a scholar may ask

1. **What sources sit behind the flags?** The rule pack marks sources as T1 official CBUAE text, T2 AAOIFI Standard No. 8, T3 secondary summaries, or T4 builder inference; T1 has not been obtained.
2. **Does the document reader decide the result?** No. It returns fact records with quotes, locators, confidence, and state; the page applies the fixed rules, and the scholar makes the signed decision.
3. **Why is R7 not automatically an issue for a security deposit?** A refundable deposit held against actual damage can be met when the promise is binding, while an unclear binding status is labelled `[~] Needs scholar`.
4. **What happens if a quote cannot be found in the document?** The quote check drops the value and changes the fact to `Missing evidence`, so the scholar can review or enter it manually.
5. **Are R11, R12, and R13 checked?** No. They are displayed as `Planned. Not checked.` and are not evaluated in this draft rule pack.
