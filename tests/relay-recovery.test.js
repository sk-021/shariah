'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const rulepack = require('../engine/rulepack.js');

const TEXT = 'Deal Reference: SYN-2026-001. Cost price: AED 500,000.';

function fullAnswer() {
  const facts = {};
  for (const fact of rulepack.facts) {
    facts[fact.id] = { value: null, quote: '', locator: '', confidence: 0, state: 'missing' };
  }
  facts.dealRef = { value: 'SYN-2026-001', quote: 'Deal Reference: SYN-2026-001', locator: 'p.1 {a}', confidence: 0.9, state: 'found' };
  facts.costPrice = { value: 500000, quote: 'Cost price: AED 500,000.', locator: 'p.1', confidence: 0.9, state: 'found' };
  return { facts };
}

async function main() {
  const mod = await import(pathToFileURL(path.join(__dirname, '..', 'functions', 'extract.js')).href);
  const realFetch = globalThis.fetch;
  const realLog = console.log;

  async function relay(failedGeneration) {
    globalThis.fetch = async () => new Response(JSON.stringify({
      error: { message: 'schema', code: 'json_validate_failed', failed_generation: failedGeneration }
    }), { status: 400, headers: { 'content-type': 'application/json' } });
    console.log = () => {};
    try {
      const resp = await mod.onRequestPost({
        env: { GROQ_API_KEY: 'TEST-KEY-NOT-REAL', RELAY_MODE: 'live' },
        request: new Request('http://localhost/extract', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: TEXT, filename: 'a.txt' })
        })
      });
      return { status: resp.status, body: await resp.json() };
    } finally {
      globalThis.fetch = realFetch;
      console.log = realLog;
    }
  }

  // Wrong enum value: the record is dropped to missing, the rest survives.
  const badEnum = fullAnswer();
  badEnum.facts.promiseType = { value: 'one-sided', quote: 'x', locator: '', confidence: 1, state: 'found' };
  let res = await relay(JSON.stringify(badEnum));
  assert.equal(res.status, 200);
  assert.equal(res.body.recovered, true);
  assert.equal(res.body.facts.costPrice.value, 500000);
  assert.equal(res.body.facts.promiseType.state, 'missing');
  assert.equal(Object.keys(res.body.facts).length, rulepack.facts.length);

  // Cut off near the end: complete records are kept, the broken one is missing.
  const whole = JSON.stringify(fullAnswer());
  res = await relay(whole.slice(0, whole.length - 40));
  assert.equal(res.status, 200);
  assert.equal(res.body.facts.dealRef.value, 'SYN-2026-001');
  assert.equal(res.body.facts.dealRef.locator, 'p.1 {a}');
  assert.equal(res.body.facts[rulepack.facts[rulepack.facts.length - 1].id].state, 'missing');

  // Extra keys never pass through.
  const extra = fullAnswer();
  extra.facts.costPrice.flag = 'green';
  extra.facts.madeUp = { value: 1, state: 'found' };
  res = await relay(JSON.stringify(extra));
  assert.ok(!('flag' in res.body.facts.costPrice) && !('madeUp' in res.body.facts));

  // Under half readable: still an error, as before.
  res = await relay(whole.slice(0, 600));
  assert.equal(res.status, 502);
  assert.equal(res.body.upstreamCode, 'json_validate_failed');
  res = await relay('');
  assert.equal(res.status, 502);

  console.log('PASS: rejected model answers are recovered safely or reported');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
