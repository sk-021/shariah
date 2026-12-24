(function (root) {
  'use strict';

  var FACTLABELS = {
    dealRef: {
      label: 'Deal reference',
      help: 'Short internal reference code for this deal.',
      type: 'string',
      group: 'Deal basics'
    },
    customerName: {
      label: 'Customer name',
      help: 'Name of the buyer requesting the Murabaha.',
      type: 'string',
      group: 'Deal basics'
    },
    supplierName: {
      label: 'Supplier name',
      help: 'Name of the seller supplying the asset to the bank.',
      type: 'string',
      group: 'Deal basics'
    },
    assetDescription: {
      label: 'Asset description',
      help: 'Plain description of the goods or equipment being bought.',
      type: 'string',
      group: 'Deal basics'
    },
    currency: {
      label: 'Currency',
      help: 'Three-letter currency code for the deal amounts.',
      type: 'string',
      group: 'Deal basics'
    },
    promiseDate: {
      label: 'Promise date',
      help: 'Date the customer gave the purchase promise (YYYY-MM-DD).',
      type: 'date',
      group: 'R4 & R5: Promise and separation'
    },
    promiseType: {
      label: 'Promise type',
      help: 'Whether the promise is one-sided, two-sided, absent, or unclear.',
      type: 'enum',
      options: ['unilateral', 'bilateral', 'none', 'unknown'],
      group: 'R4 & R5: Promise and separation'
    },
    promiseBinding: {
      label: 'Promise binding status',
      help: 'Whether the purchase promise binds the customer or not.',
      type: 'enum',
      options: ['binding', 'non-binding', 'unknown'],
      group: 'R4 & R5: Promise and separation'
    },
    bilateralHasCancelOption: {
      label: 'Bilateral cancel option',
      help: 'Whether a two-sided promise lets either side cancel.',
      type: 'bool',
      group: 'R4 & R5: Promise and separation'
    },
    promiseEssentialTerms: {
      label: 'Essential terms in promise',
      help: 'Key sale details stated in the promise, such as asset, cost, and profit.',
      type: 'string',
      group: 'R4 & R5: Promise and separation'
    },
    saleContractSeparate: {
      label: 'Separate sale contract',
      help: 'Whether the sale is signed as its own contract after the promise.',
      type: 'bool',
      group: 'R4 & R5: Promise and separation'
    },
    saleAutomaticOnPossession: {
      label: 'Sale automatic on possession',
      help: 'Whether ownership passes automatically with no new offer and acceptance.',
      type: 'bool',
      group: 'R4 & R5: Promise and separation'
    },
    clientSupplierPriorContract: {
      label: 'Prior client-supplier contract',
      help: 'Whether the customer already had a sale contract with the supplier.',
      type: 'enum',
      options: ['none', 'existed', 'live', 'unknown'],
      group: 'R3: Prior contract with supplier'
    },
    clientAcceptedSupplierOffer: {
      label: 'Client accepted supplier offer',
      help: 'Whether the customer accepted a direct offer from the supplier before bank purchase.',
      type: 'bool',
      group: 'R3: Prior contract with supplier'
    },
    supplierRelationToClient: {
      label: 'Supplier relation to client',
      help: 'Any family or group link between supplier and customer.',
      type: 'enum',
      options: ['none', 'blood-or-marital', 'affiliate', 'unknown'],
      group: 'R10: Supplier independence'
    },
    supplierClientOwnershipPct: {
      label: 'Client ownership in supplier (%)',
      help: 'Percentage of the supplier owned by the customer.',
      type: 'number',
      group: 'R10: Supplier independence'
    },
    boughtFromClientOrAgent: {
      label: 'Bought from client or agent',
      help: 'Whether the bank purchased the asset from the customer or its agent.',
      type: 'bool',
      group: 'R10: Supplier independence'
    },
    bankPurchaseDate: {
      label: 'Bank purchase date',
      help: 'Date the bank bought the asset from the supplier (YYYY-MM-DD).',
      type: 'date',
      group: 'R1: Ownership and possession'
    },
    possessionDate: {
      label: 'Possession date',
      help: 'Date the bank took physical or constructive possession (YYYY-MM-DD).',
      type: 'date',
      group: 'R1: Ownership and possession'
    },
    possessionType: {
      label: 'Possession type',
      help: 'Actual physical control, document-based control, none, or unknown.',
      type: 'enum',
      options: ['actual', 'constructive', 'none', 'unknown'],
      group: 'R1: Ownership and possession'
    },
    possessionEvidence: {
      label: 'Possession evidence',
      help: 'Reference to the bill of lading, warehouse receipt, or inspection report.',
      type: 'string',
      group: 'R1: Ownership and possession'
    },
    saleDate: {
      label: 'Sale date',
      help: 'Date the bank sold the asset to the customer (YYYY-MM-DD).',
      type: 'date',
      group: 'R1: Ownership and possession'
    },
    costPrice: {
      label: 'Cost price',
      help: 'Amount the bank paid for the asset.',
      type: 'number',
      isMoney: true,
      group: 'R2: Price and profit'
    },
    profitAmount: {
      label: 'Profit amount',
      help: 'Fixed mark-up agreed on top of the cost price.',
      type: 'number',
      isMoney: true,
      group: 'R2: Price and profit'
    },
    salePrice: {
      label: 'Sale price',
      help: 'Total price payable by the customer (cost plus profit).',
      type: 'number',
      isMoney: true,
      group: 'R2: Price and profit'
    },
    indexLinkedAtSale: {
      label: 'Index linked at sale',
      help: 'Whether the sale price or profit floats with an index at signing.',
      type: 'bool',
      group: 'R2: Price and profit'
    },
    indexMentionedAtPromiseOnly: {
      label: 'Index mentioned at promise only',
      help: 'Whether a benchmark is mentioned only at the promise stage.',
      type: 'bool',
      group: 'R2: Price and profit'
    },
    profitDisclosedSeparately: {
      label: 'Profit disclosed separately',
      help: 'Whether cost price and profit amount are shown separately at sale.',
      type: 'bool',
      group: 'R2: Price and profit'
    },
    breachCompensationBasis: {
      label: 'Breach compensation basis',
      help: 'How any breach compensation is calculated if the customer walks away.',
      type: 'enum',
      options: ['actual-damage', 'includes-lost-profit', 'percentage', 'fixed-amount', 'penalty', 'none', 'unknown'],
      group: 'R6: Breach compensation'
    },
    commitmentFee: {
      label: 'Commitment fee',
      help: 'Fee charged just for committing funds at the promise stage.',
      type: 'number',
      isMoney: true,
      group: 'R7: Fees and deposits'
    },
    facilityFee: {
      label: 'Facility fee',
      help: 'Fee charged to open or reserve the facility.',
      type: 'number',
      isMoney: true,
      group: 'R7: Fees and deposits'
    },
    securityDeposit: {
      label: 'Security deposit',
      help: 'Refundable deposit held against actual damage on breach.',
      type: 'number',
      isMoney: true,
      group: 'R7: Fees and deposits'
    },
    securityDepositRefundable: {
      label: 'Security deposit refundable',
      help: 'Whether any unused deposit is returned to the customer.',
      type: 'bool',
      group: 'R7: Fees and deposits'
    },
    earnestMoneyAtPromise: {
      label: 'Earnest money at promise',
      help: 'Non-refundable down payment taken before the sale contract.',
      type: 'number',
      isMoney: true,
      group: 'R7: Fees and deposits'
    },
    feasibilityFeeRequestedByClient: {
      label: 'Feasibility fee requested by client',
      help: 'Whether a study fee was for work the customer specifically asked for.',
      type: 'bool',
      group: 'R7: Fees and deposits'
    },
    documentCostSplit: {
      label: 'Document cost split',
      help: 'How contract preparation costs are shared between bank and customer.',
      type: 'enum',
      options: ['shared-proportionate', 'all-on-client', 'all-on-bank', 'unknown'],
      group: 'R7: Fees and deposits'
    },
    latePaymentTerm: {
      label: 'Late payment term',
      help: 'What happens to late payment amounts under the contract.',
      type: 'enum',
      options: ['none', 'added-to-debt', 'bank-income', 'charity-undertaking', 'unknown'],
      group: 'R8: Late payment and rescheduling'
    },
    charityDestinationStated: {
      label: 'Charity destination stated',
      help: 'Whether the specific charity recipient is named in the contract.',
      type: 'bool',
      group: 'R8: Late payment and rescheduling'
    },
    rescheduleFee: {
      label: 'Rescheduling fee',
      help: 'Whether a fee is charged to reschedule instalments.',
      type: 'bool',
      group: 'R8: Late payment and rescheduling'
    },
    clientSoldItemToBankThenRepurchased: {
      label: 'Sell-back to client',
      help: 'Whether the customer sold the same item to the bank and bought it back.',
      type: 'bool',
      group: 'R9: Sell-back and refinance'
    },
    renewalOrRefinanceOfSameItem: {
      label: 'Refinance of same item',
      help: 'Whether this deal renews or refinances the same asset.',
      type: 'bool',
      group: 'R9: Sell-back and refinance'
    }
  };

  // Display labels for every enum value carried by engine/rulepack.js facts.
  // The raw value stays in state and in the JSON export; only the screen shows these.
  var ENUM_LABELS = {
    unilateral: 'Unilateral only',
    bilateral: 'Bilateral (two sides)',
    none: 'None',
    unknown: 'Not stated',
    binding: 'Binding',
    'non-binding': 'Non-binding',
    existed: 'Existed, now ended',
    live: 'Live at purchase',
    'blood-or-marital': 'Blood or marital relation',
    affiliate: 'Affiliate or group company',
    actual: 'Actual possession',
    constructive: 'Constructive possession',
    'actual-damage': 'Actual damage only',
    'includes-lost-profit': 'Includes lost profit',
    percentage: 'Percentage of amount',
    'fixed-amount': 'Fixed amount',
    penalty: 'Penalty',
    'shared-proportionate': 'Shared proportionately',
    'all-on-client': 'All on client',
    'all-on-bank': 'All on bank',
    'added-to-debt': 'Added to debt',
    'bank-income': 'Bank income',
    'charity-undertaking': 'Charity undertaking'
  };

  function enumLabel(value) {
    if (value === null || value === undefined) return '';
    var raw = String(value);
    if (Object.prototype.hasOwnProperty.call(ENUM_LABELS, raw)) return ENUM_LABELS[raw];
    return raw.replace(/-/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FACTLABELS;
    module.exports.enumLabels = ENUM_LABELS;
    module.exports.enumLabel = enumLabel;
  }
  if (typeof window !== 'undefined') {
    window.FACTLABELS = FACTLABELS;
    window.ENUM_LABELS = ENUM_LABELS;
    window.enumLabel = enumLabel;
  } else if (root && typeof root === 'object') {
    root.FACTLABELS = FACTLABELS;
    root.ENUM_LABELS = ENUM_LABELS;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
