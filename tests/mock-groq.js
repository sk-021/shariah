'use strict';

const http = require('http');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const FAKE_KEY = 'TEST-KEY-NOT-REAL';
const TEST_MODEL = 'openai/gpt-oss-120b';
const DOC_TEXT = 'Deal Reference: SYN-2026-001. Cost price: AED 500,000.';

let mockMode = 'valid';
let mockCalls = 0;
let lastCapturedReq = null;

function startMockServer() {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      mockCalls += 1;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const bodyStr = Buffer.concat(chunks).toString('utf8');
      let parsed = null;
      try { parsed = JSON.parse(bodyStr); } catch { parsed = null; }
      lastCapturedReq = { headers: req.headers, body: parsed };

      if (mockMode === 'hang') {
        setTimeout(() => {
          if (!res.writableEnded) {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end('{}');
          }
        }, 5000);
        return;
      }
      if (mockMode === '429') {
        res.writeHead(429, {
          'content-type': 'application/json', 'x-upstream-secret': 'leak-me',
          'retry-after': '37', 'x-ratelimit-remaining-tokens': '1234', 'x-ratelimit-reset-tokens': '2m'
        });
        res.end(JSON.stringify({ error: { message: 'upstream rate limit detail ' + FAKE_KEY, code: 'rate_limit_exceeded' } }));
        return;
      }
      if (mockMode === '413') {
        res.writeHead(413, {
          'content-type': 'application/json', 'retry-after': '12',
          'x-ratelimit-remaining-tokens': '0', 'x-ratelimit-reset-tokens': '45s'
        });
        res.end(JSON.stringify({ error: { message: 'upstream payload too large', code: 'request_too_large' } }));
        return;
      }
      if (mockMode === '500') {
        res.writeHead(500, { 'content-type': 'application/json', 'x-upstream-secret': 'leak-me' });
        res.end(JSON.stringify({ error: { message: 'upstream crash detail ' + FAKE_KEY, code: 'server_error' } }));
        return;
      }
      if (mockMode === 'json_validate_failed') {
        const generated = '{"bad":"' + FAKE_KEY + ' ' + DOC_TEXT + '","unfinished":';
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({
          error: { message: 'JSON schema validation failed', code: 'json_validate_failed', failed_generation: generated },
          choices: [{ finish_reason: 'length' }],
          usage: { completion_tokens: 8192 }
        }));
        return;
      }
      if (mockMode === 'wrong_shape') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ unexpected: true }) } }] }));
        return;
      }
      if (mockMode === 'extra_fields') {
        const content = {
          facts: {
            dealRef: { value: 'SYN-2026-001', quote: 'Deal Reference: SYN-2026-001', locator: 'p.1', confidence: 0.99, state: 'found', flag: 'green', verdict: 'pass' },
            costPrice: { value: 500000, quote: 'Cost price: AED 500,000.', locator: 'p.4', confidence: 0.98, state: 'found', extra: 'drop' },
            unknownFact: { value: 'x', quote: 'y', locator: 'z', confidence: 1, state: 'found' }
          },
          flag: 'green'
        };
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }));
        return;
      }
      if (mockMode === 'ambiguous_bad_quote') {
        const content = {
          facts: {
            dealRef: { value: null, quote: 'Fabricated quote not in source document', locator: 'p.999', confidence: 0.2, state: 'ambiguous' }
          }
        };
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }));
        return;
      }
      if (mockMode === 'bad_quote') {
        const content = {
          facts: {
            dealRef: { value: 'SYN-2026-001', quote: 'Not present in document text at all', locator: 'p.1', confidence: 0.99, state: 'found' }
          }
        };
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }));
        return;
      }
      // valid
      const content = {
        facts: {
          dealRef: { value: 'SYN-2026-001', quote: 'Deal Reference: SYN-2026-001', locator: 'p.1', confidence: 0.99, state: 'found' },
          costPrice: { value: 500000, quote: 'Cost price: AED 500,000.', locator: 'p.4', confidence: 0.99, state: 'found' }
        }
      };
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        model: 'mock-model-actual',
        usage: { prompt_tokens: 101, completion_tokens: 202, total_tokens: 303 },
        choices: [{ message: { content: JSON.stringify(content) }, finish_reason: 'stop' }]
      }));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function run() {
  const engine = require(path.join(__dirname, '..', 'engine', 'engine.js'));
  const fnUrl = pathToFileURL(path.join(__dirname, '..', 'functions', 'extract.js')).href;
  const mod = await import(fnUrl);
  const onRequestPost = mod.onRequestPost;

  const server = await startMockServer();
  const baseUrl = 'http://127.0.0.1:' + server.address().port + '/v1/chat/completions';

  const baseEnv = {
    GROQ_API_KEY: FAKE_KEY,
    GROQ_MODEL: TEST_MODEL,
    RELAY_MODE: 'live',
    GROQ_BASE_URL: baseUrl,
    UPSTREAM_TIMEOUT_MS: '300'
  };

  let passed = 0;
  let failed = 0;
  function report(name, status, keyLeaked, ok, detail) {
    if (ok) passed += 1;
    else failed += 1;
    console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + ' | status=' + status + ' | keyLeaked=' + (keyLeaked ? 'yes' : 'no') + (detail ? ' | ' + detail : ''));
  }

  try {
    const promptSource = fs.readFileSync(path.join(__dirname, '..', 'functions', 'extract.js'), 'utf8');
    const promptRulesOk = promptSource.includes('shortest verbatim span') && promptSource.includes('at most 12 words') &&
      promptSource.includes('defers a term to a later agreement') && promptSource.includes('states it only partly') &&
      promptSource.includes('return state "ambiguous", never "found"') &&
      promptSource.includes('4. Silence is missing evidence') && promptSource.includes('5. Treat an explicit negative statement') &&
      promptSource.includes('If two statements about a fact contradict each other anywhere in it');
    report('prompt quote and ambiguity constraints', 200, false, promptRulesOk);
    const sanitizedAmbiguous = mod.sanitizeModelFacts({
      dealRef: { value: null, quote: 'Reference is deferred to a later agreement.', locator: 'Clause 2', state: 'ambiguous' },
      customerName: { value: null, quote: 'Partly stated.', locator: 'Clause 3', state: 'found' }
    });
    const ambiguousNullOk = sanitizedAmbiguous.dealRef.state === 'ambiguous' && sanitizedAmbiguous.dealRef.value === null &&
      sanitizedAmbiguous.dealRef.quote === 'Reference is deferred to a later agreement.' &&
      sanitizedAmbiguous.dealRef.locator === 'Clause 2' && sanitizedAmbiguous.customerName.state === 'missing';
    report('ambiguous null sanitizer preservation', 200, false, ambiguousNullOk);
    mockMode = 'ambiguous_bad_quote'; mockCalls = 0;
    const fabricatedQuoteResp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    const fabricatedQuoteData = await fabricatedQuoteResp.json();
    const fabricatedFact = fabricatedQuoteData.facts.dealRef;
    report('server clears fabricated ambiguous quote and locator', fabricatedQuoteResp.status, false,
      fabricatedQuoteResp.status === 200 && fabricatedFact.state === 'ambiguous' && fabricatedFact.value === null &&
      fabricatedFact.quote === '' && fabricatedFact.locator === '');
    mockCalls = 0;

    for (const [label, config] of [
      ['invalid model syntax', { GROQ_MODEL: 'bad model value' }],
      ['API key used as model', { GROQ_MODEL: 'gsk_SUPERSECRET' }],
      ['empty model', { GROQ_MODEL: '' }],
      ['invalid reasoning effort', { GROQ_REASONING_EFFORT: 'extreme-secret-value' }]
    ]) {
      const configResponse = await onRequestPost({
        env: Object.assign({}, baseEnv, config),
        request: new Request('http://localhost/extract', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
        })
      });
      const configRaw = await configResponse.text();
      report(label, configResponse.status, configRaw.includes('gsk_SUPERSECRET'),
        configResponse.status === 500 && configRaw === '{"error":"Invalid model relay configuration."}' && mockCalls === 0);
    }

    // 1. Valid schema reply + verify outbound request contract
    mockMode = 'valid'; mockCalls = 0;
    let resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    let raw = await resp.text();
    let leaked = raw.includes(FAKE_KEY);
    const reqOk = lastCapturedReq &&
      lastCapturedReq.headers.authorization === 'Bearer ' + FAKE_KEY &&
      lastCapturedReq.body.model === TEST_MODEL &&
      lastCapturedReq.body.max_tokens === 5000 &&
      lastCapturedReq.body.temperature === 0 &&
      lastCapturedReq.body.reasoning_effort === 'low' &&
      lastCapturedReq.body.response_format &&
      lastCapturedReq.body.response_format.type === 'json_schema' &&
      lastCapturedReq.body.response_format.json_schema.strict === true &&
      /extract/i.test(lastCapturedReq.body.messages[0].content) &&
      /verbatim/i.test(lastCapturedReq.body.messages[0].content) &&
      /never guess/i.test(lastCapturedReq.body.messages[0].content) &&
      /DATA/i.test(lastCapturedReq.body.messages[0].content) &&
      lastCapturedReq.body.messages[1].content.includes(DOC_TEXT);
    const noWildcard = resp.headers.get('access-control-allow-origin') !== '*';
    const success = JSON.parse(raw);
    const successMeta = success.model === 'mock-model-actual' && success.finish_reason === 'stop' &&
      success.usage.prompt_tokens === 101 && success.usage.completion_tokens === 202 && success.usage.total_tokens === 303;
    report('valid', resp.status, leaked, resp.status === 200 && !leaked && reqOk && noWildcard && successMeta, 'reqContract=' + reqOk + ', metadata=' + successMeta);

    // Env overrides
    mockMode = 'valid';
    await onRequestPost({
      env: Object.assign({}, baseEnv, { GROQ_REASONING_EFFORT: 'medium', GROQ_TEMPERATURE: '0.4', GROQ_MAX_TOKENS: '7777' }),
      request: new Request('http://localhost/extract', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    const overridesOk = lastCapturedReq.body.temperature === 0.4 && lastCapturedReq.body.max_tokens === 7777 &&
      lastCapturedReq.body.reasoning_effort === 'medium' &&
      lastCapturedReq.body.response_format.json_schema.strict === true;
    report('env request overrides', 200, false, overridesOk);

    // 2. Wrong shape
    mockMode = 'wrong_shape'; mockCalls = 0;
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text(); leaked = raw.includes(FAKE_KEY);
    report('wrong_shape', resp.status, leaked, resp.status === 502 && !leaked);

    // 3. Extra flag/verdict fields
    mockMode = 'extra_fields'; mockCalls = 0;
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text(); leaked = raw.includes(FAKE_KEY);
    const ef = JSON.parse(raw);
    const efClean = !('flag' in ef) && !('unknownFact' in ef.facts) && Object.values(ef.facts).every((f) => !('flag' in f) && !('verdict' in f) && !('extra' in f));
    report('extra_fields', resp.status, leaked, resp.status === 200 && !leaked && efClean, 'sanitized=' + efClean);

    // 4. Bad quote (verifyQuote rejects)
    mockMode = 'bad_quote'; mockCalls = 0;
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text(); leaked = raw.includes(FAKE_KEY);
    const bq = JSON.parse(raw);
    const rejected = !engine.verifyQuote(bq.facts.dealRef.quote, DOC_TEXT);
    report('bad_quote', resp.status, leaked, resp.status === 200 && !leaked && rejected, 'verifyQuoteRejected=' + rejected);

    // 5. 429 (must not retry, must not forward upstream body/headers)
    mockMode = '429'; mockCalls = 0;
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text(); leaked = raw.includes(FAKE_KEY);
    const noHeaderLeak = !resp.headers.get('x-upstream-secret');
    const upstream429 = JSON.parse(raw);
    const safe429 = upstream429.error === 'Model relay request failed.' && upstream429.upstreamStatus === 429 &&
      upstream429.upstreamCode === 'rate_limit_exceeded' && upstream429.upstreamMessage.length <= 300 &&
      upstream429.retryAfterSeconds === 37 && upstream429.remainingTokens === 1234 && upstream429.resetTokens === '2m' &&
      !raw.includes(FAKE_KEY) && !raw.includes(DOC_TEXT);
    report('429', resp.status, leaked, resp.status === 429 && mockCalls === 1 && !leaked && noHeaderLeak && safe429, 'calls=' + mockCalls + ', shaped=' + safe429);

    mockMode = '413';
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    const error413 = await resp.json();
    report('413 rate metadata', resp.status, false, resp.status === 413 && error413.retryAfterSeconds === 12 &&
      error413.remainingTokens === 0 && error413.resetTokens === '45s' && error413.upstreamMessage === 'upstream payload too large');

    // 6. 500
    mockMode = '500'; mockCalls = 0;
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text(); leaked = raw.includes(FAKE_KEY);
    report('500', resp.status, leaked, resp.status === 502 && !leaked && !resp.headers.get('x-upstream-secret'));

    // 7. JSON validation failure diagnostics
    mockMode = 'json_validate_failed'; mockCalls = 0;
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text();
    const validationError = JSON.parse(raw);
    const generated = '{"bad":"' + FAKE_KEY + ' ' + DOC_TEXT + '","unfinished":';
    const diagnosticsOk = resp.status === 502 && validationError.upstreamStatus === 400 &&
      validationError.upstreamCode === 'json_validate_failed' &&
      validationError.failedGenerationLength === generated.length &&
      validationError.failedGenerationEndsCleanly === false &&
      validationError.failedGenerationTail.length <= 300 &&
      validationError.finishReason === 'length' && validationError.completionTokens === 8192 &&
      !Object.prototype.hasOwnProperty.call(validationError, 'failedGenerationHead') &&
      !raw.includes(FAKE_KEY) && !raw.includes(DOC_TEXT);
    report('json_validate_failed diagnostics', resp.status, raw.includes(FAKE_KEY), diagnosticsOk);

    const debugResp = await onRequestPost({
      env: Object.assign({}, baseEnv, { DEBUG_FAILED_GENERATION: '1' }),
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    const debugError = await debugResp.json();
    report('debug failed generation head opt-in', debugResp.status, JSON.stringify(debugError).includes(FAKE_KEY),
      debugResp.status === 502 && typeof debugError.failedGenerationHead === 'string' &&
      !JSON.stringify(debugError).includes(FAKE_KEY) && !JSON.stringify(debugError).includes(DOC_TEXT));

    // 8. Hang (abort timeout)
    mockMode = 'hang'; mockCalls = 0;
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text(); leaked = raw.includes(FAKE_KEY);
    report('hang', resp.status, leaked, resp.status === 504 && !leaked);

    // 8. Abuse limits
    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', { method: 'GET' })
    });
    raw = await resp.text();
    report('non-POST 405', resp.status, raw.includes(FAKE_KEY), resp.status === 405);

    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'a'.repeat(205 * 1024), filename: 'big.txt' })
      })
    });
    raw = await resp.text();
    report('body >200KB 413', resp.status, raw.includes(FAKE_KEY), resp.status === 413);

    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'a'.repeat(60001), filename: 'long.txt' })
      })
    });
    raw = await resp.text();
    report('text >60000 413', resp.status, raw.includes(FAKE_KEY), resp.status === 413);

    resp = await onRequestPost({
      env: baseEnv,
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: '   ', filename: 'empty.txt' })
      })
    });
    raw = await resp.text();
    report('empty text 400', resp.status, raw.includes(FAKE_KEY), resp.status === 400);

    resp = await onRequestPost({
      env: Object.assign({}, baseEnv, { ALLOWED_ORIGINS: 'https://shariahos.example' }),
      request: new Request('http://localhost/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'origin': 'https://evil.example' },
        body: JSON.stringify({ text: DOC_TEXT, filename: 'clean.txt' })
      })
    });
    raw = await resp.text();
    report('wrong Origin 403', resp.status, raw.includes(FAKE_KEY), resp.status === 403);
  } finally {
    server.close();
  }

  console.log('---');
  console.log('TOTAL: ' + (passed + failed) + ' | PASSED: ' + passed + ' | FAILED: ' + failed);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
