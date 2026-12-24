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

const spec = Object.fromEntries(rulepack.facts.map((fact) => [fact.id, fact]));
const ok = (id, value, quote) => assert.equal(engine.checkValueAgainstQuote(spec[id], value, quote), '', id + ' | ' + quote);
const bad = (id, value, quote) => assert.notEqual(engine.checkValueAgainstQuote(spec[id], value, quote), '', id + ' | ' + quote);
ok('costPrice', 1200000, 'AED 1.2 million');
ok('costPrice', 500000, '\u0665\u0660\u0660\u066C\u0660\u0660\u0660 \u062F\u0631\u0647\u0645');
ok('commitmentFee', 0, 'No commitment fee applies.');
ok('saleDate', '2026-09-16', 'this 16th day of September 2026');
ok('saleDate', '2026-10-25', 'signed on 25/10/2026');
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

async function relay() {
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
