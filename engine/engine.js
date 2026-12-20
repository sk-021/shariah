(function (root) {
  'use strict';

  var DEFAULT_LABELS = {
    green: '[\u2713] Met',
    red: '[!] Issue found',
    amber: '[~] Needs scholar',
    grey: '[?] Missing evidence',
    planned: 'Planned. Not checked.'
  };

  function normalizeText(str) {
    return String(str).replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function verifyQuote(quote, documentText) {
    if (typeof quote !== 'string' || typeof documentText !== 'string') {
      return false;
    }
    var normQuote = normalizeText(quote);
    if (!normQuote) {
      return false;
    }
    var normDoc = normalizeText(documentText);
    if (!normDoc) {
      return false;
    }
    return normDoc.indexOf(normQuote) !== -1;
  }

  function hasConfirmedBy(entry) {
    if (!entry || typeof entry !== 'object') {
      return false;
    }
    var c = entry.confirmedBy;
    return c !== null && c !== undefined && String(c).trim() !== '';
  }

  function isAvailable(entry) {
    if (!entry || typeof entry !== 'object') {
      return false;
    }
    if (entry.value === null || entry.value === undefined) {
      return false;
    }
    return entry.state === 'found' || hasConfirmedBy(entry);
  }

  function isAmbiguous(entry) {
    if (!entry || typeof entry !== 'object') {
      return false;
    }
    return entry.state === 'ambiguous' && !hasConfirmedBy(entry);
  }

  function isMissing(entry) {
    if (!entry || typeof entry !== 'object') {
      return true;
    }
    if (isAmbiguous(entry)) {
      return false;
    }
    if (entry.state === 'missing' && !hasConfirmedBy(entry)) {
      return true;
    }
    return !isAvailable(entry);
  }

  function getFact(facts, id) {
    if (!facts || typeof facts !== 'object') {
      return null;
    }
    if (!Object.prototype.hasOwnProperty.call(facts, id)) {
      return null;
    }
    return facts[id];
  }

  function getVal(facts, id) {
    var entry = getFact(facts, id);
    if (!isAvailable(entry)) {
      return undefined;
    }
    return entry.value;
  }

  function isNonEmptyString(v) {
    return typeof v === 'string' && v.trim() !== '';
  }

  function isFiniteNumber(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function parseISODate(v) {
    if (typeof v !== 'string') {
      return null;
    }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
    if (!m) {
      return null;
    }
    var y = Number(m[1]);
    var mo = Number(m[2]);
    var d = Number(m[3]);
    var ms = Date.UTC(y, mo - 1, d);
    var dt = new Date(ms);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      return null;
    }
    return ms;
  }

  function collectUsedFacts(facts, ids) {
    var list = [];
    var seen = {};
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      if (seen[id]) {
        continue;
      }
      seen[id] = true;
      var entry = getFact(facts, id);
      if (entry && typeof entry === 'object') {
        list.push({
          id: id,
          value: entry.value !== undefined ? entry.value : null,
          quote: entry.quote !== undefined ? entry.quote : null,
          locator: entry.locator !== undefined ? entry.locator : null
        });
      }
    }
    return list;
  }

  function anyAmbiguous(facts, ids) {
    var found = [];
    for (var i = 0; i < ids.length; i++) {
      if (isAmbiguous(getFact(facts, ids[i]))) {
        found.push(ids[i]);
      }
    }
    return found;
  }

  function anyMissing(facts, ids) {
    var found = [];
    for (var i = 0; i < ids.length; i++) {
      if (isMissing(getFact(facts, ids[i]))) {
        found.push(ids[i]);
      }
    }
    return found;
  }

  function allAvailable(facts, ids) {
    for (var i = 0; i < ids.length; i++) {
      if (!isAvailable(getFact(facts, ids[i]))) {
        return false;
      }
    }
    return true;
  }

  function getLabel(rulepack, flag) {
    if (flag === 'planned') {
      return 'Planned. Not checked.';
    }
    var labels = (rulepack && rulepack.flagPolicy && rulepack.flagPolicy.labels) || DEFAULT_LABELS;
    if (labels && labels[flag]) {
      return labels[flag];
    }
    return DEFAULT_LABELS[flag] || '';
  }

  function finalizeFlag(rule, flag, reason, redFactIds, facts) {
    if (flag === 'red') {
      if (rule.id === 'R5') {
        return {
          flag: 'amber',
          reason: reason + ' Downgraded to needs scholar because R5 cannot produce a red flag.'
        };
      }
      if (rule.tier !== 'T1' && rule.tier !== 'T2') {
        return {
          flag: 'amber',
          reason: reason + ' Downgraded to needs scholar because tier ' + rule.tier + ' cannot produce a red flag.'
        };
      }
      if (!redFactIds || !redFactIds.length || !allAvailable(facts, redFactIds)) {
        return {
          flag: 'amber',
          reason: reason + ' Downgraded to needs scholar because not all facts for the issue are confirmed.'
        };
      }
    }
    return { flag: flag, reason: reason };
  }

  function evalR1(rule, facts) {
    var ids = ['bankPurchaseDate', 'possessionDate', 'possessionType', 'possessionEvidence', 'saleDate'];
    var bpRaw = getVal(facts, 'bankPurchaseDate');
    var pdRaw = getVal(facts, 'possessionDate');
    var sdRaw = getVal(facts, 'saleDate');
    var pType = getVal(facts, 'possessionType');
    var pEv = getVal(facts, 'possessionEvidence');

    var bp = parseISODate(bpRaw);
    var pd = parseISODate(pdRaw);
    var sd = parseISODate(sdRaw);

    var redReasons = [];
    var redFacts = [];

    if (sd !== null && bp !== null && sd < bp) {
      redReasons.push('Sale date (' + sdRaw + ') is before bank purchase date (' + bpRaw + ').');
      redFacts.push('saleDate', 'bankPurchaseDate');
    }
    if (sd !== null && pd !== null && sd < pd) {
      redReasons.push('Sale date (' + sdRaw + ') is before possession date (' + pdRaw + ').');
      redFacts.push('saleDate', 'possessionDate');
    }
    if (pType === 'none') {
      redReasons.push('Possession type is none.');
      redFacts.push('possessionType');
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var coreIds = ['bankPurchaseDate', 'possessionDate', 'possessionType', 'saleDate'];
    var amb = anyAmbiguous(facts, pType === 'constructive' ? ids : coreIds);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var miss = anyMissing(facts, coreIds);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (bp === null || pd === null || sd === null) {
      return {
        flag: 'amber',
        reason: 'One or more date values are not valid ISO dates (YYYY-MM-DD).',
        usedIds: ids
      };
    }

    if (pd < bp) {
      return {
        flag: 'amber',
        reason: 'Possession date (' + pdRaw + ') is before bank purchase date (' + bpRaw + ').',
        usedIds: ids
      };
    }

    if (pType === 'unknown') {
      return {
        flag: 'amber',
        reason: 'Possession type is unknown.',
        usedIds: ids
      };
    }

    if (pType === 'constructive' && !isNonEmptyString(pEv)) {
      return {
        flag: 'amber',
        reason: 'Possession type is constructive but possession evidence is missing or unclear.',
        usedIds: ids
      };
    }

    if (bp <= pd && pd <= sd && (pType === 'actual' || (pType === 'constructive' && isNonEmptyString(pEv)))) {
      return {
        flag: 'green',
        reason: 'Bank purchase date (' + bpRaw + ') is on or before possession date (' + pdRaw + '), which is on or before sale date (' + sdRaw + '), with ' + pType + ' possession.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Possession sequence needs scholar review.',
      usedIds: ids
    };
  }

  function evalR2(rule, facts) {
    var ids = ['costPrice', 'profitAmount', 'salePrice', 'indexLinkedAtSale', 'indexMentionedAtPromiseOnly', 'profitDisclosedSeparately'];
    var cost = getVal(facts, 'costPrice');
    var profit = getVal(facts, 'profitAmount');
    var sale = getVal(facts, 'salePrice');
    var idxSale = getVal(facts, 'indexLinkedAtSale');
    var idxPromise = getVal(facts, 'indexMentionedAtPromiseOnly');
    var profitDisc = getVal(facts, 'profitDisclosedSeparately');

    var redReasons = [];
    var redFacts = [];

    if (idxSale === true) {
      redReasons.push('Sale price is linked to an index at sale.');
      redFacts.push('indexLinkedAtSale');
    }
    if (isFiniteNumber(cost) && isFiniteNumber(profit) && isFiniteNumber(sale)) {
      var diff = Math.abs(sale - (cost + profit));
      if (diff > 0.01) {
        redReasons.push('Sale price (' + sale + ') differs from cost price plus profit (' + (cost + profit) + ').');
        redFacts.push('costPrice', 'profitAmount', 'salePrice');
      }
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var amb = anyAmbiguous(facts, ids);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var requiredIds = ['costPrice', 'profitAmount', 'salePrice', 'indexLinkedAtSale'];
    var miss = anyMissing(facts, requiredIds);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (!isFiniteNumber(cost) || !isFiniteNumber(profit) || !isFiniteNumber(sale)) {
      return {
        flag: 'amber',
        reason: 'Cost price, profit amount, or sale price is not a valid number.',
        usedIds: ids
      };
    }

    if (cost <= 0 || profit <= 0 || sale <= 0) {
      return {
        flag: 'amber',
        reason: 'Cost price, profit amount, or sale price is zero or negative.',
        usedIds: ids
      };
    }

    if (idxPromise === true && idxSale === false) {
      return {
        flag: 'amber',
        reason: 'Index is mentioned at promise stage only and not linked at sale; scholar review needed.',
        usedIds: ids
      };
    }

    if (profitDisc !== true) {
      return {
        flag: 'amber',
        reason: 'Separate disclosure of profit is unknown or false.',
        usedIds: ids
      };
    }

    return {
      flag: 'green',
      reason: 'Cost price, profit amount, and sale price are positive and consistent, profit is disclosed separately, and no index is linked at sale.',
      usedIds: ids
    };
  }

  function evalR3(rule, facts) {
    var ids = ['clientSupplierPriorContract', 'clientAcceptedSupplierOffer'];
    var prior = getVal(facts, 'clientSupplierPriorContract');
    var accepted = getVal(facts, 'clientAcceptedSupplierOffer');

    var redReasons = [];
    var redFacts = [];

    if (prior === 'existed' || prior === 'live') {
      redReasons.push('Prior client-supplier sale contract status is ' + prior + '.');
      redFacts.push('clientSupplierPriorContract');
    }
    if (accepted === true) {
      redReasons.push('Client accepted a supplier offer prior to bank purchase.');
      redFacts.push('clientAcceptedSupplierOffer');
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var amb = anyAmbiguous(facts, ids);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var miss = anyMissing(facts, ids);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (prior === 'unknown') {
      return {
        flag: 'amber',
        reason: 'Prior client-supplier sale contract status is unknown.',
        usedIds: ids
      };
    }

    if (prior === 'none' && accepted === false) {
      return {
        flag: 'green',
        reason: 'No prior client-supplier sale contract and no acceptance of a supplier offer by the client.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Prior client-supplier relationship needs scholar review.',
      usedIds: ids
    };
  }

  function evalR10(rule, facts) {
    var ids = ['supplierRelationToClient', 'supplierClientOwnershipPct', 'boughtFromClientOrAgent'];
    var rel = getVal(facts, 'supplierRelationToClient');
    var pct = getVal(facts, 'supplierClientOwnershipPct');
    var fromClient = getVal(facts, 'boughtFromClientOrAgent');

    var redReasons = [];
    var redFacts = [];

    if (fromClient === true) {
      redReasons.push('Asset was purchased from the client or the client agent.');
      redFacts.push('boughtFromClientOrAgent');
    }
    if (isFiniteNumber(pct) && pct > 50) {
      redReasons.push('Client owns more than 50 percent of the supplier (' + pct + '%).');
      redFacts.push('supplierClientOwnershipPct');
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var amb = anyAmbiguous(facts, ids);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var miss = anyMissing(facts, ids);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (rel === 'blood-or-marital' || rel === 'affiliate' || rel === 'unknown') {
      return {
        flag: 'amber',
        reason: 'Supplier relationship to client (' + rel + ') needs scholar review to confirm the sale is genuine.',
        usedIds: ids
      };
    }

    if (isFiniteNumber(pct) && pct > 0 && pct <= 50) {
      return {
        flag: 'amber',
        reason: 'Client holds minority ownership in the supplier (' + pct + '%); needs scholar review.',
        usedIds: ids
      };
    }

    if (fromClient === false && rel === 'none' && pct === 0) {
      return {
        flag: 'green',
        reason: 'Supplier is an independent third party with no client relationship or ownership.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Supplier independence needs scholar review.',
      usedIds: ids
    };
  }

  function evalR4(rule, facts) {
    var ids = ['promiseType', 'bilateralHasCancelOption', 'saleContractSeparate', 'saleAutomaticOnPossession'];
    var pType = getVal(facts, 'promiseType');
    var hasCancel = getVal(facts, 'bilateralHasCancelOption');
    var separate = getVal(facts, 'saleContractSeparate');
    var autoSale = getVal(facts, 'saleAutomaticOnPossession');

    var redReasons = [];
    var redFacts = [];

    if (pType === 'bilateral' && hasCancel === false) {
      redReasons.push('Promise is bilateral binding without a cancellation option.');
      redFacts.push('promiseType', 'bilateralHasCancelOption');
    }
    if (autoSale === true) {
      redReasons.push('Sale executes automatically upon possession.');
      redFacts.push('saleAutomaticOnPossession');
    }
    if (separate === false) {
      redReasons.push('Sale contract is not separate from the promise.');
      redFacts.push('saleContractSeparate');
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var checkIds = ['promiseType', 'saleContractSeparate', 'saleAutomaticOnPossession'];
    if (pType === 'bilateral') {
      checkIds.push('bilateralHasCancelOption');
    }

    var amb = anyAmbiguous(facts, checkIds);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var miss = anyMissing(facts, checkIds);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (pType === 'unknown') {
      return {
        flag: 'amber',
        reason: 'Promise type is unknown.',
        usedIds: ids
      };
    }

    if (pType === 'bilateral' && hasCancel === true) {
      return {
        flag: 'amber',
        reason: 'Promise is bilateral with a cancellation option; flagged for scholar review.',
        usedIds: ids
      };
    }

    if (pType === 'unilateral' && separate === true && autoSale === false) {
      return {
        flag: 'green',
        reason: 'Promise is unilateral and the sale contract is executed separately without automatic transfer.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Promise and sale separation needs scholar review.',
      usedIds: ids
    };
  }

  function evalR5(rule, facts) {
    var ids = ['promiseEssentialTerms'];
    var entry = getFact(facts, 'promiseEssentialTerms');

    if (isAmbiguous(entry)) {
      return {
        flag: 'amber',
        reason: 'Essential terms in the promise are present but ambiguous or incomplete.',
        usedIds: ids
      };
    }

    if (isMissing(entry)) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for promiseEssentialTerms.',
        usedIds: ids
      };
    }

    var val = entry.value;
    if (isNonEmptyString(val)) {
      return {
        flag: 'green',
        reason: 'Essential terms of the sale are stated in the promise.',
        usedIds: ids
      };
    }

    return {
      flag: 'grey',
      reason: 'Missing evidence for promiseEssentialTerms.',
      usedIds: ids
    };
  }

  function evalR6(rule, facts) {
    var ids = ['breachCompensationBasis', 'promiseBinding'];
    var basis = getVal(facts, 'breachCompensationBasis');
    var binding = getVal(facts, 'promiseBinding');

    var redBases = ['includes-lost-profit', 'percentage', 'fixed-amount', 'penalty'];
    if (redBases.indexOf(basis) !== -1) {
      return {
        flag: 'red',
        reason: 'Breach compensation basis (' + basis + ') goes beyond actual damage.',
        redFactIds: ['breachCompensationBasis'],
        usedIds: ids
      };
    }

    if (isAmbiguous(getFact(facts, 'breachCompensationBasis'))) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: breachCompensationBasis.',
        usedIds: ids
      };
    }

    if (isMissing(getFact(facts, 'breachCompensationBasis'))) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: breachCompensationBasis.',
        usedIds: ids
      };
    }

    if (basis === 'actual-damage') {
      return {
        flag: 'green',
        reason: 'Breach compensation is limited to actual damage.',
        usedIds: ids
      };
    }

    if (basis === 'none') {
      if (isAmbiguous(getFact(facts, 'promiseBinding'))) {
        return {
          flag: 'amber',
          reason: 'No breach compensation clause found and promise binding status is ambiguous.',
          usedIds: ids
        };
      }
      if (isMissing(getFact(facts, 'promiseBinding'))) {
        return {
          flag: 'grey',
          reason: 'Missing evidence for promiseBinding to assess absence of a breach compensation clause.',
          usedIds: ids
        };
      }
      if (binding === 'non-binding') {
        return {
          flag: 'green',
          reason: 'Promise is non-binding and no breach compensation clause exists.',
          usedIds: ids
        };
      }
      return {
        flag: 'amber',
        reason: 'No compensation clause with promise binding status ' + binding + '; needs scholar review.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Breach compensation wording is unknown or unclear.',
      usedIds: ids
    };
  }

  function evalR7(rule, facts) {
    var ids = [
      'commitmentFee',
      'facilityFee',
      'securityDeposit',
      'securityDepositRefundable',
      'earnestMoneyAtPromise',
      'feasibilityFeeRequestedByClient',
      'documentCostSplit',
      'promiseBinding'
    ];
    var commitFee = getVal(facts, 'commitmentFee');
    var facFee = getVal(facts, 'facilityFee');
    var secDep = getVal(facts, 'securityDeposit');
    var secRef = getVal(facts, 'securityDepositRefundable');
    var earnest = getVal(facts, 'earnestMoneyAtPromise');
    var docSplit = getVal(facts, 'documentCostSplit');
    var binding = getVal(facts, 'promiseBinding');

    var redReasons = [];
    var redFacts = [];

    if (isFiniteNumber(commitFee) && commitFee > 0) {
      redReasons.push('Commitment fee charged (' + commitFee + ').');
      redFacts.push('commitmentFee');
    }
    if (isFiniteNumber(facFee) && facFee > 0) {
      redReasons.push('Facility fee charged (' + facFee + ').');
      redFacts.push('facilityFee');
    }
    if (isFiniteNumber(earnest) && earnest > 0) {
      redReasons.push('Earnest money taken at promise stage (' + earnest + ').');
      redFacts.push('earnestMoneyAtPromise');
    }
    if (isFiniteNumber(secDep) && secDep > 0 && secRef === false) {
      redReasons.push('Non-refundable security deposit taken at promise stage.');
      redFacts.push('securityDeposit', 'securityDepositRefundable');
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var ambCheckIds = ['commitmentFee', 'facilityFee', 'securityDeposit', 'securityDepositRefundable', 'earnestMoneyAtPromise', 'feasibilityFeeRequestedByClient', 'documentCostSplit'];
    if (isFiniteNumber(secDep) && secDep > 0) {
      ambCheckIds.push('promiseBinding');
    }
    var amb = anyAmbiguous(facts, ambCheckIds);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var reqIds = ['commitmentFee', 'facilityFee', 'earnestMoneyAtPromise'];
    var miss = anyMissing(facts, reqIds);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (isFiniteNumber(secDep) && secDep > 0) {
      if (isMissing(getFact(facts, 'securityDepositRefundable'))) {
        return {
          flag: 'grey',
          reason: 'Security deposit exists but refundability evidence is missing.',
          usedIds: ids
        };
      }
      if (secRef === true && (isMissing(getFact(facts, 'promiseBinding')) || binding === 'unknown')) {
        return {
          flag: 'amber',
          reason: 'Refundable security deposit exists but promise binding status is unknown.',
          usedIds: ids
        };
      }
      if (secRef === true && binding === 'non-binding') {
        return {
          flag: 'amber',
          reason: 'Security deposit is held with a non-binding promise; needs scholar review.',
          usedIds: ids
        };
      }
    }

    if (docSplit === 'all-on-client' || docSplit === 'unknown') {
      return {
        flag: 'amber',
        reason: 'Document cost allocation (' + docSplit + ') needs scholar review.',
        usedIds: ids
      };
    }

    var reason = 'No prohibited promise-stage fees or earnest money found.';
    if (isFiniteNumber(secDep) && secDep > 0 && secRef === true && binding === 'binding') {
      reason = 'Refundable security deposit held with a binding promise and no prohibited promise-stage fees.';
    }

    return {
      flag: 'green',
      reason: reason,
      usedIds: ids
    };
  }

  function evalR8(rule, facts) {
    var ids = ['latePaymentTerm', 'rescheduleFee', 'charityDestinationStated'];
    var term = getVal(facts, 'latePaymentTerm');
    var resched = getVal(facts, 'rescheduleFee');
    var charityStated = getVal(facts, 'charityDestinationStated');

    var redReasons = [];
    var redFacts = [];

    if (term === 'added-to-debt' || term === 'bank-income') {
      redReasons.push('Late payment amount goes to ' + term + '.');
      redFacts.push('latePaymentTerm');
    }
    if (resched === true) {
      redReasons.push('A rescheduling fee is charged.');
      redFacts.push('rescheduleFee');
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var ambIds = term === 'charity-undertaking' ? ids : ['latePaymentTerm', 'rescheduleFee'];
    var amb = anyAmbiguous(facts, ambIds);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var miss = anyMissing(facts, ['latePaymentTerm', 'rescheduleFee']);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (term === 'unknown') {
      return {
        flag: 'amber',
        reason: 'Late payment term is unknown.',
        usedIds: ids
      };
    }

    if (term === 'charity-undertaking') {
      if (charityStated === true) {
        return {
          flag: 'green',
          reason: 'Late payment term is a charity undertaking with a stated charity destination and no rescheduling fee.',
          usedIds: ids
        };
      }
      return {
        flag: 'amber',
        reason: 'Charity undertaking is present but charity destination is not stated.',
        usedIds: ids
      };
    }

    if (term === 'none' && resched === false) {
      return {
        flag: 'green',
        reason: 'No late payment charge and no rescheduling fee.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Late payment and rescheduling terms need scholar review.',
      usedIds: ids
    };
  }

  function evalR9(rule, facts) {
    var ids = ['clientSoldItemToBankThenRepurchased', 'renewalOrRefinanceOfSameItem'];
    var sellBack = getVal(facts, 'clientSoldItemToBankThenRepurchased');
    var refinance = getVal(facts, 'renewalOrRefinanceOfSameItem');

    var redReasons = [];
    var redFacts = [];

    if (sellBack === true) {
      redReasons.push('Item was sold by the client to the bank and repurchased by the client.');
      redFacts.push('clientSoldItemToBankThenRepurchased');
    }
    if (refinance === true) {
      redReasons.push('Deal renews or refinances the same item.');
      redFacts.push('renewalOrRefinanceOfSameItem');
    }

    if (redReasons.length > 0) {
      return {
        flag: 'red',
        reason: redReasons.join(' '),
        redFactIds: redFacts,
        usedIds: ids
      };
    }

    var amb = anyAmbiguous(facts, ids);
    if (amb.length > 0) {
      return {
        flag: 'amber',
        reason: 'Ambiguous evidence for: ' + amb.join(', ') + '.',
        usedIds: ids
      };
    }

    var miss = anyMissing(facts, ids);
    if (miss.length > 0) {
      return {
        flag: 'grey',
        reason: 'Missing evidence for: ' + miss.join(', ') + '.',
        usedIds: ids
      };
    }

    if (sellBack === false && refinance === false) {
      return {
        flag: 'green',
        reason: 'No sell-back to the client and no refinance of the same item.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Sell-back or refinance facts need scholar review.',
      usedIds: ids
    };
  }

  var EVALUATORS = {
    R1: evalR1,
    R2: evalR2,
    R3: evalR3,
    R10: evalR10,
    R4: evalR4,
    R5: evalR5,
    R6: evalR6,
    R7: evalR7,
    R8: evalR8,
    R9: evalR9
  };

  var PLANNED_IDS = {
    R11: true,
    R12: true,
    R13: true
  };

  function evaluate(facts, rulepack) {
    var rp = rulepack || (root && root.RULEPACK) || { rules: [], flagPolicy: { labels: DEFAULT_LABELS } };
    var rules = Array.isArray(rp.rules) ? rp.rules : [];
    var safeFacts = facts && typeof facts === 'object' ? facts : {};

    var results = [];
    var summary = {
      green: 0,
      red: 0,
      amber: 0,
      grey: 0,
      planned: 0,
      itemsToResolve: 0
    };

    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      var id = rule.id;

      if (PLANNED_IDS[id] || !EVALUATORS[id]) {
        summary.planned += 1;
        results.push({
          id: id,
          title: rule.title,
          flag: 'planned',
          label: 'Planned. Not checked.',
          reason: rule.status || 'Planned. Not checked.',
          tier: rule.tier,
          clauses: Array.isArray(rule.ss8) ? rule.ss8.slice() : [],
          cbuaeReported: rule.cbuaeReported || null,
          usedFacts: []
        });
        continue;
      }

      var raw = EVALUATORS[id](rule, safeFacts);
      var finalized = finalizeFlag(rule, raw.flag, raw.reason, raw.redFactIds || [], safeFacts);
      var flag = finalized.flag;

      summary[flag] += 1;
      results.push({
        id: id,
        title: rule.title,
        flag: flag,
        label: getLabel(rp, flag),
        reason: finalized.reason,
        tier: rule.tier,
        clauses: Array.isArray(rule.ss8) ? rule.ss8.slice() : [],
        cbuaeReported: rule.cbuaeReported || null,
        usedFacts: collectUsedFacts(safeFacts, raw.usedIds || rule.facts || [])
      });
    }

    summary.itemsToResolve = summary.red + summary.amber + summary.grey;

    return {
      rules: results,
      summary: summary
    };
  }

  var api = {
    verifyQuote: verifyQuote,
    evaluate: evaluate
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.ShariahEngine = api;
  } else if (root && typeof root === 'object') {
    root.ShariahEngine = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
