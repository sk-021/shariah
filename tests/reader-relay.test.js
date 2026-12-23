'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const http = require('http');
const { spawn } = require('child_process');

const REPO = path.join(__dirname, '..');
const FIX_DIR = path.join(__dirname, 'fixtures');

const rulepack = require(path.join(REPO, 'engine', 'rulepack.js'));
const engine = require(path.join(REPO, 'engine', 'engine.js'));
const samples = require(path.join(REPO, 'engine', 'samples.js'));
const reader = require(path.join(REPO, 'reader', 'extract.js'));

let passed = 0;
let failed = 0;

function check(name, ok, detail) {
  if (ok) {
    passed += 1;
    console.log('PASS: ' + name + (detail ? ' | ' + detail : ''));
  } else {
    failed += 1;
    console.log('FAIL: ' + name + (detail ? ' | ' + detail : ''));
  }
}

function postExtract(port, payload, devMode) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const headers = {
      'content-type': 'application/json',
      'content-length': Buffer.byteLength(body)
    };
    if (devMode) headers['x-dev-mode'] = devMode;
    const req = http.request({
      host: '127.0.0.1',
      port: port,
      path: '/extract',
      method: 'POST',
      headers: headers
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({ status: res.statusCode, raw: Buffer.concat(chunks).toString('utf8') });
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function main() {
  const ambiguousNoQuote = reader.normalizeRelayFact({ value: null, quote: '', locator: 'Clause 1', state: 'ambiguous' }, (quote) => engine.verifyQuote(quote, ''));
  const validAmbiguousQuote = reader.normalizeRelayFact({ value: null, quote: 'Deal Reference: SYN-2026-001', locator: 'p.1', state: 'ambiguous' }, (quote) => engine.verifyQuote(quote, 'Deal Reference: SYN-2026-001'));
  const invalidAmbiguousQuote = reader.normalizeRelayFact({ value: null, quote: 'fabricated quote', locator: 'p.999', state: 'ambiguous' }, (quote) => engine.verifyQuote(quote, 'Deal Reference: SYN-2026-001'));
  check('Ambiguous null survives client quote validation with or without quote',
    ambiguousNoQuote && ambiguousNoQuote.state === 'ambiguous' && ambiguousNoQuote.value === null && ambiguousNoQuote.quote === '' && ambiguousNoQuote.locator === '' &&
    validAmbiguousQuote && validAmbiguousQuote.state === 'ambiguous' && validAmbiguousQuote.quote === 'Deal Reference: SYN-2026-001' &&
    invalidAmbiguousQuote && invalidAmbiguousQuote.state === 'ambiguous' && invalidAmbiguousQuote.value === null &&
    invalidAmbiguousQuote.quote === '' && invalidAmbiguousQuote.locator === '');

  // 1. Reader error handling checks
  const resEmpty = await reader.extract({ name: 'empty.txt', size: 0, arrayBuffer: async () => new ArrayBuffer(0) });
  check('Reader rejects empty file', !resEmpty.ok && resEmpty.error.code === 'empty', resEmpty.error && resEmpty.error.code);

  const resBig = await reader.extract({ name: 'big.txt', size: 6 * 1024 * 1024, arrayBuffer: async () => new ArrayBuffer(10) });
  check('Reader rejects file > 5MB', !resBig.ok && resBig.error.code === 'too_large', resBig.error && resBig.error.code);

  const resBad = await reader.extract({ name: 'notes.csv', size: 100, arrayBuffer: async () => new ArrayBuffer(10) });
  check('Reader rejects unsupported type', !resBad.ok && resBad.error.code === 'unsupported', resBad.error && resBad.error.code);

  // 2. Reader on clean.txt and fee-free.txt
  const cleanTxtBuf = fs.readFileSync(path.join(FIX_DIR, 'clean.txt'));
  const cleanTxtExt = await reader.extract({
    name: 'clean.txt',
    size: cleanTxtBuf.length,
    arrayBuffer: async () => cleanTxtBuf.buffer.slice(cleanTxtBuf.byteOffset, cleanTxtBuf.byteOffset + cleanTxtBuf.byteLength)
  });
  check('Reader extracts clean.txt with line locators',
    cleanTxtExt.ok && cleanTxtExt.segments.length > 0 && cleanTxtExt.segments[0].locator === 'line 1',
    'segments=' + cleanTxtExt.segments.length);

  const feeFreeBuf = fs.readFileSync(path.join(FIX_DIR, 'fee-free.txt'));
  const feeFreeExt = await reader.extract({
    name: 'fee-free.txt',
    size: feeFreeBuf.length,
    arrayBuffer: async () => feeFreeBuf.buffer.slice(feeFreeBuf.byteOffset, feeFreeBuf.byteOffset + feeFreeBuf.byteLength)
  });
  check('Reader extracts fee-free.txt', feeFreeExt.ok, 'segments=' + feeFreeExt.segments.length);

  // 3. Start relay/dev-server.js on ephemeral port and test dummy, fee-free, hostile, down, badjson
  const PORT = 8791;
  const child = spawn(process.execPath, [path.join(REPO, 'relay', 'dev-server.js')], {
    env: Object.assign({}, process.env, { PORT: String(PORT), RELAY_DEV_MODE: 'dummy' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });

  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('dev-server startup timeout')), 5000);
    child.stdout.on('data', (d) => {
      if (String(d).includes('listening')) {
        clearTimeout(t);
        resolve();
      }
    });
    child.on('exit', (code) => {
      clearTimeout(t);
      reject(new Error('dev-server exited early: ' + code));
    });
  });

  try {
    // Dummy mode on clean.txt -> R1-R10 all green
    const dummyResp = await postExtract(PORT, { text: cleanTxtExt.text, filename: 'clean.txt' }, 'dummy');
    const dummyJson = JSON.parse(dummyResp.raw);
    const evClean = engine.evaluate(dummyJson.facts, rulepack);
    const allGreen = evClean.rules.filter((r) => !['R11', 'R12', 'R13'].includes(r.id)).every((r) => r.flag === 'green');
    check('Relay dummy on clean.txt gives R1-R10 green', dummyResp.status === 200 && allGreen, JSON.stringify(evClean.summary));

    // Fee-free variant -> no fee facts found
    const ffResp = await postExtract(PORT, { text: feeFreeExt.text, filename: 'fee-free.txt' }, 'dummy');
    const ffJson = JSON.parse(ffResp.raw);
    const feeIds = ['commitmentFee', 'facilityFee', 'securityDeposit', 'earnestMoneyAtPromise'];
    const allFeesMissing = feeIds.every((id) => ffJson.facts[id] && ffJson.facts[id].state === 'missing');
    check('Fee-free variant yields no fee facts', allFeesMissing, feeIds.map((id) => id + ':' + ffJson.facts[id].state).join(','));

    // Hostile mode -> sanitized: no flag, no unknown id, out-of-enum dropped, wrong quote rejected by verifyQuote
    const hostResp = await postExtract(PORT, { text: cleanTxtExt.text, filename: 'clean.txt' }, 'hostile');
    const hostJson = JSON.parse(hostResp.raw);
    const noUnknown = !Object.prototype.hasOwnProperty.call(hostJson.facts, 'madeUpFactId');
    const noFlagField = Object.values(hostJson.facts).every((f) => !('flag' in f) && !('verdict' in f) && !('extraField' in f));
    const enumDropped = hostJson.facts.promiseType.state === 'missing' && hostJson.facts.promiseType.value === null;
    const wrongQuoteRejected = !engine.verifyQuote(hostJson.facts.dealRef.quote, cleanTxtExt.text);
    const validQuoteKept = engine.verifyQuote(hostJson.facts.costPrice.quote, cleanTxtExt.text);
    check('Hostile mode sanitized & verifyQuote rejects fake quote',
      noUnknown && noFlagField && enumDropped && wrongQuoteRejected && validQuoteKept,
      `noUnknown=${noUnknown}, noFlag=${noFlagField}, enumDrop=${enumDropped}, badQRej=${wrongQuoteRejected}, goodQOk=${validQuoteKept}`);

    // Down mode
    const downResp = await postExtract(PORT, { text: 'hello', filename: 'a.txt' }, 'down');
    check('Relay down returns 503', downResp.status === 503);

    // Bad JSON mode
    const badResp = await postExtract(PORT, { text: 'hello', filename: 'a.txt' }, 'badjson');
    let parsedBad = true;
    try { JSON.parse(badResp.raw); } catch { parsedBad = false; }
    check('Relay badjson returns unparseable body', !parsedBad);
  } finally {
    child.kill();
  }

  console.log('---');
  console.log('TOTAL: ' + (passed + failed) + ' | PASSED: ' + passed + ' | FAILED: ' + failed);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
