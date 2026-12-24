(function (root) {
  'use strict';

  var DEFAULT_LABELS = {
    green: '[\u2713] Met',
    red: '[!] Issue found',
    amber: '[~] Needs review',
    grey: '[?] Missing evidence',
    planned: 'Planned. Not checked.'
  };

  // Same text, different typing: curly quotes, long dashes, ligatures, soft hyphens and
  // direction marks must not make a real quote look false.
  function normalizeText(str) {
    var text = String(str);
    if (typeof text.normalize === 'function') text = text.normalize('NFKC');
    return text
      .replace(/[\u00AD\u0640\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, '')
      .replace(/[\u2018\u2019\u201A\u2032\u02BC]/g, "'")
      .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function asciiDigits(text) {
    return String(text)
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\u066C/g, ',')
      .replace(/\u066B/g, '.');
  }

  function numbersIn(text) {
    var out = [];
    var re = /(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d{1,3}(?: \d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(million|mn|thousand|k\b|%|percent|per cent)?/g;
    var m;
    while ((m = re.exec(text))) {
      var value = Number(m[1].replace(/[, ]/g, ''));
      var unit = m[2] || '';
      if (unit === 'million' || unit === 'mn') value *= 1e6;
      if (unit === 'thousand' || unit === 'k') value *= 1e3;
      out.push({ value: value, percent: unit === '%' || unit === 'percent' || unit === 'per cent' });
    }
    return out;
  }

  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  var ARABIC_MONTHS = ['يناير', 'فبراير', 'مارس', '[أا]بريل', 'مايو', 'يونيو', 'يوليو', '[أا]غسطس', 'سبتمبر', '[أا]كتوبر', 'نوفمبر', 'ديسمبر'];

  // True when the text denies something, in English or Arabic.
  function saysNo(text) {
    return /\b(no|not|nil|none|non|zero|without|never|nor|neither|cannot|free|waived)\b|n't\b/.test(text) ||
      /(^|[^\u0621-\u064A])و?(لا|لم|لن|ليس|ليست|غير|بدون|دون)(?![\u0621-\u064A])/.test(text);
  }

  // These answers clear a rule, so silence or an unrelated quote must not give them.
  var CLEARING_NO = {
    saleAutomaticOnPossession: false, clientAcceptedSupplierOffer: false, boughtFromClientOrAgent: false,
    indexLinkedAtSale: false, rescheduleFee: false, clientSoldItemToBankThenRepurchased: false,
    renewalOrRefinanceOfSameItem: false, clientSupplierPriorContract: 'none', supplierRelationToClient: 'none',
    latePaymentTerm: 'none'
  };

  var CURRENCY_NAMES = {
    AED: /\b(aed|dhs?|dirhams?)\b|\u062F\u0631\u0647\u0645|\u062F\u0631\u0627\u0647\u0645/,
    USD: /\b(usd|us dollars?)\b|\$/,
    EUR: /\b(eur|euros?)\b|\u20AC/,
    GBP: /\b(gbp|pounds? sterling)\b|\u00A3/,
    SAR: /\b(sar|saudi riyals?)\b/
  };

  // The AI may return "9 March 2026" or "Dhs". The rules need 2026-03-09 and AED.
  function normalizeFactValue(spec, value) {
    if (typeof value !== 'string') return value;
    var text = asciiDigits(normalizeText(value));
    if (spec.type === 'date' && parseISODate(value) === null) {
      var dates = datesIn(text);
      return dates.length ? dates[0].iso : value;
    }
    if (spec.id === 'currency') {
      var codes = Object.keys(CURRENCY_NAMES).filter(function (code) { return CURRENCY_NAMES[code].test(text); });
      if (codes.length === 1) return codes[0];
    }
    return value;
  }

  function isoDate(y, m, d) {
    var year = Number(y) < 100 ? 2000 + Number(y) : Number(y);
    var iso = year + '-' + ('0' + Number(m)).slice(-2) + '-' + ('0' + Number(d)).slice(-2);
    return parseISODate(iso) === null ? null : iso;
  }

  function datesIn(text) {
    var out = [];
    var m;
    function add(iso, other) {
      if (iso) out.push({ iso: iso, other: other && other !== iso ? other : null });
    }
    var isoRe = /(\d{4})-(\d{1,2})-(\d{1,2})/g;
    while ((m = isoRe.exec(text))) add(isoDate(m[1], m[2], m[3]));
    var rest = text.replace(isoRe, ' ');
    var dayFirst = /(\d{1,2})(?:st|nd|rd|th)?(?: day of)?[ -]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?[ -]+(\d{4}|\d{2})\b/g;
    while ((m = dayFirst.exec(rest))) add(isoDate(m[3], MONTHS.indexOf(m[2]) + 1, m[1]));
    ARABIC_MONTHS.forEach(function (name, index) {
      var arabic = new RegExp('(\\d{1,2}) ' + name + ' (\\d{4})', 'g');
      while ((m = arabic.exec(rest))) add(isoDate(m[2], index + 1, m[1]));
    });
    var monthFirst = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})/g;
    while ((m = monthFirst.exec(rest))) add(isoDate(m[3], MONTHS.indexOf(m[1]) + 1, m[2]));
    var slash = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})\b/g;
    while ((m = slash.exec(rest))) {
      var dmy = isoDate(m[3], m[2], m[1]);
      var mdy = isoDate(m[3], m[1], m[2]);
      if (dmy) add(dmy, mdy);
      if (mdy && mdy !== dmy) add(mdy, dmy);
    }
    return out;
  }

  // The quote check proves the words are in the document. This checks that the value is in the
  // words. Returns '' when it is, or a short reason the officer can act on.
  function checkValueAgainstQuote(spec, value, quote) {
    if (!spec || value === null || value === undefined) return '';
    var text = asciiDigits(normalizeText(quote || ''));
    if (!text) return 'No quote to check this value against.';
    if (spec.id === 'earnestMoneyAtPromise' && value > 0 && /hamish|jiddiy|security (deposit|margin)|هامش/.test(text) &&
        !/urbun|arbun|earnest|down ?payment|عربون/.test(text)) {
      return 'The quote is about a security deposit, not earnest money.';
    }
    if (spec.type === 'number') {
      var numbers = numbersIn(text);
      var money = spec.id !== 'supplierClientOwnershipPct';
      var same = numbers.filter(function (n) { return Math.abs(n.value - value) < 0.005; });
      if (same.length) {
        return money && value !== 0 && same.every(function (n) { return n.percent; })
          ? 'The quote gives a percentage, not an amount.' : '';
      }
      if (value === 0 && saysNo(text)) return '';
      return numbers.length ? 'The quote shows a different number.' : 'The quote has no number.';
    }
    if (spec.type === 'date') {
      var dates = datesIn(text);
      var hit = dates.filter(function (d) { return d.iso === value; });
      if (hit.length) {
        return hit.every(function (d) { return d.other; })
          ? 'The date can be read as ' + hit[0].iso + ' or ' + hit[0].other + '.' : '';
      }
      return dates.length ? 'The quote shows a different date.' : 'The quote has no date we can read.';
    }
    if (spec.type === 'string') {
      if (spec.id === 'currency') {
        var code = String(value).trim();
        return text.indexOf(code.toLowerCase()) !== -1 || (CURRENCY_NAMES[code] && CURRENCY_NAMES[code].test(text)) ? '' : 'The quote does not name this currency.';
      }
      // Each number in the value must be in the quote, as many times as it is used.
      var left = numbersIn(text).map(function (n) { return n.value; });
      var lost = numbersIn(asciiDigits(normalizeText(value))).some(function (n) {
        var at = left.indexOf(n.value);
        if (at === -1) return true;
        left.splice(at, 1);
        return false;
      });
      if (lost) return 'A number in this value is not in the quote.';
      var words = asciiDigits(normalizeText(value)).split(/[^a-z0-9\u0600-\u06FF]+/).filter(function (w) { return w.length > 2; });
      return !words.length || words.some(function (w) { return text.indexOf(w) !== -1; }) ? '' : 'The value does not appear in the quote.';
    }
    if (text.split(' ').length < 2) return 'The quote is too short to prove this.';
    if (Object.prototype.hasOwnProperty.call(CLEARING_NO, spec.id) && value === CLEARING_NO[spec.id] && !saysNo(text) &&
        !(spec.id === 'supplierRelationToClient' && /\b(independent|unrelated|third[ -]party)\b|مستقل/.test(text)) &&
        !(spec.id === 'saleAutomaticOnPossession' && /\b(requires?|required|until|offer and acceptance)\b/.test(text)) &&
        !(spec.id === 'boughtFromClientOrAgent' && /from the (dealer|supplier|seller|manufacturer)|من المورد/.test(text)) &&
        !(spec.id === 'indexLinkedAtSale' && /\bfixed\b|ثابت/.test(text))) {
      return 'The quote does not clearly say no.';
    }
    if (spec.id === 'breachCompensationBasis' && value === 'actual-damage' && !saysNo(text) && !/exclud|only|limited/.test(text) &&
        /lost profit|loss of profit|lost opportunity|opportunity (cost|loss)|cost of funds|%|per ?cent|الربح الفائت|الفرصة/.test(text)) {
      return 'The quote mentions more than actual damage.';
    }
    if (spec.id === 'profitDisclosedSeparately' && value === false && !saysNo(text) && /profit|ربح/.test(text) && numbersIn(text).length) {
      return 'The quote states the profit.';
    }
    return '';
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
    if (normDoc.indexOf(normQuote) !== -1) return true;
    // PDF lines can break inside a word ("possessio n"), and the AI leaves out table marks such as
    // | and [ ]. Ignore both, but only for longer quotes. Words and numbers must still match.
    var tightQuote = normQuote.replace(/[ |\[\]]/g, '');
    return tightQuote.length >= 20 && normDoc.replace(/[ |\[\]]/g, '').indexOf(tightQuote) !== -1;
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
          reason: reason + ' Downgraded to needs review because R5 cannot produce a red flag.'
        };
      }
      if (rule.tier !== 'T1' && rule.tier !== 'T2') {
        return {
          flag: 'amber',
          reason: reason + ' Downgraded to needs review because tier ' + rule.tier + ' cannot produce a red flag.'
        };
      }
      if (!redFactIds || !redFactIds.length || !allAvailable(facts, redFactIds)) {
        return {
          flag: 'amber',
          reason: reason + ' Downgraded to needs review because not all facts for the issue are confirmed.'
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
    var amb = anyAmbiguous(facts, ids);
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
        reason: 'Possession date (' + pdRaw + ') is before bank purchase date (' + bpRaw + '). Check who held the asset and when ownership passed to the bank.',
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

    if (Math.max(bp, pd, sd) - Math.min(bp, pd, sd) > 366 * 86400000) {
      return {
        flag: 'amber',
        reason: 'The purchase, possession and sale dates are more than a year apart. Check for a typing error, and who carried the risk in between.',
        usedIds: ids
      };
    }

    if (!isNonEmptyString(pEv)) {
      return {
        flag: 'amber',
        reason: 'Possession is stated as ' + pType + ' but no possession document is named.',
        usedIds: ids
      };
    }

    if (bp <= pd && pd <= sd && (pType === 'actual' || pType === 'constructive')) {
      return {
        flag: 'green',
        reason: 'Bank purchase date (' + bpRaw + ') is on or before possession date (' + pdRaw + '), which is on or before sale date (' + sdRaw + '), with ' + pType + ' possession.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Possession sequence needs review.',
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
    if (profitDisc === false) {
      redReasons.push('The contract does not show the profit as its own figure.');
      redFacts.push('profitDisclosedSeparately');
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

    if (profitDisc !== true) {
      return {
        flag: 'amber',
        reason: 'Not clear whether the contract shows the profit as its own figure.',
        usedIds: ids
      };
    }

    return {
      flag: 'green',
      reason: 'Cost price, profit amount, and sale price are positive and consistent, profit is disclosed separately, and no index is linked at sale.' +
        (idxPromise === true ? ' An index is mentioned at the promise stage only, which SS8 4/6 allows.' : ''),
      usedIds: ids
    };
  }

  function evalR3(rule, facts) {
    var ids = ['clientSupplierPriorContract', 'clientAcceptedSupplierOffer'];
    var prior = getVal(facts, 'clientSupplierPriorContract');
    var accepted = getVal(facts, 'clientAcceptedSupplierOffer');

    var redReasons = [];
    var redFacts = [];

    if (prior === 'live') {
      redReasons.push('A client-supplier sale contract on this item is still live.');
      redFacts.push('clientSupplierPriorContract');
    }
    if (accepted === true) {
      redReasons.push('Client accepted a supplier offer before the bank purchase.');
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

    if (prior === 'existed') {
      return {
        flag: 'amber',
        reason: 'A client-supplier sale contract existed before. Check it was genuinely cancelled before the bank bought, not just assigned to the bank.',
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
      reason: 'Prior client-supplier relationship needs review.',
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

    if (pct !== undefined && (!isFiniteNumber(pct) || pct < 0 || pct > 100)) {
      return {
        flag: 'amber',
        reason: 'Client ownership in the supplier is not a valid percentage.',
        usedIds: ids
      };
    }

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

    if (rel === 'blood-or-marital') {
      return {
        flag: 'amber',
        reason: 'Supplier is related to the client by blood or marriage. The bank must check the sale is genuine before the Murabaha sale.',
        usedIds: ids
      };
    }

    if (rel === 'affiliate') {
      return {
        flag: 'amber',
        reason: 'Supplier is an affiliate or group company of the client. Check the sale is genuine and that the supplier does not own more than half of the client.',
        usedIds: ids
      };
    }

    if (rel === 'unknown') {
      return {
        flag: 'amber',
        reason: 'Supplier relationship to the client is not stated. Ask for a declaration of independence.',
        usedIds: ids
      };
    }

    if (isFiniteNumber(pct) && pct > 0 && pct <= 50) {
      return {
        flag: 'amber',
        reason: 'Client holds minority ownership in the supplier (' + pct + '%). Check the sale is genuine.',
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
      reason: 'Supplier independence needs review.',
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
        reason: 'Promise is bilateral with a cancellation option. SS8 2/3/3 allows this. Check the option is real and stated in the document.',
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

    if (pType === 'none' && separate === true && autoSale === false) {
      return {
        flag: 'green',
        reason: 'No promise was given. A promise is optional, and the sale contract is executed separately without automatic transfer.',
        usedIds: ids
      };
    }

    return {
      flag: 'amber',
      reason: 'Promise and sale separation needs review.',
      usedIds: ids
    };
  }

  function evalR5(rule, facts) {
    var ids = ['promiseEssentialTerms', 'promiseType'];
    var entry = getFact(facts, 'promiseEssentialTerms');

    if (getVal(facts, 'promiseType') === 'none') {
      return {
        flag: 'green',
        reason: 'No promise was given, so there are no promise terms to check.',
        usedIds: ids
      };
    }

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
    if (isNonEmptyString(val) && !/\d/.test(asciiDigits(val))) {
      return {
        flag: 'amber',
        reason: 'The promise terms show no price or amount. A promise needs the asset, the price or price method, and the period or date.',
        usedIds: ids
      };
    }

    if (isNonEmptyString(val)) {
      return {
        flag: 'green',
        reason: 'Essential terms of the sale are stated in the promise. Check they cover the asset, the price or price method, and the period or date.',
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
    var ids = ['breachCompensationBasis', 'promiseBinding', 'promiseType'];
    var basis = getVal(facts, 'breachCompensationBasis');
    var binding = getVal(facts, 'promiseBinding');

    var redBases = ['includes-lost-profit', 'percentage', 'fixed-amount', 'penalty'];
    if (redBases.indexOf(basis) !== -1) {
      var basisText = {
        'includes-lost-profit': 'includes lost profit',
        percentage: 'is a percentage',
        'fixed-amount': 'is a pre-set amount',
        penalty: 'is a penalty'
      };
      return {
        flag: 'red',
        reason: 'Breach compensation ' + basisText[basis] + '. Only direct actual damage is allowed.',
        redFactIds: ['breachCompensationBasis'],
        usedIds: ids
      };
    }

    if (getVal(facts, 'promiseType') === 'none' &&
        (basis === 'none' || isMissing(getFact(facts, 'breachCompensationBasis')))) {
      return {
        flag: 'green',
        reason: 'No promise was given, so there is no breach compensation to check.',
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
        reason: binding === 'binding'
          ? 'Promise is binding but has no compensation clause. Any claim is limited to direct actual damage. Check no side letter sets an amount.'
          : 'No compensation clause, and the promise binding status is not stated.',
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

    var badAmounts = ['commitmentFee', 'facilityFee', 'securityDeposit', 'earnestMoneyAtPromise'].filter(function (id) {
      var amount = getVal(facts, id);
      return amount !== undefined && (!isFiniteNumber(amount) || amount < 0);
    });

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

    if (badAmounts.length > 0) {
      return {
        flag: 'amber',
        reason: 'Not a valid amount: ' + badAmounts.join(', ') + '.',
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

    var reqIds = ['commitmentFee', 'facilityFee', 'securityDeposit', 'earnestMoneyAtPromise', 'documentCostSplit'];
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
          reason: 'Security deposit is held with a non-binding promise. SS8 2/5/3 links the deposit to a binding promise.',
          usedIds: ids
        };
      }
    }

    if (docSplit === 'all-on-client' || docSplit === 'unknown') {
      return {
        flag: 'amber',
        reason: docSplit === 'all-on-client'
          ? 'Client bears all document costs. Check this was agreed and matches the actual work, so it is not a hidden fee.'
          : 'Document cost split is not stated. Check it matches the actual work.',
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
      redReasons.push(term === 'added-to-debt'
        ? 'Late payment amount is added to the client\'s debt.'
        : 'Late payment amount goes to the bank as income.');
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
        reason: 'Late payment term is not clear. Only donation amounts and actual direct collection costs are allowed.',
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
        reason: 'Charity undertaking is present but charity destination is not stated. Check the amount goes to a charity account and the bank gets no benefit.',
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
      reason: 'Late payment and rescheduling terms need review.',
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
      reason: 'Sell-back or refinance facts need review.',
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
    R13: true,
    R14: true,
    R15: true,
    R16: true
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
          uaeBasis: Array.isArray(rule.uae) ? rule.uae.slice() : [],
          officerChecks: Array.isArray(rule.officerChecks) ? rule.officerChecks.slice() : [],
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
        uaeBasis: Array.isArray(rule.uae) ? rule.uae.slice() : [],
        officerChecks: Array.isArray(rule.officerChecks) ? rule.officerChecks.slice() : [],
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
    normalizeText: normalizeText,
    asciiDigits: asciiDigits,
    normalizeFactValue: normalizeFactValue,
    checkValueAgainstQuote: checkValueAgainstQuote,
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
