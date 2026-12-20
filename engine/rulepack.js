// Generated from docs/rulepack-v1.json by engine/build-rulepack.js.
// Do not edit by hand.
(function (root) {
  'use strict';
  var RULEPACK = {
  "version": "v1-draft",
  "purpose": "Single source of truth for rules, sources and the facts the document reader must find. The reader never decides outcomes. Code applies these rules.",
  "tiers": {
    "T1": "Official CBUAE Regulation No. 1/2026 text. NOT OBTAINED.",
    "T2": "AAOIFI Shari'ah Standard No. 8 (Murabahah). Copy used: PKIC PDF, which is Pakistan-annotated. Ignore every 'Amendment' or 'Clarification' note in it. Verify the current AAOIFI edition.",
    "T3": "Law firm and article summaries (secondary).",
    "T4": "Builder inference. Never produces a red flag."
  },
  "flagPolicy": {
    "red": "Allowed only when rule tier is T1 or T2 AND all facts the red condition needs are confirmed (found with a verified quote, or confirmed by the scholar).",
    "green": "All facts needed are confirmed and the green condition holds.",
    "amber": "Facts conflict, wording is ambiguous, tier is T3 or T4, or the rule has a known scholarly difference. Label: Needs scholar.",
    "grey": "A needed fact is missing. Label: Missing evidence. Show what the reader did read.",
    "labels": {
      "green": "[✓] Met",
      "red": "[!] Issue found",
      "amber": "[~] Needs scholar",
      "grey": "[?] Missing evidence"
    }
  },
  "copyrightNote": "Do not embed verbatim SS8 text in the product. Show clause numbers and our own paraphrase only.",
  "rules": [
    {
      "id": "R1",
      "title": "Own and possess before sale",
      "tier": "T2",
      "ss8": [
        "3/1/1",
        "3/2/1",
        "3/2/3",
        "3/2/4"
      ],
      "cbuaeReported": "Arts 21(1), 1(p), 6(6)",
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
        "possessionType is constructive and possessionEvidence is missing or unclear"
      ],
      "notes": "Constructive possession examples in SS8: bill of lading, warehouse certificate, supplier giving control of item or its documents."
    },
    {
      "id": "R2",
      "title": "Price and profit fixed and known at sale",
      "tier": "T2",
      "ss8": [
        "4/6",
        "4/7",
        "4/3"
      ],
      "cbuaeReported": "Arts 21(1), 21(2)",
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
        "profit not fixed at signing",
        "salePrice differs from costPrice + profitAmount by more than rounding"
      ],
      "green": [
        "costPrice, profitAmount, salePrice all present and consistent",
        "profitDisclosedSeparately is true",
        "no index at sale"
      ],
      "amber": [
        "zero or negative amounts",
        "index mentioned only at promise stage (SS8 4/6 allows a comfort indicator at promise stage)",
        "profitDisclosedSeparately unknown"
      ],
      "notes": "Existing engine behaviour kept: zero or negative amounts give amber."
    },
    {
      "id": "R3",
      "title": "No prior client-supplier sale contract",
      "tier": "T2",
      "ss8": [
        "2/2/1",
        "2/2/2"
      ],
      "cbuaeReported": "Arts 21(6), 21(7)",
      "facts": [
        "clientSupplierPriorContract",
        "clientAcceptedSupplierOffer"
      ],
      "red": [
        "clientSupplierPriorContract is existed or live",
        "client accepted a supplier offer addressed to the client before bank purchase",
        "a client-supplier contract was assigned to the bank"
      ],
      "green": [
        "clientSupplierPriorContract is none and no acceptance of supplier offer by client"
      ],
      "amber": [
        "unknown"
      ],
      "notes": "SS8 2/2/2 clarifies 'prior contractual relationship' means prior sale contract."
    },
    {
      "id": "R10",
      "title": "Supplier is an independent third party",
      "tier": "T2",
      "ss8": [
        "2/2/3",
        "2/2/4"
      ],
      "cbuaeReported": "not mapped",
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
        "blood or marital relation, or minority ownership or affiliation: bank must show the sale is not fictitious"
      ],
      "notes": "New in v1. Existing form field boughtFromClientOrAffiliate maps here."
    },
    {
      "id": "R4",
      "title": "Promise is separate from the sale and not bilateral-binding",
      "tier": "T2",
      "ss8": [
        "2/3/1",
        "2/3/3",
        "4/1"
      ],
      "cbuaeReported": "Arts 7(1), 7(2)",
      "facts": [
        "promiseType",
        "bilateralHasCancelOption",
        "saleContractSeparate",
        "saleAutomaticOnPossession"
      ],
      "red": [
        "promiseType is bilateral binding and bilateralHasCancelOption is false",
        "saleAutomaticOnPossession is true",
        "saleContractSeparate is false"
      ],
      "green": [
        "promiseType is unilateral and saleContractSeparate is true"
      ],
      "amber": [
        "promiseType unknown",
        "bilateral with cancel option (permitted, flag for review)"
      ],
      "notes": "The PKIC copy says a bilateral promise is allowed in Pakistan. Ignore that note."
    },
    {
      "id": "R5",
      "title": "Essential terms of the sale stated in the promise",
      "tier": "T3",
      "ss8": [
        "2/1/3 (form only)",
        "2/3/4 (revisions by mutual consent)"
      ],
      "cbuaeReported": "Art 7(4)",
      "facts": [
        "promiseEssentialTerms"
      ],
      "red": [],
      "green": [
        "promiseEssentialTerms present"
      ],
      "amber": [
        "terms present but incomplete or ambiguous"
      ],
      "notes": "SS8 does not set a list of essential terms. Never red until official text is checked."
    },
    {
      "id": "R6",
      "title": "Breach compensation covers actual damage only",
      "tier": "T2",
      "ss8": [
        "4/2",
        "2/5/4"
      ],
      "cbuaeReported": "Arts 8, 1(f)",
      "facts": [
        "breachCompensationBasis",
        "promiseBinding"
      ],
      "red": [
        "basis includes lost profit or mark-up",
        "basis is percentage of price, fixed pre-set amount or penalty"
      ],
      "green": [
        "basis is actual damage, meaning cost price minus third-party resale price",
        "or promise is non-binding and no compensation clause exists"
      ],
      "amber": [
        "wording unclear",
        "unknown"
      ],
      "notes": "Actual damage excludes the bank's lost mark-up (SS8 2/5/4)."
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
      "cbuaeReported": "Art 9",
      "facts": [
        "commitmentFee",
        "facilityFee",
        "securityDeposit",
        "securityDepositRefundable",
        "earnestMoneyAtPromise",
        "feasibilityFeeRequestedByClient",
        "documentCostSplit"
      ],
      "red": [
        "commitment fee or facility fee charged",
        "earnest money (urbun) taken at promise stage",
        "security deposit kept by the bank as such on breach beyond actual damage"
      ],
      "green": [
        "no fee",
        "refundable security deposit (hamish jiddiyyah) held against actual damage",
        "feasibility study fee requested by the client",
        "document costs split and proportionate"
      ],
      "amber": [
        "fee named ambiguously",
        "document costs fully on client, proportion unclear",
        "security deposit exists but promise binding status unknown"
      ],
      "notes": "A security deposit is permitted only with a binding promise. This rule must not flag a legitimate deposit as a fee."
    },
    {
      "id": "R8",
      "title": "Late payment and rescheduling do not increase the debt",
      "tier": "T2",
      "ss8": [
        "4/8",
        "5/6",
        "5/7",
        "5/8",
        "5/1",
        "5/9"
      ],
      "cbuaeReported": "Arts 6(1), 6(2)",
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
        "charity undertaking where the Shari'ah board confirms the destination is charity and not the bank"
      ],
      "amber": [
        "charity undertaking with destination not stated",
        "early settlement discount written into the contract (SS8 5/9 allows it only if not agreed in the contract)"
      ],
      "notes": "Acceleration of instalments after notice is permitted (5/1)."
    },
    {
      "id": "R9",
      "title": "No sell-back to the client and no refinance of the same item",
      "tier": "T2",
      "ss8": [
        "2/2/3",
        "2/2/8"
      ],
      "cbuaeReported": "Art 20(3), article mapping UNVERIFIED",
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
      "notes": "The Shari'ah basis is in SS8 (inah). The CBUAE article number is not verified. Show the SS8 clause, not the article."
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
      "status": "PLANNED. Not implemented for 24 Dec. Show as listed, not checked."
    },
    {
      "id": "R12",
      "title": "No deferred Murabaha on gold, silver or currencies",
      "tier": "T2",
      "ss8": [
        "2/2/6"
      ],
      "status": "PLANNED. Not implemented for 24 Dec. Show as listed, not checked."
    },
    {
      "id": "R13",
      "title": "Cost disclosure and composition",
      "tier": "T2",
      "ss8": [
        "4/3",
        "4/4",
        "4/5"
      ],
      "status": "PLANNED. Not implemented for 24 Dec. Show as listed, not checked."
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
      "confirmedBy": "scholar name or null"
    },
    "quoteCheck": "The quote must appear in the extracted document text after whitespace normalisation. If not, state becomes missing and the value is dropped.",
    "modelRole": "Return only the fact records. Never return a flag, a verdict or a recommendation."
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
