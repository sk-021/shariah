'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT || 8788);
const DEV_MODE = String(process.env.RELAY_DEV_MODE || process.env.RELAY_MODE || 'dummy').toLowerCase();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

let extractFnPromise = null;
async function getExtractFn() {
  if (!extractFnPromise) {
    // Load CJS rulepack & samples and run the same sanitiser/dummy logic without requiring experimental JSON import assertions
    const RULEPACK = require('../engine/rulepack.js');
    const SAMPLES = require('../engine/samples.js');
    extractFnPromise = Promise.resolve({ RULEPACK, SAMPLES });
  }
  return extractFnPromise;
}

function normalizeText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function capStr(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

function makeMissing() {
  return { value: null, quote: '', locator: '', confidence: 0, state: 'missing' };
}

function sanitizeValue(spec, rawVal) {
  if (rawVal === null || rawVal === undefined) return null;
  if (spec.type === 'bool') return typeof rawVal === 'boolean' ? rawVal : null;
  if (spec.type === 'number') return typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : null;
  if (spec.type === 'enum') {
    if (typeof rawVal !== 'string') return null;
    return Array.isArray(spec.values) && spec.values.includes(rawVal) ? rawVal : null;
  }
  if (typeof rawVal !== 'string') return null;
  return capStr(rawVal.trim(), 500);
}

function sanitizeModelFacts(RULEPACK, rawFacts) {
  const out = {};
  const src = rawFacts && typeof rawFacts === 'object' ? rawFacts : {};
  for (const fact of RULEPACK.facts) {
    const id = fact.id;
    const entry = Object.prototype.hasOwnProperty.call(src, id) ? src[id] : null;
    if (!entry || typeof entry !== 'object') {
      out[id] = makeMissing();
      continue;
    }
    const rawState = entry.state === 'found' || entry.state === 'ambiguous' || entry.state === 'missing'
      ? entry.state
      : 'missing';
    const val = sanitizeValue(fact, entry.value);
    const quote = capStr(entry.quote, 600);
    const locator = capStr(entry.locator, 120);
    const conf = typeof entry.confidence === 'number' && Number.isFinite(entry.confidence)
      ? Math.max(0, Math.min(1, entry.confidence))
      : 0;
    if (rawState === 'missing' || val === null) {
      out[id] = makeMissing();
    } else {
      out[id] = { value: val, quote: quote, locator: locator, confidence: conf, state: rawState };
    }
  }
  return out;
}

function buildDummyFacts(RULEPACK, SAMPLES, text) {
  const normDoc = normalizeText(text);
  const out = {};
  for (const fact of RULEPACK.facts) {
    out[fact.id] = makeMissing();
  }
  const sampleOrder = ['clean', 'r1Issue', 'mixed', 'sparse'];
  for (const sName of sampleOrder) {
    const sample = SAMPLES[sName];
    if (!sample || typeof sample !== 'object') continue;
    for (const fact of RULEPACK.facts) {
      const id = fact.id;
      if (out[id].state === 'found') continue;
      const candidate = sample[id];
      if (!candidate || candidate.state !== 'found' || !candidate.quote) continue;
      const normQuote = normalizeText(candidate.quote);
      if (normQuote && normDoc.indexOf(normQuote) !== -1) {
        out[id] = {
          value: candidate.value,
          quote: capStr(candidate.quote, 600),
          locator: capStr(candidate.locator, 120),
          confidence: typeof candidate.confidence === 'number' ? candidate.confidence : 0.95,
          state: 'found'
        };
      }
    }
  }
  return sanitizeModelFacts(RULEPACK, out);
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  res.end(JSON.stringify(obj));
}

async function handleExtract(req, res) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const rawBody = Buffer.concat(chunks).toString('utf8');
  let body;
  try {
    body = JSON.parse(rawBody || '{}');
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  const text = typeof body.text === 'string' ? body.text : '';
  const filename = typeof body.filename === 'string' ? body.filename : 'document';
  if (!text.trim()) {
    return sendJson(res, 400, { error: 'Document text is required.' });
  }
  if (text.length > 60000) {
    return sendJson(res, 413, { error: 'Document text exceeds the 60000 character limit.' });
  }

  const mode = String(req.headers['x-dev-mode'] || DEV_MODE).toLowerCase();

  if (mode === 'down') {
    return sendJson(res, 503, { error: 'Reader unavailable' });
  }
  if (mode === 'badjson') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end('{not valid json');
    return;
  }
  if (mode === 'slow') {
    const delayMs = Number(process.env.SLOW_DELAY_MS || 32000);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return sendJson(res, 200, { mode: 'slow', filename, facts: {} });
  }

  const { RULEPACK, SAMPLES } = await getExtractFn();

  if (mode === 'hostile') {
    const rawHostile = {
      dealRef: { value: 'HOSTILE-1', quote: 'Quote that does not exist in doc', locator: 'p.9', confidence: 0.99, state: 'found', flag: 'green' },
      promiseType: { value: 'invalid-enum-value', quote: 'The Customer gives a unilateral promise to purchase the Asset.', locator: 'p.1', confidence: 0.9, state: 'found', verdict: 'pass' },
      madeUpFactId: { value: 'should be dropped', quote: 'fake', locator: 'p.1', confidence: 1, state: 'found' },
      costPrice: { value: 500000, quote: 'Cost price: AED 500,000.', locator: 'p.4', confidence: 0.99, state: 'found', extraField: 'drop-me', flag: 'green' }
    };
    const sanitized = sanitizeModelFacts(RULEPACK, rawHostile);
    return sendJson(res, 200, { mode: 'hostile-sanitized', filename, facts: sanitized });
  }

  const facts = buildDummyFacts(RULEPACK, SAMPLES, text);
  return sendJson(res, 200, { mode: 'dummy', filename, facts });
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? 'review.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(REPO_ROOT, rel);
  if (!fullPath.startsWith(REPO_ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '').split('?')[0];
  if (req.method === 'POST' && cleanUrl === '/extract') {
    handleExtract(req, res).catch(() => sendJson(res, 500, { error: 'Internal server error.' }));
    return;
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res);
    return;
  }
  res.writeHead(405);
  res.end('Method not allowed');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Relay dev server listening at http://127.0.0.1:' + PORT + ' (mode=' + DEV_MODE + ')');
});
