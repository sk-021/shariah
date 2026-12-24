// Generated from docs/rulepack-v2.json by engine/build-rulepack.js.
// Do not edit by hand.
(function (root) {
  'use strict';
  var RULEPACK = {
  "version": "v3-draft",
  "purpose": "Single source of truth for rules, sources and the facts the document reader must find. The reader never decides outcomes. Code applies these rules. Built for a bank's internal Shari'ah control officer, who checks and routes. Only the ISSC rules.",
  "sources": [
    {
      "id": "DL50",
      "tier": "T1",
      "short": "Decree-Law 50/2022",
      "title": "Federal Decree-Law No. 50 of 2022, Commercial Transactions Law, Book 3 Part 6 (Articles 468 to 497)",
      "status": "In force since 2 Jan 2023",
      "url": "https://uaelegislation.gov.ae/en/legislations/1610",
      "checked": "2026-12-24",
      "note": "Official English translation, Articles 468 to 482 read in full. The Arabic text prevails. The site opens at the top of the law. Pick the article from its contents list."
    },
    {
      "id": "CIV25",
      "tier": "T1",
      "short": "Civil Code 25/2025",
      "title": "Federal Decree-Law No. 25 of 2025, Civil Transactions Law (Articles 135 and 461)",
      "status": "In force since 1 Jun 2026",
      "url": "https://uaelegislation.gov.ae/en/legislations/4011",
      "checked": "2026-12-24",
      "note": "Official English translation. The Arabic text prevails. General law: the special rules in Decree-Law 50/2022 come first where they differ. The site opens at the top of the law. Pick the article from its contents list."
    },
    {
      "id": "REG1",
      "tier": "T1",
      "short": "CBUAE Reg 1/2026",
      "title": "CBUAE Regulation No. 1/2026 on commercial transactions of Islamic financial institutions and Takaful companies",
      "status": "Takes effect 14 Sep 2027",
      "url": "https://rulebook.centralbank.ae/ar/entiresection/7373",
      "checked": "2026-12-24",
      "note": "Official Arabic text read in full. No official English text yet, so the English wording here is our own reading. The CBUAE English page shows 2007 as the date, which looks like a typing error."
    },
    {
      "id": "HSA18",
      "tier": "T1",
      "short": "HSA Res 18/3/2018",
      "title": "Higher Shari'ah Authority Resolution No. 18/3/2018 on adopting AAOIFI Shari'ah standards",
      "status": "Applies from 1 Sep 2018",
      "url": "https://www.centralbank.ae/media/rg0l3wlg/the-higher-shari-ah-authority-resolution-no-18-3-2018.pdf",
      "checked": "2026-12-24",
      "note": "Read in full. AAOIFI standards bind every ISSC and are the minimum for all activities, without exception."
    },
    {
      "id": "HSA69",
      "tier": "T1",
      "short": "HSA Res 69/2/2020",
      "title": "Higher Shari'ah Authority Resolution No. 69/2/2020 on deducting collection costs from late-payment donations",
      "status": "Applies from 2021",
      "url": "https://www.centralbank.ae/media/chxp2sbh/thehig-1.pdf",
      "checked": "2026-12-24",
      "note": "Read in full. Sets when a late-payment donation may be collected and when costs may be deducted."
    },
    {
      "id": "HSA76",
      "tier": "T1",
      "short": "HSA Res 76/3/2019",
      "title": "Higher Shari'ah Authority Resolution No. 76/3/2019 on early settlement",
      "status": "Dated 25 Jul 2019",
      "url": "https://www.centralbank.ae/media/sb1jxlp3/the-higher-shari-ah-authority-resolution-no-76-3-2019.pdf",
      "checked": "2026-12-24",
      "note": "Read in full. CBUAE limits on early settlement bind the bank and must be disclosed to customers."
    },
    {
      "id": "GOV",
      "tier": "T1",
      "short": "CBUAE Governance Standard",
      "title": "CBUAE Standard re Shari'ah Governance for Islamic Financial Institutions",
      "status": "Issued 21 Apr 2020. Listed on the CBUAE site on 24 Dec 2026",
      "url": "https://www.centralbank.ae/media/oyrdsg2b/standard-re-shari-ah-governance-for-islamic-financial-institutions.pdf",
      "checked": "2026-12-24",
      "note": "Articles 8 to 10 read in full. Control staff do not issue rulings and refer matters to the ISSC (10.3). The ISSC must approve the correction of any non-compliance found (8.3)."
    },
    {
      "id": "SS8",
      "tier": "T2",
      "short": "AAOIFI SS8",
      "title": "AAOIFI Shari'ah Standard No. 8, Murabahah",
      "status": "Minimum requirement in the UAE through HSA Res 18/3/2018",
      "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
      "checked": "2026-12-24",
      "note": "Read in full from AAOIFI's own Arabic and English draft of 8 Jan 2026, and compared with an older copy. AAOIFI calls the English unofficial. The printed Arabic edition prevails. In that PDF, SS8 is on pages 57 to 69."
    }
  ],
  "tiers": {
    "T1": "Official UAE text: federal law, CBUAE regulation or Higher Shari'ah Authority resolution. Read on 24 Dec 2026.",
    "T2": "AAOIFI Shari'ah Standard No. 8 (Murabahah). Minimum requirement in the UAE through HSA Resolution 18/3/2018. Read from AAOIFI's own draft translation of 8 Jan 2026.",
    "T3": "Law firm and article summaries (secondary). No rule in this version rests on T3.",
    "T4": "Builder inference. Never produces a red flag."
  },
  "roles": {
    "officer": "Bank's internal Shari'ah control officer (second line of defence). Checks facts, routes findings, keeps the record. Cannot issue a ruling.",
    "issc": "Internal Shari'ah Supervision Committee. The only body in the bank that rules.",
    "business": "Business line (first line of defence). Corrects the deal or supplies evidence."
  },
  "actions": {
    "return": "Return to business. The deal or its documents need correction or evidence. Not available for an issue on a deal that is already signed.",
    "refer": "Refer to ISSC. The point needs a ruling, or the deal is already signed and an issue was found (Governance Standard Article 8.3).",
    "close": "Close with evidence. Amber findings only. Needs a written reason that cites the evidence or an existing ISSC or HSA ruling."
  },
  "flagPolicy": {
    "red": "Allowed only when rule tier is T1 or T2 AND all facts the red condition needs are confirmed (found with a verified quote, or confirmed by the officer).",
    "green": "All facts needed are confirmed and the green condition holds.",
    "amber": "Facts conflict, wording is ambiguous, tier is T3 or T4, or the source asks for a check that the document alone cannot settle. Label: Needs review.",
    "grey": "A needed fact is missing. Label: Missing evidence. Show what the reader did read.",
    "labels": {
      "green": "[✓] Met",
      "red": "[!] Issue found",
      "amber": "[~] Needs review",
      "grey": "[?] Missing evidence"
    }
  },
  "copyrightNote": "Do not embed verbatim SS8 text in the product. Show clause numbers and our own paraphrase only.",
  "rules": [
    {
      "id": "R1",
      "title": "Own and possess before sale",
      "tier": "T1",
      "ss8": [
        "3/1/1",
        "3/2/1",
        "3/2/2",
        "3/2/3",
        "3/2/4"
      ],
      "uae": [
        {
          "source": "DL50",
          "ref": "Art 481",
          "point": "Seller must own and possess the asset, in fact or in law, before selling it",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22571"
        },
        {
          "source": "REG1",
          "ref": "Art 21(1)",
          "point": "Same requirement for Murabaha",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%2821%29%20%D8%B9%D9%82%D8%AF%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D8%A8%D8%AD%D8%A9"
        },
        {
          "source": "REG1",
          "ref": "Art 1 (definition of receipt)",
          "point": "Constructive possession means the asset is released with real power to deal with it",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%281%29%20%D8%A7%D9%84%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A7%D8%AA"
        },
        {
          "source": "REG1",
          "ref": "Art 6(6)",
          "point": "Ownership passes to the bank on signing the purchase contract, without waiting for registration",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%286%29%20%D8%A7%D9%84%D8%A2%D8%AB%D8%A7%D8%B1%20%D9%88%D8%A7%D9%84%D8%A7%D9%84%D8%AA%D8%B2%D8%A7%D9%85%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D8%A7%D8%B4%D8%A6%D8%A9%20%D8%B9%D9%86%20%D8%A8%D8%B9%D8%B6%20%D8%A7%D9%84%D8%B9%D9%82%D9%88%D8%AF%20%D9%88%D8%A7%D9%84%D8%AA%D8%B5%D8%B1%D9%81%D8%A7%D8%AA"
        }
      ],
      "facts": [
        "bankPurchaseDate",
        "possessionDate",
        "possessionType",
        "possessionEvidence",
        "saleDate"
      ],
      "red": [
        "saleDate is before bankPurchaseDate",
        "saleDate is before possessionDate",
        "possessionType is none"
      ],
      "green": [
        "bankPurchaseDate <= possessionDate <= saleDate"
      ],
      "amber": [
        "possessionDate is before bankPurchaseDate",
        "possessionEvidence is missing",
        "dates more than a year apart"
      ],
      "notes": "Constructive possession examples in SS8: bill of lading, warehouse certificate, supplier giving control of item or its documents.",
      "officerChecks": [
        {
          "text": "The bank carried the risk of loss before the sale, and the point where risk passes to the client is clear",
          "ref": "SS8 3/2/2",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R1.1"
        },
        {
          "text": "The purchase papers are in the bank's name, unless the client acted as its agent",
          "ref": "SS8 3/1/6",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R1.2"
        }
      ]
    },
    {
      "id": "R2",
      "title": "Price and profit fixed and known at sale",
      "tier": "T1",
      "ss8": [
        "4/6",
        "4/7"
      ],
      "uae": [
        {
          "source": "DL50",
          "ref": "Art 481",
          "point": "Price is cost plus a fixed profit sum set out in the contract",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22571"
        },
        {
          "source": "DL50",
          "ref": "Art 482(1)",
          "point": "Price stays fixed after the contract and cannot follow an indicator",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22572"
        },
        {
          "source": "CIV25",
          "ref": "Art 461(2), 461(3)",
          "point": "Murabaha is the original price plus a stated profit, and the original price must be known",
          "url": "https://uaelegislation.gov.ae/en/legislations/4011#item43256"
        },
        {
          "source": "REG1",
          "ref": "Art 21(1), 21(2)",
          "point": "Fixed price at signing. No index",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%2821%29%20%D8%B9%D9%82%D8%AF%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D8%A8%D8%AD%D8%A9"
        }
      ],
      "facts": [
        "costPrice",
        "profitAmount",
        "salePrice",
        "indexLinkedAtSale",
        "indexMentionedAtPromiseOnly",
        "profitDisclosedSeparately"
      ],
      "red": [
        "indexLinkedAtSale is true",
        "salePrice differs from costPrice + profitAmount by more than rounding",
        "profitDisclosedSeparately is false"
      ],
      "green": [
        "costPrice, profitAmount, salePrice all present and consistent, profit shown separately, no index at sale",
        "an index mentioned only at promise stage does not change this result (SS8 4/6 allows it)"
      ],
      "amber": [
        "zero or negative amounts",
        "profitDisclosedSeparately unknown"
      ],
      "notes": "v2: promise-stage index moved from amber to green with a note. Profit not shown separately moved from amber to red.",
      "officerChecks": [
        {
          "text": "If an index was used at the promise stage, the final profit is a set percentage or sum on cost, not tied to the index or to time",
          "ref": "SS8 4/6",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R2.1"
        }
      ]
    },
    {
      "id": "R3",
      "title": "No live client-supplier sale contract",
      "tier": "T1",
      "ss8": [
        "2/2/1",
        "2/2/2"
      ],
      "uae": [
        {
          "source": "REG1",
          "ref": "Art 21(6), 21(7)",
          "point": "If the client accepted the supplier's offer before the bank bought, that sale is theirs and the bank cannot sell the item by Murabaha. An existing contract must be cancelled, not just assigned to the bank",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%2821%29%20%D8%B9%D9%82%D8%AF%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D8%A8%D8%AD%D8%A9"
        }
      ],
      "facts": [
        "clientSupplierPriorContract",
        "clientAcceptedSupplierOffer"
      ],
      "red": [
        "clientSupplierPriorContract is live",
        "client accepted a supplier offer addressed to the client before bank purchase"
      ],
      "green": [
        "clientSupplierPriorContract is none and no acceptance of supplier offer by client"
      ],
      "amber": [
        "clientSupplierPriorContract is existed: check it was genuinely cancelled before the bank bought",
        "unknown"
      ],
      "notes": "v2: a past, ended contract moved from red to amber. SS8 2/2/2 requires a real cancellation and bars assignment. Reg 1/2026 Art 21(7) says the same.",
      "officerChecks": [
        {
          "text": "Any earlier client-supplier contract was truly cancelled by both sides, not on paper only",
          "ref": "SS8 2/2/2",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R3.1"
        }
      ]
    },
    {
      "id": "R10",
      "title": "Supplier is an independent third party",
      "tier": "T2",
      "ss8": [
        "2/2/3",
        "2/2/4"
      ],
      "uae": [
        {
          "source": "REG1",
          "ref": "Art 20(3)",
          "point": "Bank may not buy from the client, or from an entity where either side holds more than half of the other, and sell back to the client at a higher deferred price without a substantial change. The article sits under instalment sale",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%2820%29%20%D8%B9%D9%82%D8%AF%20%D8%A7%D9%84%D8%A8%D9%8A%D8%B9%20%D8%A8%D8%A7%D9%84%D8%AA%D9%82%D8%B3%D9%8A%D8%B7"
        }
      ],
      "facts": [
        "supplierRelationToClient",
        "supplierClientOwnershipPct",
        "boughtFromClientOrAgent"
      ],
      "red": [
        "boughtFromClientOrAgent is true",
        "client owns more than 50 percent of supplier"
      ],
      "green": [
        "supplierRelationToClient is none and ownership is 0"
      ],
      "amber": [
        "blood or marital relation: bank must first check the sale is real",
        "affiliate: also check whether the supplier owns more than half of the client",
        "minority ownership"
      ],
      "notes": "SS8 covers only client-owns-supplier. Reg 1/2026 Art 20(3) covers both directions. The reader has no field for supplier-owns-client, so an affiliate link always asks for that check."
    },
    {
      "id": "R4",
      "title": "Promise is separate from the sale and binds one side only",
      "tier": "T1",
      "ss8": [
        "2/3/1",
        "2/3/2",
        "2/3/3",
        "4/1"
      ],
      "uae": [
        {
          "source": "DL50",
          "ref": "Art 475(1)",
          "point": "A promise binds only the side that gives it",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22565"
        },
        {
          "source": "REG1",
          "ref": "Art 7(1), 7(2)",
          "point": "A promise has none of the effects of the contract. The sale needs its own offer and acceptance on or after the promise is carried out",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%287%29%20%D8%A7%D9%84%D9%88%D8%B9%D8%AF%20%D8%A8%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%82%D8%AF"
        }
      ],
      "facts": [
        "promiseType",
        "bilateralHasCancelOption",
        "saleContractSeparate",
        "saleAutomaticOnPossession"
      ],
      "red": [
        "promiseType is bilateral and bilateralHasCancelOption is false",
        "saleAutomaticOnPossession is true",
        "saleContractSeparate is false"
      ],
      "green": [
        "promiseType is unilateral and saleContractSeparate is true",
        "promiseType is none and saleContractSeparate is true (a promise is optional, SS8 2/3/2)"
      ],
      "amber": [
        "promiseType unknown",
        "bilateral with cancel option (SS8 2/3/3 allows it)"
      ],
      "notes": "v2: no promise at all moved from amber to green. The PKIC copy says a bilateral promise is allowed in Pakistan. Ignore that note."
    },
    {
      "id": "R5",
      "title": "Essential terms of the sale stated in the promise",
      "tier": "T1",
      "ss8": [],
      "uae": [
        {
          "source": "CIV25",
          "ref": "Art 135(1)",
          "point": "An undertaking to conclude a contract is not valid unless all its essential elements and the period are specified",
          "url": "https://uaelegislation.gov.ae/en/legislations/4011#item42538"
        },
        {
          "source": "REG1",
          "ref": "Art 7(4)",
          "point": "Same rule for a promise. The price may be determinable",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%287%29%20%D8%A7%D9%84%D9%88%D8%B9%D8%AF%20%D8%A8%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%82%D8%AF"
        }
      ],
      "facts": [
        "promiseEssentialTerms",
        "promiseType"
      ],
      "red": [],
      "green": [
        "promiseEssentialTerms present",
        "promiseType is none: nothing to check"
      ],
      "amber": [
        "terms present but incomplete or ambiguous",
        "terms show no price or amount"
      ],
      "notes": "Never red. The gap affects the promise, not the sale. SS8 sets no list of essential terms. The officer checks that asset, price or price method, and period or date are all there."
    },
    {
      "id": "R6",
      "title": "Breach compensation covers actual damage only",
      "tier": "T1",
      "ss8": [
        "4/2",
        "2/5/4"
      ],
      "uae": [
        {
          "source": "DL50",
          "ref": "Art 475(2)",
          "point": "Compensation is limited to direct actual damage",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22565"
        },
        {
          "source": "REG1",
          "ref": "Art 8",
          "point": "No forced performance, cost of funds, lost profit, pre-set amount, share of the price, index or formula",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%288%29%20%D8%A7%D9%84%D9%86%D9%83%D9%88%D9%84%20%D8%B9%D9%86%20%D8%A7%D9%84%D9%88%D8%B9%D8%AF%20%D8%A7%D9%84%D9%85%D9%84%D8%B2%D9%85"
        },
        {
          "source": "REG1",
          "ref": "Art 1 (definition of direct actual damage)",
          "point": "Same exclusions in the definition",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%281%29%20%D8%A7%D9%84%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A7%D8%AA"
        }
      ],
      "facts": [
        "breachCompensationBasis",
        "promiseBinding",
        "promiseType"
      ],
      "red": [
        "basis includes lost profit or mark-up",
        "basis is percentage of price, fixed pre-set amount or penalty"
      ],
      "green": [
        "basis is actual damage",
        "or promise is non-binding, or no promise was given, and no compensation clause exists"
      ],
      "amber": [
        "binding promise with no clause: check no side letter sets an amount",
        "wording unclear",
        "unknown"
      ],
      "notes": "SS8 measures actual loss as bank cost minus resale price to a third party."
    },
    {
      "id": "R7",
      "title": "Fees and deposits at the promise stage",
      "tier": "T2",
      "ss8": [
        "2/4/1",
        "2/4/2",
        "2/4/3",
        "2/4/5",
        "2/5/3",
        "2/5/4",
        "2/5/5",
        "2/5/6"
      ],
      "uae": [
        {
          "source": "REG1",
          "ref": "Art 9",
          "point": "A promise cannot be given for a fee. A term that sets one is void",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%289%29%20%D8%A7%D9%84%D8%B9%D9%88%D8%B6%20%D8%B9%D9%86%20%D8%A7%D9%84%D9%88%D8%B9%D8%AF"
        }
      ],
      "facts": [
        "commitmentFee",
        "facilityFee",
        "securityDeposit",
        "securityDepositRefundable",
        "earnestMoneyAtPromise",
        "feasibilityFeeRequestedByClient",
        "documentCostSplit",
        "promiseBinding"
      ],
      "red": [
        "commitment fee or facility fee charged",
        "earnest money (urbun) taken at promise stage",
        "security deposit not refundable"
      ],
      "green": [
        "no fee and no deposit",
        "refundable security deposit (hamish jiddiyyah) held with a binding promise",
        "document costs split and proportionate"
      ],
      "amber": [
        "document costs fully on client: SS8 2/4/3 allows it by agreement if it matches actual work",
        "security deposit exists but promise is non-binding or its status is unknown",
        "an amount that is negative or not a number"
      ],
      "notes": "A security deposit is permitted only with a binding promise. A fact the document does not state is shown as missing, not as zero. CBUAE Regulation 1/2026 does not mention deposits or earnest money, so those points rest on SS8.",
      "officerChecks": [
        {
          "text": "A study fee was asked for by the client, and the client can have the study",
          "ref": "SS8 2/4/5",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R7.1"
        },
        {
          "text": "The deposit is given back, or taken off the price, once the sale is signed",
          "ref": "SS8 2/5/5",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R7.2"
        }
      ]
    },
    {
      "id": "R8",
      "title": "Late payment and rescheduling do not increase the debt",
      "tier": "T1",
      "ss8": [
        "4/8",
        "5/6",
        "5/7",
        "5/8"
      ],
      "uae": [
        {
          "source": "DL50",
          "ref": "Art 473(1)",
          "point": "No interest or benefit on overdue debt, even as compensation",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22563"
        },
        {
          "source": "DL50",
          "ref": "Art 474",
          "point": "Debt cannot be increased when its due date is deferred",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22564"
        },
        {
          "source": "REG1",
          "ref": "Art 6(1), 6(2)",
          "point": "Same rule. Donation amounts paid to a charity account, and actual direct collection costs, are not an increase",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%286%29%20%D8%A7%D9%84%D8%A2%D8%AB%D8%A7%D8%B1%20%D9%88%D8%A7%D9%84%D8%A7%D9%84%D8%AA%D8%B2%D8%A7%D9%85%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D8%A7%D8%B4%D8%A6%D8%A9%20%D8%B9%D9%86%20%D8%A8%D8%B9%D8%B6%20%D8%A7%D9%84%D8%B9%D9%82%D9%88%D8%AF%20%D9%88%D8%A7%D9%84%D8%AA%D8%B5%D8%B1%D9%81%D8%A7%D8%AA"
        },
        {
          "source": "HSA69",
          "ref": "Clauses 1 to 7",
          "point": "Conditions for donation amounts and for deducting collection costs",
          "url": "https://www.centralbank.ae/media/chxp2sbh/thehig-1.pdf"
        }
      ],
      "facts": [
        "latePaymentTerm",
        "rescheduleFee",
        "charityDestinationStated"
      ],
      "red": [
        "late payment amount is added to the debt or goes to bank income",
        "fee for rescheduling"
      ],
      "green": [
        "no late charge",
        "charity undertaking with a stated destination that is not the bank"
      ],
      "amber": [
        "charity undertaking with destination not stated",
        "late payment term unclear: actual direct collection costs are allowed within HSA rules"
      ],
      "notes": "Acceleration of instalments after notice is permitted (SS8 5/1).",
      "officerChecks": [
        {
          "text": "The donation undertaking is in the sale contract itself",
          "ref": "HSA 69/2/2020, first",
          "url": "https://www.centralbank.ae/media/chxp2sbh/thehig-1.pdf",
          "id": "R8.1"
        },
        {
          "text": "The client is asked to pay and warned before any donation amount is taken",
          "ref": "HSA 69/2/2020, second",
          "url": "https://www.centralbank.ae/media/chxp2sbh/thehig-1.pdf",
          "id": "R8.2"
        },
        {
          "text": "It is used only for a client who can pay and delays, not one who is insolvent",
          "ref": "HSA 69/2/2020, third",
          "url": "https://www.centralbank.ae/media/chxp2sbh/thehig-1.pdf",
          "id": "R8.3"
        },
        {
          "text": "Collection costs come out of the donation only if the contract says so, under ISSC supervision",
          "ref": "HSA 69/2/2020, fifth and seventh",
          "url": "https://www.centralbank.ae/media/chxp2sbh/thehig-1.pdf",
          "id": "R8.4"
        }
      ]
    },
    {
      "id": "R9",
      "title": "No sell-back to the client and no refinance of the same item",
      "tier": "T2",
      "ss8": [
        "2/2/3",
        "2/2/6"
      ],
      "uae": [
        {
          "source": "REG1",
          "ref": "Art 20(3)",
          "point": "Buying the item from the client and selling it back at a higher deferred price is barred unless the item changed substantially. The article sits under instalment sale",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%2820%29%20%D8%B9%D9%82%D8%AF%20%D8%A7%D9%84%D8%A8%D9%8A%D8%B9%20%D8%A8%D8%A7%D9%84%D8%AA%D9%82%D8%B3%D9%8A%D8%B7"
        }
      ],
      "facts": [
        "clientSoldItemToBankThenRepurchased",
        "renewalOrRefinanceOfSameItem"
      ],
      "red": [
        "either fact is true"
      ],
      "green": [
        "both false"
      ],
      "amber": [
        "unknown"
      ],
      "notes": "v2: the CBUAE article is verified against the Arabic text. The refinance ban is in clause 2/2/6 of the current AAOIFI text. Older English copies number it 2/2/8."
    },
    {
      "id": "R11",
      "title": "Agency separation when the client buys as the bank's agent",
      "tier": "T2",
      "ss8": [
        "3/1/3",
        "3/1/4",
        "3/1/5",
        "3/1/6"
      ],
      "uae": [
        {
          "source": "REG1",
          "ref": "Art 31(3)",
          "point": "Client may act as the bank's buying agent when needed. The bank sells only after checking the agent bought and received the goods. The article sits under documentary credit",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%2831%29%20%D8%A7%D9%84%D8%A7%D8%B9%D8%AA%D9%85%D8%A7%D8%AF%20%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D9%8A"
        }
      ],
      "status": "Planned. Not checked.",
      "officerChecks": [
        {
          "text": "If the client bought as the bank's agent, there was a real need for it",
          "ref": "SS8 3/1/3",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R11.1"
        },
        {
          "text": "The bank paid the supplier directly where possible and holds the supplier's sale papers",
          "ref": "SS8 3/1/4",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R11.2"
        },
        {
          "text": "There is a gap in time between the agent's purchase notice and the Murabaha sale",
          "ref": "SS8 3/1/5",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R11.3"
        }
      ]
    },
    {
      "id": "R12",
      "title": "No deferred Murabaha on gold, silver or currencies",
      "tier": "T2",
      "ss8": [
        "2/2/6"
      ],
      "uae": [],
      "status": "Planned. Not checked.",
      "officerChecks": [
        {
          "text": "The asset is not gold, silver or a currency sold on deferred payment",
          "ref": "SS8 2/2/6",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R12.1"
        }
      ]
    },
    {
      "id": "R13",
      "title": "Cost disclosure and composition",
      "tier": "T1",
      "ss8": [
        "4/3",
        "4/4",
        "4/5"
      ],
      "uae": [
        {
          "source": "CIV25",
          "ref": "Art 461(3) to 461(5)",
          "point": "The original price must be known. If the cost was overstated the buyer may deduct the excess. If it was hidden the buyer may cancel",
          "url": "https://uaelegislation.gov.ae/en/legislations/4011#item43256"
        }
      ],
      "status": "Planned. Not checked.",
      "officerChecks": [
        {
          "text": "The bank told the client if it bought on deferred terms, and listed the expenses in the cost",
          "ref": "SS8 4/3",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R13.1"
        },
        {
          "text": "The cost holds only direct expenses paid to third parties, not bank staff costs",
          "ref": "SS8 4/4",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R13.2"
        },
        {
          "text": "Any supplier discount, even after signing, was passed on to the client",
          "ref": "SS8 4/5",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R13.3"
        }
      ]
    },
    {
      "id": "R14",
      "title": "Instalment amounts and due dates fixed",
      "tier": "T1",
      "ss8": [
        "4/8"
      ],
      "uae": [
        {
          "source": "DL50",
          "ref": "Art 482(2)",
          "point": "Instalments need a specific sum and a specific payment term",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22572"
        },
        {
          "source": "REG1",
          "ref": "Art 21(3)",
          "point": "Same rule. Instalments need not be equal, and the contract does not split them between cost and profit",
          "url": "https://rulebook.centralbank.ae/ar/entiresection/7373#:~:text=%D8%A7%D9%84%D9%85%D8%A7%D8%AF%D8%A9%20%2821%29%20%D8%B9%D9%82%D8%AF%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D8%A8%D8%AD%D8%A9"
        }
      ],
      "status": "Planned. Not checked.",
      "officerChecks": [
        {
          "text": "Every instalment has a fixed amount and a due date",
          "ref": "Decree-Law 50/2022 Art 482(2)",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22572",
          "id": "R14.1"
        },
        {
          "text": "If cheques or notes are held as security, the contract says they are used only on their due dates",
          "ref": "SS8 5/3",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R14.2"
        }
      ]
    },
    {
      "id": "R15",
      "title": "Early settlement handled as CBUAE and AAOIFI require",
      "tier": "T1",
      "ss8": [
        "5/9"
      ],
      "uae": [
        {
          "source": "HSA76",
          "ref": "Clauses a to d",
          "point": "CBUAE may limit what the bank keeps on early settlement. The bank must follow the limit and disclose it, outside the contract terms",
          "url": "https://www.centralbank.ae/media/sb1jxlp3/the-higher-shari-ah-authority-resolution-no-76-3-2019.pdf"
        }
      ],
      "status": "Planned. Not checked.",
      "officerChecks": [
        {
          "text": "The contract does not promise a discount for early payment",
          "ref": "SS8 5/9",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R15.1"
        },
        {
          "text": "The CBUAE early settlement limits are followed and shown to the client",
          "ref": "HSA 76/3/2019",
          "url": "https://www.centralbank.ae/media/sb1jxlp3/the-higher-shari-ah-authority-resolution-no-76-3-2019.pdf",
          "id": "R15.2"
        }
      ]
    },
    {
      "id": "R16",
      "title": "Ownership and risk pass at the right time",
      "tier": "T1",
      "ss8": [
        "2/5/2",
        "3/2/6",
        "5/4"
      ],
      "uae": [
        {
          "source": "DL50",
          "ref": "Art 476",
          "point": "In an instalment sale made for finance, ownership passes when the contract is signed. A term that keeps it with the seller until payment is void",
          "url": "https://uaelegislation.gov.ae/en/legislations/1610#item22566"
        }
      ],
      "status": "Planned. Not checked.",
      "officerChecks": [
        {
          "text": "The contract does not keep ownership with the bank until the price is paid",
          "ref": "SS8 5/4",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R16.1"
        },
        {
          "text": "The client is not made liable for shipping or storage loss before the sale",
          "ref": "SS8 2/5/2",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R16.2"
        },
        {
          "text": "The bank insured the asset at its own cost while it owned it",
          "ref": "SS8 3/2/6",
          "url": "https://aaoifi.com/announcement/draft-english-translation-of-aaoifi-shariah-standards-1-61/?lang=en",
          "id": "R16.3"
        }
      ]
    }
  ],
  "facts": [
    {
      "id": "dealRef",
      "type": "string"
    },
    {
      "id": "customerName",
      "type": "string"
    },
    {
      "id": "supplierName",
      "type": "string"
    },
    {
      "id": "assetDescription",
      "type": "string"
    },
    {
      "id": "promiseDate",
      "type": "date"
    },
    {
      "id": "promiseType",
      "type": "enum",
      "values": [
        "unilateral",
        "bilateral",
        "none",
        "unknown"
      ]
    },
    {
      "id": "promiseBinding",
      "type": "enum",
      "values": [
        "binding",
        "non-binding",
        "unknown"
      ]
    },
    {
      "id": "bilateralHasCancelOption",
      "type": "bool"
    },
    {
      "id": "promiseEssentialTerms",
      "type": "string"
    },
    {
      "id": "saleContractSeparate",
      "type": "bool"
    },
    {
      "id": "saleAutomaticOnPossession",
      "type": "bool"
    },
    {
      "id": "clientSupplierPriorContract",
      "type": "enum",
      "values": [
        "none",
        "existed",
        "live",
        "unknown"
      ]
    },
    {
      "id": "clientAcceptedSupplierOffer",
      "type": "bool"
    },
    {
      "id": "supplierRelationToClient",
      "type": "enum",
      "values": [
        "none",
        "blood-or-marital",
        "affiliate",
        "unknown"
      ]
    },
    {
      "id": "supplierClientOwnershipPct",
      "type": "number"
    },
    {
      "id": "boughtFromClientOrAgent",
      "type": "bool"
    },
    {
      "id": "bankPurchaseDate",
      "type": "date"
    },
    {
      "id": "possessionDate",
      "type": "date"
    },
    {
      "id": "possessionType",
      "type": "enum",
      "values": [
        "actual",
        "constructive",
        "none",
        "unknown"
      ]
    },
    {
      "id": "possessionEvidence",
      "type": "string"
    },
    {
      "id": "saleDate",
      "type": "date"
    },
    {
      "id": "costPrice",
      "type": "number"
    },
    {
      "id": "profitAmount",
      "type": "number"
    },
    {
      "id": "salePrice",
      "type": "number"
    },
    {
      "id": "currency",
      "type": "string"
    },
    {
      "id": "indexLinkedAtSale",
      "type": "bool"
    },
    {
      "id": "indexMentionedAtPromiseOnly",
      "type": "bool"
    },
    {
      "id": "profitDisclosedSeparately",
      "type": "bool"
    },
    {
      "id": "breachCompensationBasis",
      "type": "enum",
      "values": [
        "actual-damage",
        "includes-lost-profit",
        "percentage",
        "fixed-amount",
        "penalty",
        "none",
        "unknown"
      ]
    },
    {
      "id": "commitmentFee",
      "type": "number"
    },
    {
      "id": "facilityFee",
      "type": "number"
    },
    {
      "id": "securityDeposit",
      "type": "number"
    },
    {
      "id": "securityDepositRefundable",
      "type": "bool"
    },
    {
      "id": "earnestMoneyAtPromise",
      "type": "number"
    },
    {
      "id": "feasibilityFeeRequestedByClient",
      "type": "bool"
    },
    {
      "id": "documentCostSplit",
      "type": "enum",
      "values": [
        "shared-proportionate",
        "all-on-client",
        "all-on-bank",
        "unknown"
      ]
    },
    {
      "id": "latePaymentTerm",
      "type": "enum",
      "values": [
        "none",
        "added-to-debt",
        "bank-income",
        "charity-undertaking",
        "unknown"
      ]
    },
    {
      "id": "charityDestinationStated",
      "type": "bool"
    },
    {
      "id": "rescheduleFee",
      "type": "bool"
    },
    {
      "id": "clientSoldItemToBankThenRepurchased",
      "type": "bool"
    },
    {
      "id": "renewalOrRefinanceOfSameItem",
      "type": "bool"
    }
  ],
  "extractionContract": {
    "perFact": {
      "value": "typed value or null",
      "quote": "verbatim text from the document",
      "locator": "page or sheet and paragraph or cell",
      "confidence": "0 to 1",
      "state": "found | missing | ambiguous",
      "confirmedBy": "officer name or null"
    },
    "quoteCheck": "The quote must appear in the extracted document text after whitespace normalisation. If not, state becomes missing and the value is dropped.",
    "modelRole": "Return only the fact records. Never return a flag, a verdict or a recommendation."
  },
  "clauses": {
    "2/2/1": "If the client already accepted the seller's offer, the item is the client's. The bank cannot then sell it by Murabaha",
    "2/2/2": "An earlier client-supplier deal must be ended by both sides for real. It cannot be passed on to the bank",
    "2/2/3": "The bank must buy from a real third party. Not the client, the client's agent, or a company the client owns more than half of",
    "2/2/4": "Where supplier and client are family, the bank checks the deal is genuine before the Murabaha",
    "2/2/6": "No deferred Murabaha on gold, silver or currency, and no second Murabaha on the same goods",
    "2/3/1": "The promise cannot bind both the bank and the client",
    "2/3/2": "A promise is not essential. The deal can go ahead without one",
    "2/3/3": "A promise from both sides is allowed only if one or both can opt out",
    "2/4/1": "The bank cannot take a commitment fee",
    "2/4/2": "The bank cannot take a fee for granting a facility",
    "2/4/3": "Document costs are shared unless agreed otherwise, and must match the real work",
    "2/4/5": "A study fee is allowed if the client asked for the study, agreed to pay from the start and can have it",
    "2/5/2": "Loss or damage in transport or storage stays with the owner. It cannot be moved to the client",
    "2/5/3": "A security deposit may be taken only with a binding promise. It is not a down payment",
    "2/5/4": "If the client breaks the promise, the bank takes only its actual loss from the deposit, never lost opportunity",
    "2/5/5": "Once the sale is signed the deposit goes back to the client, or comes off the price by agreement",
    "2/5/6": "A down payment (urbun) may be taken at the sale, not at the promise",
    "3/1/1": "The bank must own the goods and hold them, in fact or in law, before it signs the Murabaha",
    "3/1/3": "The bank should buy for itself. The client acts as buying agent only in real need",
    "3/1/4": "If the client is the agent, the bank pays the seller itself where possible and gets the seller's sale documents",
    "3/1/5": "The client's role as agent and as buyer must be kept apart, with a time gap and separate notices",
    "3/1/6": "Purchase papers are in the bank's name, unless the client was its agent",
    "3/2/1": "The bank must take possession, in fact or in law, before the sale",
    "3/2/2": "Possession matters because the bank carries the risk of loss. The point where risk passes must be clear",
    "3/2/3": "What counts as possession depends on the goods and custom. Release counts only with real power to deal with them",
    "3/2/4": "A bill of lading or warehouse certificate counts as possession for goods bought abroad or held in store",
    "3/2/6": "The bank insures the goods at its own cost while it owns them, and may add that cost to the price",
    "4/1": "The sale does not happen by itself when the bank gets the goods, and the client cannot be forced to sign",
    "4/2": "For a broken binding promise the bank may claim its actual loss: its cost less the resale price",
    "4/3": "The bank discloses a deferred purchase and the expenses it adds to cost",
    "4/4": "Only direct expenses paid to outside parties go into cost, not staff work",
    "4/5": "A supplier discount on the goods, even after signing, reduces the client's price",
    "4/6": "Price and profit are fixed and known at signing. An index may guide the promise stage only",
    "4/7": "The profit must be shown, as a sum or a percentage of cost. A total price alone is not enough",
    "4/8": "The price may be paid in instalments, but nothing is added for more time or for delay",
    "5/4": "Ownership cannot be held back until the price is paid. Only registration may be delayed, as security",
    "5/6": "A client may undertake to give to charity on late payment. The bank must not benefit",
    "5/7": "Debt cannot be rescheduled for a higher amount",
    "5/8": "A client who delays owes only the debt itself",
    "5/9": "A discount for early payment is allowed only if the contract does not promise it"
  }
};
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RULEPACK;
  }
  if (typeof window !== 'undefined') {
    window.RULEPACK = RULEPACK;
  } else if (root && typeof root === 'object') {
    root.RULEPACK = RULEPACK;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
