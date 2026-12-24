# Synthetic deal fixture checklist

All parties, assets, references, dates, and amounts are invented. Each deal has matching TXT, DOCX, and PDF text; deal A also has an XLSX cost sheet. States are the engine flags: green, red, amber, and grey (Missing evidence).

| Rule | A clean | B mixed | C edge cases | D sparse | Fields where a wrong extraction can change the result |
|---|---|---|---|---|---|
| R1 | green | amber | red | grey | bankPurchaseDate, possessionDate, possessionType, possessionEvidence, saleDate |
| R2 | green | red | green | grey | costPrice, profitAmount, salePrice, indexLinkedAtSale, indexMentionedAtPromiseOnly, profitDisclosedSeparately |
| R3 | green | red | amber | grey | clientSupplierPriorContract, clientAcceptedSupplierOffer |
| R10 | green | amber | red | grey | supplierRelationToClient, supplierClientOwnershipPct, boughtFromClientOrAgent |
| R4 | green | red | amber | grey | promiseType, bilateralHasCancelOption, saleContractSeparate, saleAutomaticOnPossession |
| R5 | green | green | amber | grey | promiseEssentialTerms |
| R6 | green | red | amber | grey | breachCompensationBasis, promiseBinding |
| R7 | green | red | amber | grey | commitmentFee, facilityFee, securityDeposit, securityDepositRefundable, earnestMoneyAtPromise, feasibilityFeeRequestedByClient, documentCostSplit, promiseBinding |
| R8 | green | red | amber | grey | latePaymentTerm, rescheduleFee, charityDestinationStated |
| R9 | green | red | amber | grey | clientSoldItemToBankThenRepurchased, renewalOrRefinanceOfSameItem |

R5 red is not reachable: the engine explicitly downgrades a red R5 result to amber because R5 cannot produce a red flag.
