// Generated from engine/samples.json by engine/build-samples.js.
// Do not edit by hand.
(function (root) {
  'use strict';
  var SAMPLES = {
  "clean": {
    "dealRef": {
      "value": "SYN-2026-001",
      "quote": "Deal Reference: SYN-2026-001",
      "locator": "p.1 header",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "customerName": {
      "value": "Qamar Horizon Trading LLC",
      "quote": "Customer: Qamar Horizon Trading LLC",
      "locator": "p.1 s.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "supplierName": {
      "value": "Northbridge Industrial Equipment Ltd",
      "quote": "Supplier: Northbridge Industrial Equipment Ltd",
      "locator": "p.1 s.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "assetDescription": {
      "value": "Two CNC milling machines, model NB-420",
      "quote": "Two CNC milling machines, model NB-420",
      "locator": "p.1 s.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "promiseDate": {
      "value": "2026-09-01",
      "quote": "Promise dated 2026-09-01",
      "locator": "p.1 s.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "promiseType": {
      "value": "unilateral",
      "quote": "The Customer gives a unilateral promise to purchase the Asset.",
      "locator": "p.1 s.3.1",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "promiseBinding": {
      "value": "binding",
      "quote": "This unilateral promise is binding on the Customer.",
      "locator": "p.1 s.3.2",
      "confidence": 0.96,
      "state": "found",
      "confirmedBy": null
    },
    "bilateralHasCancelOption": {
      "value": false,
      "quote": "Not a bilateral promise.",
      "locator": "p.1 s.3.1",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "promiseEssentialTerms": {
      "value": "Asset NB-420, cost AED 500,000, mark-up AED 50,000, 12 monthly instalments",
      "quote": "Essential terms: two NB-420 units, cost AED 500,000, profit AED 50,000, 12 monthly instalments.",
      "locator": "p.2 s.3.3",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "saleContractSeparate": {
      "value": true,
      "quote": "The Murabaha Sale Contract shall be executed separately after the Bank takes possession.",
      "locator": "p.2 s.4.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "saleAutomaticOnPossession": {
      "value": false,
      "quote": "Sale does not occur automatically upon possession; both parties must sign an offer and acceptance.",
      "locator": "p.2 s.4.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "clientSupplierPriorContract": {
      "value": "none",
      "quote": "The Customer confirms it has no prior sale contract with the Supplier for the Asset.",
      "locator": "p.2 s.5.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "clientAcceptedSupplierOffer": {
      "value": false,
      "quote": "The Customer has not accepted any offer addressed by the Supplier to the Customer.",
      "locator": "p.2 s.5.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "supplierRelationToClient": {
      "value": "none",
      "quote": "The Supplier is an independent third party with no family or corporate affiliation to the Customer.",
      "locator": "p.2 s.5.3",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "supplierClientOwnershipPct": {
      "value": 0,
      "quote": "The Customer holds 0% ownership in the Supplier.",
      "locator": "p.2 s.5.3",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "boughtFromClientOrAgent": {
      "value": false,
      "quote": "The Bank does not buy the Asset from the Customer or any agent of the Customer.",
      "locator": "p.2 s.5.4",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "bankPurchaseDate": {
      "value": "2026-09-10",
      "quote": "Bank purchase order executed on 2026-09-10.",
      "locator": "p.3 s.6.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "possessionDate": {
      "value": "2026-09-14",
      "quote": "Bank received bill of lading transfer on 2026-09-14.",
      "locator": "p.3 s.6.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "possessionType": {
      "value": "constructive",
      "quote": "Constructive possession established via endorsed bill of lading.",
      "locator": "p.3 s.6.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "possessionEvidence": {
      "value": "Bill of lading BOL-88412",
      "quote": "Endorsed Bill of Lading BOL-88412 attached as Schedule B.",
      "locator": "p.3 s.6.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "saleDate": {
      "value": "2026-09-16",
      "quote": "Murabaha Sale Contract executed on 2026-09-16.",
      "locator": "p.3 s.6.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "costPrice": {
      "value": 500000,
      "quote": "Cost price: AED 500,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "profitAmount": {
      "value": 50000,
      "quote": "Fixed profit amount: AED 50,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "salePrice": {
      "value": 550000,
      "quote": "Total Murabaha sale price: AED 550,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "currency": {
      "value": "AED",
      "quote": "All amounts are denominated in AED.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "indexLinkedAtSale": {
      "value": false,
      "quote": "The sale price is fixed and not linked to any benchmark or index at sale.",
      "locator": "p.4 s.7.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "indexMentionedAtPromiseOnly": {
      "value": false,
      "quote": "No benchmark index is referenced in the promise.",
      "locator": "p.4 s.7.2",
      "confidence": 0.96,
      "state": "found",
      "confirmedBy": null
    },
    "profitDisclosedSeparately": {
      "value": true,
      "quote": "Cost price and profit amount are disclosed separately in the sale offer.",
      "locator": "p.4 s.7.3",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "breachCompensationBasis": {
      "value": "actual-damage",
      "quote": "If the Customer breaches the binding promise, compensation is limited to actual damage (cost minus third-party resale price).",
      "locator": "p.5 s.8.1",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "commitmentFee": {
      "value": 0,
      "quote": "No commitment fee is charged.",
      "locator": "p.5 s.9.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "facilityFee": {
      "value": 0,
      "quote": "No facility fee is charged.",
      "locator": "p.5 s.9.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "securityDeposit": {
      "value": 15000,
      "quote": "Customer places a security deposit (hamish jiddiyyah) of AED 15,000.",
      "locator": "p.5 s.9.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "securityDepositRefundable": {
      "value": true,
      "quote": "The security deposit is fully refundable except to the extent of actual damage.",
      "locator": "p.5 s.9.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "earnestMoneyAtPromise": {
      "value": 0,
      "quote": "No earnest money (urbun) is collected at the promise stage.",
      "locator": "p.5 s.9.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "feasibilityFeeRequestedByClient": {
      "value": false,
      "quote": "No feasibility study was requested by the Customer.",
      "locator": "p.5 s.9.4",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "documentCostSplit": {
      "value": "shared-proportionate",
      "quote": "Contract preparation costs are shared proportionately between Bank and Customer.",
      "locator": "p.5 s.9.5",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "latePaymentTerm": {
      "value": "charity-undertaking",
      "quote": "Customer undertakes to pay late payment amounts solely to charity.",
      "locator": "p.6 s.10.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "charityDestinationStated": {
      "value": true,
      "quote": "Amounts are directed to the Crescent Relief Foundation account specified in Schedule C.",
      "locator": "p.6 s.10.1",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "rescheduleFee": {
      "value": false,
      "quote": "No fee shall be charged for rescheduling instalments.",
      "locator": "p.6 s.10.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "clientSoldItemToBankThenRepurchased": {
      "value": false,
      "quote": "The Asset was never owned by or sold back to the Customer prior to this Murabaha.",
      "locator": "p.6 s.11.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "renewalOrRefinanceOfSameItem": {
      "value": false,
      "quote": "This facility is not a renewal or refinance of the same Asset.",
      "locator": "p.6 s.11.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    }
  },
  "r1Issue": {
    "dealRef": {
      "value": "SYN-2026-002",
      "quote": "Deal Reference: SYN-2026-002",
      "locator": "p.1 header",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "customerName": {
      "value": "Wadi Crest Packaging Co",
      "quote": "Customer: Wadi Crest Packaging Co",
      "locator": "p.1 s.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "supplierName": {
      "value": "Redwood Print Machinery Corp",
      "quote": "Supplier: Redwood Print Machinery Corp",
      "locator": "p.1 s.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "assetDescription": {
      "value": "Offset packaging press, model RP-900",
      "quote": "Offset packaging press, model RP-900",
      "locator": "p.1 s.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "promiseDate": {
      "value": "2026-09-02",
      "quote": "Promise dated 2026-09-02",
      "locator": "p.1 s.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "promiseType": {
      "value": "unilateral",
      "quote": "Unilateral promise to purchase by Customer.",
      "locator": "p.1 s.3.1",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "promiseBinding": {
      "value": "binding",
      "quote": "The promise is binding on the Customer.",
      "locator": "p.1 s.3.2",
      "confidence": 0.96,
      "state": "found",
      "confirmedBy": null
    },
    "bilateralHasCancelOption": {
      "value": false,
      "quote": "Not bilateral.",
      "locator": "p.1 s.3.1",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "promiseEssentialTerms": {
      "value": "Press RP-900, cost AED 300,000, profit AED 30,000, 6 monthly instalments",
      "quote": "Essential terms: RP-900 press, cost AED 300,000, profit AED 30,000, 6 monthly instalments.",
      "locator": "p.2 s.3.3",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "saleContractSeparate": {
      "value": true,
      "quote": "Sale contract executed as a separate document.",
      "locator": "p.2 s.4.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "saleAutomaticOnPossession": {
      "value": false,
      "quote": "Sale requires signed offer and acceptance.",
      "locator": "p.2 s.4.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "clientSupplierPriorContract": {
      "value": "none",
      "quote": "No prior sale contract exists between Customer and Supplier.",
      "locator": "p.2 s.5.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "clientAcceptedSupplierOffer": {
      "value": false,
      "quote": "Customer did not accept any supplier offer.",
      "locator": "p.2 s.5.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "supplierRelationToClient": {
      "value": "none",
      "quote": "Supplier is unrelated to Customer.",
      "locator": "p.2 s.5.3",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "supplierClientOwnershipPct": {
      "value": 0,
      "quote": "Customer owns 0% of Supplier.",
      "locator": "p.2 s.5.3",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "boughtFromClientOrAgent": {
      "value": false,
      "quote": "Asset not bought from Customer or Customer agent.",
      "locator": "p.2 s.5.4",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "bankPurchaseDate": {
      "value": "2026-09-10",
      "quote": "Bank purchased the press on 2026-09-10.",
      "locator": "p.3 s.6.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "possessionDate": {
      "value": "2026-09-18",
      "quote": "Warehouse receipt issued to Bank on 2026-09-18.",
      "locator": "p.3 s.6.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "possessionType": {
      "value": "constructive",
      "quote": "Constructive possession via warehouse receipt WR-3321.",
      "locator": "p.3 s.6.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "possessionEvidence": {
      "value": "Warehouse receipt WR-3321",
      "quote": "Warehouse receipt WR-3321 attached.",
      "locator": "p.3 s.6.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "saleDate": {
      "value": "2026-09-15",
      "quote": "Murabaha Sale Contract signed on 2026-09-15.",
      "locator": "p.3 s.6.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "costPrice": {
      "value": 300000,
      "quote": "Cost price: AED 300,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "profitAmount": {
      "value": 30000,
      "quote": "Profit amount: AED 30,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "salePrice": {
      "value": 330000,
      "quote": "Sale price: AED 330,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "currency": {
      "value": "AED",
      "quote": "Currency: AED.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "indexLinkedAtSale": {
      "value": false,
      "quote": "Not linked to any index at sale.",
      "locator": "p.4 s.7.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "indexMentionedAtPromiseOnly": {
      "value": false,
      "quote": "No index mentioned in promise.",
      "locator": "p.4 s.7.2",
      "confidence": 0.96,
      "state": "found",
      "confirmedBy": null
    },
    "profitDisclosedSeparately": {
      "value": true,
      "quote": "Profit disclosed separately from cost.",
      "locator": "p.4 s.7.3",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "breachCompensationBasis": {
      "value": "actual-damage",
      "quote": "Breach compensation limited to actual damage.",
      "locator": "p.5 s.8.1",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "commitmentFee": {
      "value": 0,
      "quote": "Commitment fee: AED 0.",
      "locator": "p.5 s.9.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "facilityFee": {
      "value": 0,
      "quote": "Facility fee: AED 0.",
      "locator": "p.5 s.9.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "securityDeposit": {
      "value": 0,
      "quote": "No security deposit required.",
      "locator": "p.5 s.9.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "securityDepositRefundable": {
      "value": false,
      "quote": "No deposit held.",
      "locator": "p.5 s.9.2",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "earnestMoneyAtPromise": {
      "value": 0,
      "quote": "No earnest money collected.",
      "locator": "p.5 s.9.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "feasibilityFeeRequestedByClient": {
      "value": false,
      "quote": "No feasibility fee.",
      "locator": "p.5 s.9.4",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "documentCostSplit": {
      "value": "shared-proportionate",
      "quote": "Document costs shared proportionately.",
      "locator": "p.5 s.9.5",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "latePaymentTerm": {
      "value": "none",
      "quote": "No late payment charge applies.",
      "locator": "p.6 s.10.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "charityDestinationStated": {
      "value": false,
      "quote": "No charity undertaking needed as no late charge applies.",
      "locator": "p.6 s.10.1",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "rescheduleFee": {
      "value": false,
      "quote": "No rescheduling fee.",
      "locator": "p.6 s.10.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "clientSoldItemToBankThenRepurchased": {
      "value": false,
      "quote": "No sell-back transaction.",
      "locator": "p.6 s.11.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "renewalOrRefinanceOfSameItem": {
      "value": false,
      "quote": "Not a refinance of the same item.",
      "locator": "p.6 s.11.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    }
  },
  "mixed": {
    "dealRef": {
      "value": "SYN-2026-003",
      "quote": "Deal Reference: SYN-2026-003",
      "locator": "p.1 header",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "customerName": {
      "value": "Harborline Cold Logistics LLC",
      "quote": "Customer: Harborline Cold Logistics LLC",
      "locator": "p.1 s.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "supplierName": {
      "value": "GlacierTech Units FZCO",
      "quote": "Supplier: GlacierTech Units FZCO",
      "locator": "p.1 s.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "assetDescription": {
      "value": "Refrigerated container units, lot GT-14",
      "quote": "Refrigerated container units, lot GT-14",
      "locator": "p.1 s.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "promiseDate": {
      "value": "2026-10-01",
      "quote": "Promise dated 2026-10-01",
      "locator": "p.1 s.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "promiseType": {
      "value": "unilateral",
      "quote": "Unilateral promise to purchase.",
      "locator": "p.1 s.3.1",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "promiseBinding": {
      "value": "unknown",
      "quote": "Binding nature of the promise is not specified clearly.",
      "locator": "p.1 s.3.2",
      "confidence": 0.72,
      "state": "found",
      "confirmedBy": null
    },
    "bilateralHasCancelOption": {
      "value": false,
      "quote": "Not bilateral.",
      "locator": "p.1 s.3.1",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "promiseEssentialTerms": {
      "value": "Lot GT-14 containers, cost AED 800,000, profit AED 80,000, 24 monthly instalments",
      "quote": "Essential terms: lot GT-14, cost AED 800,000, profit AED 80,000, 24 monthly instalments.",
      "locator": "p.2 s.3.3",
      "confidence": 0.94,
      "state": "found",
      "confirmedBy": null
    },
    "saleContractSeparate": {
      "value": true,
      "quote": "Sale executed under a separate Murabaha contract.",
      "locator": "p.2 s.4.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "saleAutomaticOnPossession": {
      "value": false,
      "quote": "No automatic sale upon possession.",
      "locator": "p.2 s.4.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "clientSupplierPriorContract": {
      "value": "none",
      "quote": "No prior sale contract with Supplier.",
      "locator": "p.2 s.5.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "clientAcceptedSupplierOffer": {
      "value": false,
      "quote": "Customer did not accept a supplier offer.",
      "locator": "p.2 s.5.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "supplierRelationToClient": {
      "value": "none",
      "quote": "No relation between Supplier and Customer.",
      "locator": "p.2 s.5.3",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "supplierClientOwnershipPct": {
      "value": 0,
      "quote": "0% ownership held by Customer.",
      "locator": "p.2 s.5.3",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "boughtFromClientOrAgent": {
      "value": false,
      "quote": "Not bought from Customer or Customer agent.",
      "locator": "p.2 s.5.4",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "bankPurchaseDate": {
      "value": "2026-10-05",
      "quote": "Bank purchased lot GT-14 on 2026-10-05.",
      "locator": "p.3 s.6.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "possessionDate": {
      "value": "2026-10-07",
      "quote": "Actual handover to Bank inspector on 2026-10-07.",
      "locator": "p.3 s.6.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "possessionType": {
      "value": "actual",
      "quote": "Actual physical possession completed on 2026-10-07.",
      "locator": "p.3 s.6.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "possessionEvidence": {
      "value": "Inspection report IR-501",
      "quote": "Signed inspection report IR-501.",
      "locator": "p.3 s.6.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "saleDate": {
      "value": "2026-10-09",
      "quote": "Sale contract executed on 2026-10-09.",
      "locator": "p.3 s.6.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "costPrice": {
      "value": 800000,
      "quote": "Cost price: AED 800,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "profitAmount": {
      "value": 80000,
      "quote": "Profit amount: AED 80,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "salePrice": {
      "value": 895000,
      "quote": "Total sale price payable: AED 895,000.",
      "locator": "p.4 s.7.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "currency": {
      "value": "AED",
      "quote": "All amounts in AED.",
      "locator": "p.4 s.7.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "indexLinkedAtSale": {
      "value": false,
      "quote": "Not linked to an index at sale.",
      "locator": "p.4 s.7.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "indexMentionedAtPromiseOnly": {
      "value": false,
      "quote": "No index mentioned at promise.",
      "locator": "p.4 s.7.2",
      "confidence": 0.96,
      "state": "found",
      "confirmedBy": null
    },
    "profitDisclosedSeparately": {
      "value": true,
      "quote": "Profit disclosed separately.",
      "locator": "p.4 s.7.3",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "breachCompensationBasis": {
      "value": "actual-damage",
      "quote": "Compensation for breach is actual damage only.",
      "locator": "p.5 s.8.1",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "commitmentFee": {
      "value": 0,
      "quote": "Commitment fee: AED 0.",
      "locator": "p.5 s.9.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "facilityFee": {
      "value": 0,
      "quote": "Facility fee: AED 0.",
      "locator": "p.5 s.9.1",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "securityDeposit": {
      "value": 20000,
      "quote": "Refundable security deposit of AED 20,000.",
      "locator": "p.5 s.9.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "securityDepositRefundable": {
      "value": true,
      "quote": "Security deposit is refundable after deducting actual damage.",
      "locator": "p.5 s.9.2",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "earnestMoneyAtPromise": {
      "value": 0,
      "quote": "Earnest money: AED 0.",
      "locator": "p.5 s.9.3",
      "confidence": 0.99,
      "state": "found",
      "confirmedBy": null
    },
    "feasibilityFeeRequestedByClient": {
      "value": false,
      "quote": "No feasibility fee.",
      "locator": "p.5 s.9.4",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "documentCostSplit": {
      "value": "shared-proportionate",
      "quote": "Document costs shared proportionately.",
      "locator": "p.5 s.9.5",
      "confidence": 0.97,
      "state": "found",
      "confirmedBy": null
    },
    "latePaymentTerm": {
      "value": "charity-undertaking",
      "quote": "Late payment amounts go to charity.",
      "locator": "p.6 s.10.1",
      "confidence": 0.96,
      "state": "found",
      "confirmedBy": null
    },
    "charityDestinationStated": {
      "value": false,
      "quote": "Specific charity recipient is not named in the contract.",
      "locator": "p.6 s.10.1",
      "confidence": 0.92,
      "state": "found",
      "confirmedBy": null
    },
    "rescheduleFee": {
      "value": false,
      "quote": "No rescheduling fee applies.",
      "locator": "p.6 s.10.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "clientSoldItemToBankThenRepurchased": {
      "value": false,
      "quote": "No sell-back to Customer.",
      "locator": "p.6 s.11.1",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    },
    "renewalOrRefinanceOfSameItem": {
      "value": false,
      "quote": "Not a refinance of the same asset.",
      "locator": "p.6 s.11.2",
      "confidence": 0.98,
      "state": "found",
      "confirmedBy": null
    }
  },
  "sparse": {
    "dealRef": {
      "value": "SYN-2026-004",
      "quote": "Term Sheet Ref: SYN-2026-004",
      "locator": "p.1 header",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "customerName": {
      "value": "Dune Peak Medical Supplies LLC",
      "quote": "Applicant: Dune Peak Medical Supplies LLC",
      "locator": "p.1 s.1",
      "confidence": 0.95,
      "state": "found",
      "confirmedBy": null
    },
    "assetDescription": {
      "value": "Diagnostic imaging accessories",
      "quote": "Diagnostic imaging accessories",
      "locator": "p.1 s.2",
      "confidence": 0.9,
      "state": "found",
      "confirmedBy": null
    },
    "currency": {
      "value": "AED",
      "quote": "Indicative amount in AED",
      "locator": "p.1 s.3",
      "confidence": 0.9,
      "state": "found",
      "confirmedBy": null
    },
    "bankPurchaseDate": {
      "value": null,
      "quote": "",
      "locator": "",
      "confidence": 0,
      "state": "missing",
      "confirmedBy": null
    },
    "possessionDate": {
      "value": null,
      "quote": "",
      "locator": "",
      "confidence": 0,
      "state": "missing",
      "confirmedBy": null
    },
    "saleDate": {
      "value": null,
      "quote": "",
      "locator": "",
      "confidence": 0,
      "state": "missing",
      "confirmedBy": null
    }
  }
};
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SAMPLES;
  }
  if (typeof window !== 'undefined') {
    window.SAMPLES = SAMPLES;
  } else if (root && typeof root === 'object') {
    root.SAMPLES = SAMPLES;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
