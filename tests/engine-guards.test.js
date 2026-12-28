'use strict';

// False greens and wrong AI values found in the 24 Dec 2026 attack test. Each case must stay closed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const engine = require('../engine/engine.js');
const rulepack = require('../engine/rulepack.js');
const samples = require('../engine/samples.json');

const found = (value) => ({ value, quote: 'synthetic quote', locator: 'p.1', confidence: 1, state: 'found' });
const missing = { value: null, quote: '', locator: '', confidence: 0, state: 'missing' };
function flag(ruleId, changes) {
  const facts = JSON.parse(JSON.stringify(samples.clean));
  Object.assign(facts, changes);
  return engine.evaluate(facts, rulepack).rules.find((rule) => rule.id === ruleId).flag;
}

for (const id of ['R1', 'R5', 'R7', 'R10']) assert.equal(flag(id, {}), 'green', id + ' baseline');
assert.equal(flag('R7', { securityDeposit: missing }), 'grey');
assert.equal(flag('R7', { documentCostSplit: missing }), 'grey');
assert.equal(flag('R7', { commitmentFee: found(-5) }), 'amber');
assert.equal(flag('R7', { facilityFee: found('none') }), 'amber');
assert.equal(flag('R1', { possessionEvidence: missing }), 'amber');
assert.equal(flag('R1', { saleDate: found('2062-10-09') }), 'amber');
assert.equal(flag('R5', { promiseEssentialTerms: found('ok') }), 'amber');
assert.equal(flag('R10', { supplierClientOwnershipPct: found(150) }), 'amber');
assert.equal(flag('R10', { supplierClientOwnershipPct: found(50.5) }), 'red');

const doc = 'The \u201Cnet\u201D purchase\u00A0cost \u2013 the bank\u2019s o\uFB03ce \u2013 is AED 210,000.';
assert.ok(engine.verifyQuote('"net" purchase cost - the bank\'s office - is AED 210,000', doc), 'typing differences must not drop a real quote');
assert.ok(!engine.verifyQuote('AED 210,001', doc));

// Both seen on the live site with B-mixed.pdf, where lines break inside words and numbers.
const wrapped = 'after the bank acquires possessio n. two PK-02 units, cost AED 3 20000, profit AED 32000';
assert.ok(engine.verifyQuote('after the bank acquires possession.', wrapped), 'a line break inside a word must not drop a quote');
assert.ok(!engine.verifyQuote('after the bank acquired possession.', wrapped));
assert.ok(!engine.verifyQuote('profitAED', wrapped), 'short quotes keep their spacing');

const table = '| [Schedule A.2] | The net purchase cost is AED 210000. |';
assert.ok(engine.verifyQuote('Schedule A.2 The net purchase cost is AED 210000.', table), 'table marks must not drop a quote');
assert.ok(!engine.verifyQuote('Schedule A.2 The net purchase cost is AED 210001.', table));

const spec = Object.fromEntries(rulepack.facts.map((fact) => [fact.id, fact]));
const ok = (id, value, quote) => assert.equal(engine.checkValueAgainstQuote(spec[id], value, quote), '', id + ' | ' + quote);
const bad = (id, value, quote) => assert.notEqual(engine.checkValueAgainstQuote(spec[id], value, quote), '', id + ' | ' + quote);
ok('costPrice', 1200000, 'AED 1.2 million');
ok('costPrice', 500000, '\u0665\u0660\u0660\u066C\u0660\u0660\u0660 \u062F\u0631\u0647\u0645');
ok('commitmentFee', 0, 'No commitment fee applies.');
ok('saleDate', '2026-09-16', 'this 16th day of September 2026');
ok('saleDate', '2026-10-25', 'signed on 25/10/2026');
bad('earnestMoneyAtPromise', 40000, 'lodged Dhs 40,000 as hamish jiddiyyah');
ok('earnestMoneyAtPromise', 40000, 'paid Dhs 40,000 as urbun');
ok('securityDeposit', 40000, 'lodged Dhs 40,000 as hamish jiddiyyah');
ok('currency', 'AED', 'All amounts in UAE Dirhams');
bad('costPrice', 999999, 'The cost is AED 210,000.');
bad('profitAmount', 10, 'profit of 10% on cost');
bad('commitmentFee', 0, 'Fee of AED 1,200');
bad('saleDate', '2026-10-09', 'signed on 09/10/2026');
bad('saleDate', '2026-12-31', 'signed on 13 January 2026');
bad('currency', 'USD', 'All amounts in AED');
bad('customerName', 'Acme LLC', 'Buyer: Beta Trading');
bad('saleContractSeparate', true, 'the');

ok('promiseEssentialTerms', 'two PK-02 units, cost AED 320000, profit AED 32000', 'two PK-02 units, cost AED 320000, profit AED 32000');
bad('promiseEssentialTerms', 'two PK-02 units, cost AED 32000, profit AED 32000', 'two PK-02 units, cost AED 3 20000, profit AED 32000');
bad('promiseEssentialTerms', 'cost AED 32000', 'cost AED 320000');

// Found on the live site, 25 Dec 2026, with a realistic contract and an Arabic one.
bad('breachCompensationBasis', 'actual-damage', "pays the Bank the shortfall on resale and the Bank's lost profit");
ok('breachCompensationBasis', 'actual-damage', 'actual loss only, excluding lost profit');
ok('breachCompensationBasis', 'includes-lost-profit', "the Bank's lost profit");
bad('clientSupplierPriorContract', 'none', 'The customer owns 60% of the supplier.');
ok('clientSupplierPriorContract', 'none', 'The Client has never signed any purchase agreement');
ok('supplierRelationToClient', 'none', 'an unrelated dealer');
ok('indexLinkedAtSale', false, 'The sale price is fixed.');
ok('boughtFromClientOrAgent', false, 'Bank bought the trucks from the dealer');
bad('boughtFromClientOrAgent', false, 'Bank bought the trucks');
bad('profitDisclosedSeparately', false, 'Profit: Dhs 96,000 (12% flat).');
ok('commitmentFee', 0, 'لا يتقاضى البنك رسوم ارتباط');
bad('commitmentFee', 0, 'يتقاضى البنك رسوم ارتباط');
ok('bankPurchaseDate', '2026-03-08', 'بتاريخ ٨ مارس ٢٠٢٦');
bad('bankPurchaseDate', '2026-03-09', 'بتاريخ ٨ مارس ٢٠٢٦');
const norm = (id, value) => engine.normalizeFactValue(spec[id], value);
assert.equal(norm('saleDate', '9 March 2026'), '2026-03-09');
assert.equal(norm('saleDate', '3rd March 2026'), '2026-03-03');
assert.equal(norm('saleDate', '٨ مارس ٢٠٢٦'), '2026-03-08');
assert.equal(norm('saleDate', '01/02/2026'), '2026-02-01');
assert.equal(norm('saleDate', 'soon'), 'soon');
bad('saleDate', '2026-02-01', 'signed on 01/02/2026');
assert.equal(norm('currency', 'Dhs'), 'AED');
assert.equal(norm('currency', 'درهم'), 'AED');
assert.equal(norm('currency', 'BHD'), 'BHD');

async function tooLarge(limitText) {
  const mod = await import(pathToFileURL(path.join(__dirname, '..', 'functions', 'extract.js')).href);
  const realFetch = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (_url, options) => {
    asked.push(JSON.parse(options.body).max_tokens);
    if (asked.length === 1) return new Response(JSON.stringify({ error: { message: limitText, code: 'rate_limit_exceeded' } }), { status: 413 });
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"facts":{}}' } }] }), { status: 200 });
  };
  try {
    const response = await mod.onRequestPost({
      env: { GROQ_API_KEY: 'TEST-KEY-NOT-REAL', RELAY_MODE: 'live' },
      request: new Request('https://site.example/extract', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"text":"Cost AED 5."}' })
    });
    return { status: response.status, asked };
  } finally {
    globalThis.fetch = realFetch;
  }
}

async function relay() {
  assert.deepEqual(await tooLarge('Request too large: Limit 8000, Requested 8080, please'), { status: 200, asked: [5000, 4820] });
  assert.deepEqual(await tooLarge('Request too large: Limit 8000, Requested 12000, please'), { status: 413, asked: [5000] });
  assert.deepEqual(await tooLarge('Limit 8000, Requested 9200,'), { status: 200, asked: [5000, 3700] });
  assert.deepEqual(await tooLarge('Limit 8000, Requested 9201,'), { status: 413, asked: [5000] });
  assert.deepEqual(await tooLarge('Request too large'), { status: 413, asked: [5000] });

  const mod = await import(pathToFileURL(path.join(__dirname, '..', 'functions', 'extract.js')).href);
  const realFetch = globalThis.fetch;
  let sent = '';
  globalThis.fetch = async (_url, options) => {
    sent = options.body;
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"facts":{}}' } }] }), { status: 200 });
  };
  const call = (origin) => mod.onRequestPost({
    env: { GROQ_API_KEY: 'TEST-KEY-NOT-REAL', RELAY_MODE: 'live' },
    request: new Request('https://site.example/extract', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}) },
      body: JSON.stringify({ text: 'Cost price: AED 5.', filename: 'Private Customer Name.pdf' })
    })
  });
  try {
    assert.equal((await call('https://other.example')).status, 403, 'another website must not use the relay');
    assert.equal(sent, '', 'a refused request must not reach the AI service');
    assert.equal((await call('https://site.example')).status, 200);
    assert.ok(sent.includes('Cost price: AED 5.') && !sent.includes('Private Customer Name'), 'the file name must not reach the AI service');
  } finally {
    globalThis.fetch = realFetch;
  }
}

relay().then(() => console.log('PASS: engine guards, value checks and relay origin'), (error) => {
  console.error(error);
  process.exit(1);
});
