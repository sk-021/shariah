# Demo walkthrough for bank Shariah officers

Link: `https://shariah-9xv.pages.dev/review?reader=1`. Use a private window.

1. Type the officer name. Bank unit and ISSC reference are optional.
2. Choose `Mixed issues`, click `Use sample pack`.
3. `2. Facts`: confirm `Cost price`, `Profit amount` and `Sale price` against their quotes. `Confirm found facts` does a whole group.
4. `3. Findings`: the summary reads `Issue found: 1`, `Needs review: 2`, `Missing: 0`, `Met: 7`, `Planned: 6`.
   - R2 is `[!] Issue found`: sale price AED 895,000 against cost plus profit of AED 880,000.
   - R7 is `[~] Needs review`: a refundable deposit, but the promise does not say it is binding.
   - R8 is `[~] Needs review`: late payment goes to charity, but the charity is not named.
   - Open `What the sources say` on R2, then `Sources behind these rules` at the bottom.
5. `4. Actions`:
   - R2: `Return to business`.
   - R7: `Close with evidence`, and type the evidence. The reason is required.
   - R8: `Refer to ISSC`, and type the question.
   - Point out that R2 has no close button.
   - `Is the sale contract already signed?`: choose `No, still a draft`. Choosing `Yes` leaves the ISSC as the only route for R2.
   - Open `Hand checks` and answer one or two. Unanswered ones are listed in the record.
6. `Sign and lock record`. The outcome starts with `Return to business and refer to ISSC`, then lists what was not done.
7. `5. Record`: click `Copy note for ISSC` and paste it somewhere visible. Then `Print` or `Download JSON`.

## Say

- "The officer checks and routes. The ISSC rules. The tool never does."
- "Rules cite UAE law in force today, the CBUAE regulation that takes effect in September 2027, and AAOIFI Standard 8."
- "No scholar or UAE lawyer has reviewed the rules yet."
- "Synthetic documents only. Uploaded text goes to an external AI service."

## Questions to expect

1. **Does the AI decide?** No. It finds facts with quotes. Fixed code applies the rules.
2. **What if the AI misses a fact?** It shows as `Missing evidence`. The officer checks the document. If the AI gives a value that is not in its own quote, the fact is marked `Ambiguous` with the reason.
3. **Can the officer clear a red finding?** No. Correct the fact if it is wrong, return it, or refer it. On a signed deal it can only go to the ISSC.
4. **Is the signature legal?** No. It is a typed name on a prototype record.
5. **Which contracts?** Murabaha to the purchase orderer only.
