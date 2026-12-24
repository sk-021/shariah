'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const engine = require('./engine.js');
const rulepack = require('./rulepack.js');
const samples = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8'));

let passed = 0;
let failed = 0;
const failures = [];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const key of Object.keys(obj)) {
      deepFreeze(obj[key]);
    }
  }
  return obj;
}

function makeFact(value, state, confirmedBy) {
  return {
    value: value,
    quote: value === null || value === undefined ? '' : 'Synthetic override: ' + String(value),
    locator: 'p.1 adversarial',
    confidence: state === 'missing' ? 0 : 0.95,
    state: state !== undefined ? state : 'found',
    confirmedBy: confirmedBy !== undefined ? confirmedBy : null
  };
}

function formatOverrides(overrides) {
  return Object.keys(overrides).map(function (k) {
    const f = overrides[k];
    if (f && typeof f === 'object' && 'state' in f) {
      let s = k + '=' + JSON.stringify(f.value) + '(state:' + f.state;
      if (f.confirmedBy) {
        s += ',confirmedBy:' + f.confirmedBy;
      }
      return s + ')';
    }
    return k + '=' + JSON.stringify(f);
  }).join(', ');
}

function getRuleFlag(res, ruleId) {
  const found = res.rules.find(function (r) { return r.id === ruleId; });
  return found ? found.flag : undefined;
}

function runRuleCase(ruleId, overrides, expectedFlag, label) {
  const facts = clone(samples.clean);
  for (const key of Object.keys(overrides)) {
    facts[key] = overrides[key];
  }
  const res = engine.evaluate(facts, rulepack);
  const actualFlag = getRuleFlag(res, ruleId);
  const ovStr = formatOverrides(overrides) || '(none)';
  const desc = label ? ' [' + label + ']' : '';
  if (actualFlag === expectedFlag) {
    passed += 1;
    console.log('PASS | ' + ruleId + ' | ' + ovStr + desc + ' | expected=' + expectedFlag + ' | actual=' + actualFlag);
  } else {
    failed += 1;
    const line = 'FAIL | ' + ruleId + ' | ' + ovStr + desc + ' | expected=' + expectedFlag + ' | actual=' + actualFlag;
    console.log(line);
    failures.push({ ruleId: ruleId, overrides: ovStr, expected: expectedFlag, actual: actualFlag, label: label || '' });
  }
}

function runGeneralCase(name, fn, expectedStr) {
  try {
    const actualStr = fn();
    passed += 1;
    console.log('PASS | GENERAL | ' + name + ' | expected=' + expectedStr + ' | actual=' + actualStr);
  } catch (err) {
    failed += 1;
    const actualStr = err.actual !== undefined ? String(err.actual) : err.message;
    console.log('FAIL | GENERAL | ' + name + ' | expected=' + expectedStr + ' | actual=' + actualStr);
    failures.push({ ruleId: 'GENERAL', overrides: name, expected: expectedStr, actual: actualStr, label: '' });
  }
}

function printResultTable(title, res) {
  console.log('');
  console.log('=== TABLE: ' + title + ' ===');
  console.log('| Rule | Flag | Reason | usedFacts |');
  console.log('| --- | --- | --- | --- |');
  for (const r of res.rules) {
    const ids = (r.usedFacts || []).map(function (u) { return u.id; }).join(', ');
    console.log('| ' + r.id + ' | ' + r.flag + ' | ' + r.reason + ' | ' + ids + ' |');
  }
  console.log('Summary: ' + JSON.stringify(res.summary));
}

// R1
runRuleCase('R1', {
  bankPurchaseDate: makeFact('2026-09-10'),
  possessionDate: makeFact('2026-09-10'),
  saleDate: makeFact('2026-09-10')
}, 'green', 'same day');
runRuleCase('R1', {
  possessionType: makeFact('constructive'),
  possessionEvidence: makeFact(null, 'missing')
}, 'amber', 'constructive missing evidence');
runRuleCase('R1', {
  possessionType: makeFact('none')
}, 'red', 'possessionType none');
runRuleCase('R1', {
  bankPurchaseDate: makeFact('2026-09-10'),
  possessionDate: makeFact('2026-09-14'),
  saleDate: makeFact('2026-09-05')
}, 'red', 'saleDate before bankPurchaseDate');
runRuleCase('R1', {
  bankPurchaseDate: makeFact('2026-09-10'),
  possessionDate: makeFact('2026-09-05'),
  saleDate: makeFact('2026-09-16')
}, 'amber', 'possessionDate before bankPurchaseDate');

// R2
runRuleCase('R2', {
  salePrice: makeFact(550000.005)
}, 'green', 'off by 0.005');
runRuleCase('R2', {
  salePrice: makeFact(550001)
}, 'red', 'off by 1');
runRuleCase('R2', {
  indexLinkedAtSale: makeFact(true)
}, 'red', 'indexLinkedAtSale true');
runRuleCase('R2', {
  indexMentionedAtPromiseOnly: makeFact(true),
  indexLinkedAtSale: makeFact(false)
}, 'green', 'index at promise only, allowed by SS8 4/6');
runRuleCase('R2', {
  indexMentionedAtPromiseOnly: makeFact(true),
  indexLinkedAtSale: makeFact(true)
}, 'red', 'index at promise and at sale');
runRuleCase('R2', {
  profitDisclosedSeparately: makeFact(false)
}, 'red', 'profit not shown separately');
runRuleCase('R2', {
  profitDisclosedSeparately: makeFact(null, 'missing')
}, 'amber', 'separate profit not known');
runRuleCase('R2', {
  costPrice: makeFact(-100),
  profitAmount: makeFact(50000),
  salePrice: makeFact(49900)
}, 'amber', 'negative costPrice');

// R3
runRuleCase('R3', {
  clientSupplierPriorContract: makeFact('live')
}, 'red', 'prior live');
runRuleCase('R3', {
  clientSupplierPriorContract: makeFact('existed')
}, 'amber', 'prior existed, cancellation must be checked');
runRuleCase('R3', {
  clientSupplierPriorContract: makeFact('existed'),
  clientAcceptedSupplierOffer: makeFact(true)
}, 'red', 'prior existed and offer accepted');
runRuleCase('R3', {
  clientSupplierPriorContract: makeFact('unknown')
}, 'amber', 'prior unknown');
runRuleCase('R3', {
  clientAcceptedSupplierOffer: makeFact(true)
}, 'red', 'accepted supplier offer');

// R10
runRuleCase('R10', {
  supplierClientOwnershipPct: makeFact(51)
}, 'red', 'ownership 51');
runRuleCase('R10', {
  supplierClientOwnershipPct: makeFact(50)
}, 'amber', 'ownership 50');
runRuleCase('R10', {
  supplierClientOwnershipPct: makeFact(0),
  supplierRelationToClient: makeFact('none')
}, 'green', 'ownership 0 relation none');
runRuleCase('R10', {
  supplierRelationToClient: makeFact('blood-or-marital')
}, 'amber', 'blood-or-marital');
runRuleCase('R10', {
  supplierRelationToClient: makeFact('affiliate')
}, 'amber', 'affiliate');
runRuleCase('R10', {
  boughtFromClientOrAgent: makeFact(true)
}, 'red', 'boughtFromClientOrAgent true');

// R4
runRuleCase('R4', {
  promiseType: makeFact('bilateral'),
  bilateralHasCancelOption: makeFact(false)
}, 'red', 'bilateral without cancel option');
runRuleCase('R4', {
  promiseType: makeFact('bilateral'),
  bilateralHasCancelOption: makeFact(true)
}, 'amber', 'bilateral with cancel option');
runRuleCase('R4', {
  saleAutomaticOnPossession: makeFact(true)
}, 'red', 'saleAutomaticOnPossession true');
runRuleCase('R4', {
  saleContractSeparate: makeFact(false)
}, 'red', 'saleContractSeparate false');
runRuleCase('R4', {
  promiseType: makeFact('none')
}, 'green', 'no promise, separate sale');
runRuleCase('R4', {
  promiseType: makeFact('none'),
  saleContractSeparate: makeFact(false)
}, 'red', 'no promise, sale not separate');
runRuleCase('R5', {
  promiseType: makeFact('none'),
  promiseEssentialTerms: makeFact(null, 'missing')
}, 'green', 'no promise, no terms to check');
runRuleCase('R6', {
  promiseType: makeFact('none'),
  promiseBinding: makeFact(null, 'missing'),
  breachCompensationBasis: makeFact('none')
}, 'green', 'no promise, no breach clause');
runRuleCase('R6', {
  promiseType: makeFact('none'),
  breachCompensationBasis: makeFact('percentage')
}, 'red', 'no promise but percentage clause present');

// R5
runRuleCase('R5', {
  promiseEssentialTerms: makeFact('Asset NB-420, cost AED 500,000, mark-up AED 50,000, 12 monthly instalments', 'found')
}, 'green', 'present');
runRuleCase('R5', {
  promiseEssentialTerms: makeFact('Partial terms only', 'ambiguous')
}, 'amber', 'ambiguous');
runRuleCase('R5', {
  promiseEssentialTerms: makeFact(null, 'missing')
}, 'grey', 'missing');

// R6
runRuleCase('R6', {
  breachCompensationBasis: makeFact('includes-lost-profit')
}, 'red', 'includes-lost-profit');
runRuleCase('R6', {
  breachCompensationBasis: makeFact('percentage')
}, 'red', 'percentage');
runRuleCase('R6', {
  breachCompensationBasis: makeFact('fixed-amount')
}, 'red', 'fixed-amount');
runRuleCase('R6', {
  breachCompensationBasis: makeFact('actual-damage')
}, 'green', 'actual-damage');
runRuleCase('R6', {
  promiseBinding: makeFact('non-binding'),
  breachCompensationBasis: makeFact('none')
}, 'green', 'non-binding and none');
runRuleCase('R6', {
  breachCompensationBasis: makeFact('unknown')
}, 'amber', 'unknown');

// R7
runRuleCase('R7', {
  securityDeposit: makeFact(15000),
  securityDepositRefundable: makeFact(true),
  promiseBinding: makeFact('binding')
}, 'green', 'refundable deposit binding');
runRuleCase('R7', {
  securityDeposit: makeFact(15000),
  securityDepositRefundable: makeFact(false),
  promiseBinding: makeFact('binding')
}, 'red', 'non-refundable deposit binding');
runRuleCase('R7', {
  securityDeposit: makeFact(15000),
  securityDepositRefundable: makeFact(true),
  promiseBinding: makeFact('non-binding')
}, 'amber', 'deposit non-binding');
runRuleCase('R7', {
  securityDeposit: makeFact(15000),
  securityDepositRefundable: makeFact(true),
  promiseBinding: makeFact('unknown')
}, 'amber', 'deposit binding unknown');
runRuleCase('R7', {
  commitmentFee: makeFact(100)
}, 'red', 'commitmentFee 100');
runRuleCase('R7', {
  facilityFee: makeFact(100)
}, 'red', 'facilityFee 100');
runRuleCase('R7', {
  earnestMoneyAtPromise: makeFact(100)
}, 'red', 'earnestMoneyAtPromise 100');
runRuleCase('R7', {
  documentCostSplit: makeFact('all-on-client')
}, 'amber', 'documentCostSplit all-on-client');
runRuleCase('R7', {
  commitmentFee: makeFact(0),
  facilityFee: makeFact(0),
  securityDeposit: makeFact(0),
  earnestMoneyAtPromise: makeFact(0)
}, 'green', 'all fees zero');

// R8
runRuleCase('R8', {
  latePaymentTerm: makeFact('charity-undertaking'),
  charityDestinationStated: makeFact(true)
}, 'green', 'charity stated');
runRuleCase('R8', {
  latePaymentTerm: makeFact('none')
}, 'green', 'latePaymentTerm none');
runRuleCase('R8', {
  rescheduleFee: makeFact(true)
}, 'red', 'rescheduleFee true');
runRuleCase('R8', {
  latePaymentTerm: makeFact('added-to-debt')
}, 'red', 'added-to-debt');
runRuleCase('R8', {
  latePaymentTerm: makeFact('added-to-debt', 'ambiguous')
}, 'amber', 'added-to-debt ambiguous');
runRuleCase('R8', {
  latePaymentTerm: makeFact('bank-income')
}, 'red', 'bank-income');

// R9
runRuleCase('R9', {
  clientSoldItemToBankThenRepurchased: makeFact(true),
  renewalOrRefinanceOfSameItem: makeFact(null, 'missing')
}, 'red', 'sell-back true refinance missing');
runRuleCase('R9', {
  renewalOrRefinanceOfSameItem: makeFact(true)
}, 'red', 'refinance true');
runRuleCase('R9', {
  clientSoldItemToBankThenRepurchased: makeFact(false),
  renewalOrRefinanceOfSameItem: makeFact(false)
}, 'green', 'both false');
runRuleCase('R9', {
  clientSoldItemToBankThenRepurchased: makeFact(null, 'missing'),
  renewalOrRefinanceOfSameItem: makeFact(null, 'missing')
}, 'grey', 'both missing');

// GENERAL
runGeneralCase('missing state with confirmedBy set counts as available (R1)', function () {
  const f = clone(samples.clean);
  f.bankPurchaseDate = makeFact('2026-09-10', 'missing', 'Scholar A');
  f.possessionDate = makeFact('2026-09-14', 'missing', 'Scholar A');
  f.saleDate = makeFact('2026-09-16', 'missing', 'Scholar A');
  const flag = getRuleFlag(engine.evaluate(f, rulepack), 'R1');
  assert.strictEqual(flag, 'green');
  return flag;
}, 'green');

runGeneralCase('found state with value null produces grey (R3)', function () {
  const f = clone(samples.clean);
  f.clientSupplierPriorContract = makeFact(null, 'found', null);
  const flag = getRuleFlag(engine.evaluate(f, rulepack), 'R3');
  assert.strictEqual(flag, 'grey');
  return flag;
}, 'grey');

runGeneralCase('unknown extra fact ids are ignored', function () {
  const base = engine.evaluate(clone(samples.clean), rulepack);
  const f = clone(samples.clean);
  f.completelyUnknownExtraFact = makeFact('something', 'found', null);
  f.anotherExtraFlag = makeFact(true, 'ambiguous', null);
  const extra = engine.evaluate(f, rulepack);
  assert.deepStrictEqual(extra, base);
  return 'identical output';
}, 'identical output');

runGeneralCase('input is not mutated (deep-frozen matches unfrozen)', function () {
  const unfrozen = clone(samples.mixed);
  const unfrozenRes = engine.evaluate(unfrozen, rulepack);
  const frozen = deepFreeze(clone(samples.mixed));
  const frozenRes = engine.evaluate(frozen, rulepack);
  assert.deepStrictEqual(frozenRes, unfrozenRes);
  return 'no throw, equal output';
}, 'no throw, equal output');

runGeneralCase('facts {} gives itemsToResolve 10 and 6 planned', function () {
  const res = engine.evaluate({}, rulepack);
  assert.strictEqual(res.summary.itemsToResolve, 10);
  assert.strictEqual(res.summary.planned, 6);
  return 'itemsToResolve=' + res.summary.itemsToResolve + ',planned=' + res.summary.planned;
}, 'itemsToResolve=10,planned=6');

runGeneralCase('summary counts always sum to 16', function () {
  const inputs = [
    samples.clean,
    samples.r1Issue,
    samples.mixed,
    samples.sparse,
    {}
  ];
  const sums = inputs.map(function (inp) {
    const s = engine.evaluate(clone(inp), rulepack).summary;
    const total = s.green + s.red + s.amber + s.grey + s.planned;
    assert.strictEqual(total, 16);
    return total;
  });
  return sums.join(',');
}, '16,16,16,16,16');

// Printed tables
printResultTable('sample "mixed"', engine.evaluate(clone(samples.mixed), rulepack));
printResultTable('facts {}', engine.evaluate({}, rulepack));

console.log('');
console.log('---');
console.log('TOTAL: ' + (passed + failed) + ' | PASSED: ' + passed + ' | FAILED: ' + failed);
if (failures.length > 0) {
  console.log('FAILURES:');
  for (const fl of failures) {
    console.log('  - ' + fl.ruleId + ' | ' + fl.overrides + ' | expected=' + fl.expected + ' | actual=' + fl.actual);
  }
  process.exit(1);
}
