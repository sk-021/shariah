'use strict';

// Which AI service is asked, when the backup is used, and that keys never leak. No real network.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const GEMINI = 'TEST-GEMINI-KEY';
const GROQ = 'TEST-GROQ-KEY';
const good = (content) => new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }] }), { status: 200 });
const FACTS = '{"facts":{"costPrice":{"value":5000,"quote":"Cost price: AED 5,000.","state":"found"},"saleDate":{"value":"9 March 2026","quote":"sold on 9 March 2026","state":"found"}}}';

async function ask(env, replies) {
  const mod = await import(pathToFileURL(path.join(__dirname, '..', 'functions', 'extract.js')).href);
  const realFetch = globalThis.fetch;
  const realLog = console.log;
  const calls = [];
  let logged = '';
  console.log = (...args) => { logged += args.join(' '); };
  globalThis.fetch = async (url, options) => {
    calls.push({ service: String(url).includes('googleapis') ? 'gemini' : 'groq', auth: options.headers.authorization, body: JSON.parse(options.body) });
    return replies[calls.length - 1]();
  };
  try {
    const response = await mod.onRequestPost({
      env,
      request: new Request('https://site.example/extract', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"text":"Cost price: AED 5,000. sold on 9 March 2026"}' })
    });
    const raw = await response.text();
    assert.ok(!(raw + logged).includes(GEMINI) && !(raw + logged).includes(GROQ), 'keys must not leak');
    return { status: response.status, body: JSON.parse(raw), calls, order: calls.map((call) => call.service).join(' ') };
  } finally {
    globalThis.fetch = realFetch;
    console.log = realLog;
  }
}

async function main() {
  const both = { GEMINI_API_KEY: GEMINI, GROQ_API_KEY: GROQ };
  let r = await ask(both, [() => good(FACTS)]);
  assert.equal(r.order, 'gemini');
  assert.equal(r.calls[0].auth, 'Bearer ' + GEMINI);
  assert.equal(r.calls[0].body.model, 'gemini-3.5-flash-lite');
  assert.equal(r.body.model, 'gemini-3.5-flash-lite');
  assert.equal(r.body.facts.costPrice.value, 5000);
  assert.equal(r.body.facts.saleDate.value, '2026-03-09');

  r = await ask({ ...both, AI_PROVIDER: 'groq' }, [() => good(FACTS)]);
  assert.equal(r.order, 'groq', 'one setting changes the order');
  r = await ask({ GROQ_API_KEY: GROQ }, [() => good(FACTS)]);
  assert.equal(r.order, 'groq', 'works with the Groq key alone');

  const failure = (status, message) => () => new Response(JSON.stringify([{ error: { code: status, message } }]), { status });
  for (const status of [429, 500]) {
    r = await ask(both, [failure(status, 'failed ' + GEMINI), () => good(FACTS)]);
    assert.deepEqual([r.order, r.status], ['gemini groq', 200], 'backup after ' + status);
    assert.equal(r.calls[1].auth, 'Bearer ' + GROQ, 'each service gets only its own key');
  }
  const quick = { ...both, BUSY_WAIT_MS: '1' };
  r = await ask(quick, [failure(503, 'overloaded'), () => good(FACTS)]);
  assert.deepEqual([r.order, r.status], ['gemini gemini', 200], 'a busy moment gets one more try');
  r = await ask(quick, [failure(503, 'overloaded'), failure(503, 'overloaded'), failure(413, 'too large')]);
  assert.deepEqual([r.order, r.status, r.body.upstreamStatus], ['gemini gemini groq', 502, 503]);
  r = await ask(both, [() => { throw new Error('network down'); }, () => good(FACTS)]);
  assert.deepEqual([r.order, r.status], ['gemini groq', 200]);
  r = await ask(both, [failure(429, 'quota used'), failure(413, 'too large')]);
  assert.deepEqual([r.order, r.status, r.body.upstreamMessage], ['gemini groq', 429, 'quota used'], 'first error is shown');

  r = await ask(both, [failure(400, 'schema has too many states'), () => good('```json\n' + FACTS + '\n```')]);
  assert.deepEqual([r.order, r.status, r.body.facts.costPrice.value], ['gemini gemini', 200, 5000], 'plain form after a refused schema');
  assert.equal(r.calls[1].body.response_format.type, 'json_object');
  assert.ok(r.calls[1].body.messages[0].content.includes('breachCompensationBasis: one of actual-damage'));
  r = await ask({ GEMINI_API_KEY: GEMINI }, [failure(400, 'API key not valid')]);
  assert.deepEqual([r.order, r.status], ['gemini', 502], 'a bad key is not retried');

  r = await ask({ ...both, GEMINI_MODEL: 'AIzaSECRET' }, []);
  assert.deepEqual([r.calls.length, r.status], [0, 500], 'a key pasted as the model name is refused');
  r = await ask({}, []);
  assert.equal(r.body.mode, 'dummy');
}

main().then(() => console.log('PASS: AI service order, backup, plain form and key safety'), (error) => {
  console.error(error);
  process.exit(1);
});
