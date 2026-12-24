'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const engine = require('./engine.js');
const rulepack = require('./rulepack.js');
const samples = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8'));

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('PASS: ' + name);
  } catch (err) {
    failed += 1;
    console.log('FAIL: ' + name + ' -> ' + err.message);
  }
}

function flagsByRule(result) {
  const map = {};
  for (const r of result.rules) {
    map[r.id] = r.flag;
  }
  return map;
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function fact(value, state, confirmedBy) {
  return {
    value: value,
    quote: value === null || value === undefined ? '' : 'Synthetic quote: ' + String(value),
    locator: 'p.1 test',
    confidence: state === 'missing' ? 0 : 0.95,
    state: state || 'found',
    confirmedBy: confirmedBy || null
  };
}

const EXPECTED = {
  clean: {
    R1: 'green', R2: 'green', R3: 'green', R10: 'green', R4: 'green',
    R5: 'green', R6: 'green', R7: 'green', R8: 'green', R9: 'green',
    R11: 'planned', R12: 'planned', R13: 'planned', R14: 'planned', R15: 'planned', R16: 'planned'
  },
  r1Issue: {
    R1: 'red', R2: 'green', R3: 'green', R10: 'green', R4: 'green',
    R5: 'green', R6: 'green', R7: 'green', R8: 'green', R9: 'green',
    R11: 'planned', R12: 'planned', R13: 'planned', R14: 'planned', R15: 'planned', R16: 'planned'
  },
  mixed: {
    R1: 'green', R2: 'red', R3: 'green', R10: 'green', R4: 'green',
    R5: 'green', R6: 'green', R7: 'amber', R8: 'amber', R9: 'green',
    R11: 'planned', R12: 'planned', R13: 'planned', R14: 'planned', R15: 'planned', R16: 'planned'
  },
  sparse: {
    R1: 'grey', R2: 'grey', R3: 'grey', R10: 'grey', R4: 'grey',
    R5: 'grey', R6: 'grey', R7: 'grey', R8: 'grey', R9: 'grey',
    R11: 'planned', R12: 'planned', R13: 'planned', R14: 'planned', R15: 'planned', R16: 'planned'
  }
};

for (const sampleName of Object.keys(EXPECTED)) {
  test('sample "' + sampleName + '" matches expected flags', function () {
    const res = engine.evaluate(samples[sampleName], rulepack);
    const actual = flagsByRule(res);
    assert.deepStrictEqual(actual, EXPECTED[sampleName]);
    for (const r of res.rules) {
      if (r.flag === 'planned') {
        assert.strictEqual(r.label, 'Planned. Not checked.');
      } else {
        assert.strictEqual(r.label, rulepack.flagPolicy.labels[r.flag]);
      }
    }
    assert.strictEqual(
      res.summary.itemsToResolve,
      res.summary.red + res.summary.amber + res.summary.grey
    );
  });
}

test('refundable security deposit with binding promise is green, not red', function () {
  const f = clone(samples.clean);
  f.securityDeposit = fact(25000);
  f.securityDepositRefundable = fact(true);
  f.promiseBinding = fact('binding');
  const res = engine.evaluate(f, rulepack);
  const r7 = res.rules.find((r) => r.id === 'R7');
  assert.strictEqual(r7.flag, 'green');
});

test('earnest money, commitment fee, and facility fee trigger red on R7', function () {
  const f1 = clone(samples.clean);
  f1.earnestMoneyAtPromise = fact(5000);
  assert.strictEqual(engine.evaluate(f1, rulepack).rules.find((r) => r.id === 'R7').flag, 'red');

  const f2 = clone(samples.clean);
  f2.commitmentFee = fact(1000);
  assert.strictEqual(engine.evaluate(f2, rulepack).rules.find((r) => r.id === 'R7').flag, 'red');

  const f3 = clone(samples.clean);
  f3.facilityFee = fact(2000);
  assert.strictEqual(engine.evaluate(f3, rulepack).rules.find((r) => r.id === 'R7').flag, 'red');
});

test('charity undertaking with stated destination is green on R8', function () {
  const f = clone(samples.clean);
  f.latePaymentTerm = fact('charity-undertaking');
  f.charityDestinationStated = fact(true);
  const r8 = engine.evaluate(f, rulepack).rules.find((r) => r.id === 'R8');
  assert.strictEqual(r8.flag, 'green');
});

test('charity undertaking without destination is amber; added-to-debt and bank-income are red', function () {
  const f1 = clone(samples.clean);
  f1.latePaymentTerm = fact('charity-undertaking');
  delete f1.charityDestinationStated;
  assert.strictEqual(engine.evaluate(f1, rulepack).rules.find((r) => r.id === 'R8').flag, 'amber');

  const f2 = clone(samples.clean);
  f2.latePaymentTerm = fact('added-to-debt');
  assert.strictEqual(engine.evaluate(f2, rulepack).rules.find((r) => r.id === 'R8').flag, 'red');

  const f3 = clone(samples.clean);
  f3.latePaymentTerm = fact('bank-income');
  assert.strictEqual(engine.evaluate(f3, rulepack).rules.find((r) => r.id === 'R8').flag, 'red');
});

test('index mentioned at promise only with indexLinkedAtSale false is green on R2 with a note', function () {
  const f = clone(samples.clean);
  f.indexLinkedAtSale = fact(false);
  f.indexMentionedAtPromiseOnly = fact(true);
  const r2 = engine.evaluate(f, rulepack).rules.find((r) => r.id === 'R2');
  assert.strictEqual(r2.flag, 'green');
  assert.match(r2.reason, /promise stage only, which SS8 4\/6 allows/);
});

test('every implemented rule cites a known source and rests on T1 or T2', function () {
  const known = rulepack.sources.map((s) => s.id);
  for (const rule of rulepack.rules) {
    assert.ok(['T1', 'T2'].includes(rule.tier), rule.id + ' tier');
    assert.ok(Array.isArray(rule.uae), rule.id + ' must list its UAE basis');
    if (rule.tier === 'T1') assert.ok(rule.uae.length > 0, rule.id + ' is T1 but cites no UAE text');
    for (const u of rule.uae) {
      assert.ok(known.includes(u.source), rule.id + ' cites unknown source ' + u.source);
      assert.ok(u.ref && u.point, rule.id + ' source entry needs a reference and a point');
    }
  }
  for (const s of rulepack.sources) assert.ok(/^https:\/\//.test(s.url) && s.checked && s.status, s.id);
});

test('no user-facing engine text claims a ruling or names a scholar', function () {
  const text = JSON.stringify([
    engine.evaluate(samples.clean, rulepack), engine.evaluate(samples.mixed, rulepack),
    engine.evaluate(samples.r1Issue, rulepack), engine.evaluate({}, rulepack)
  ]).toLowerCase();
  for (const word of ['scholar', 'compliant', 'halal', 'haram', 'approved']) {
    assert.ok(!text.includes(word), 'found "' + word + '"');
  }
});

test('zero or negative amounts are amber on R2', function () {
  const f = clone(samples.clean);
  f.costPrice = fact(100000);
  f.profitAmount = fact(0);
  f.salePrice = fact(100000);
  assert.strictEqual(engine.evaluate(f, rulepack).rules.find((r) => r.id === 'R2').flag, 'amber');
});

test('missing needed fact makes the rule grey', function () {
  const f = clone(samples.clean);
  f.clientSupplierPriorContract = fact(null, 'missing');
  const r3 = engine.evaluate(f, rulepack).rules.find((r) => r.id === 'R3');
  assert.strictEqual(r3.flag, 'grey');
});

test('ambiguous fact makes the rule amber', function () {
  const f = clone(samples.clean);
  f.promiseType = fact('unilateral', 'ambiguous');
  const r4 = engine.evaluate(f, rulepack).rules.find((r) => r.id === 'R4');
  assert.strictEqual(r4.flag, 'amber');
});

test('red downgrades to amber when tier is T3 (modified rulepack)', function () {
  const modified = clone(rulepack);
  const r1Rule = modified.rules.find((r) => r.id === 'R1');
  r1Rule.tier = 'T3';
  const r1 = engine.evaluate(samples.r1Issue, modified).rules.find((r) => r.id === 'R1');
  assert.strictEqual(r1.flag, 'amber');
});

test('R5 is never red', function () {
  const r5Rule = rulepack.rules.find((r) => r.id === 'R5');
  assert.strictEqual(r5Rule.tier, 'T1');
  assert.deepStrictEqual(r5Rule.red, []);
  const variants = [
    clone(samples.clean),
    Object.assign(clone(samples.clean), { promiseEssentialTerms: fact('', 'missing') }),
    Object.assign(clone(samples.clean), { promiseEssentialTerms: fact('incomplete terms', 'ambiguous') })
  ];
  for (const v of variants) {
    const r5 = engine.evaluate(v, rulepack).rules.find((r) => r.id === 'R5');
    assert.notStrictEqual(r5.flag, 'red');
  }
});

test('verifyQuote returns true and false accurately', function () {
  const doc = 'The Bank   purchased the asset\non 2026-09-10 for AED 500,000.';
  assert.strictEqual(engine.verifyQuote('bank purchased the asset on 2026-09-10', doc), true);
  assert.strictEqual(engine.verifyQuote('  BANK\n  PURCHASED   the ASSET ', doc), true);
  assert.strictEqual(engine.verifyQuote('non-existent clause', doc), false);
  assert.strictEqual(engine.verifyQuote('', doc), false);
  assert.strictEqual(engine.verifyQuote('   ', doc), false);
  assert.strictEqual(engine.verifyQuote('asset', ''), false);
});

test('evaluate gives identical output when run twice on the same input', function () {
  const first = engine.evaluate(samples.mixed, rulepack);
  const second = engine.evaluate(samples.mixed, rulepack);
  assert.deepStrictEqual(first, second);
});

console.log('---');
console.log('TOTAL: ' + (passed + failed) + ' | PASSED: ' + passed + ' | FAILED: ' + failed);
if (failed > 0) {
  process.exit(1);
}
