#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function parseArgs(argv) {
  const opts = {};
  for (let i = 2; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!value || !['--url', '--deals', '--wait'].includes(key)) throw new Error('Invalid arguments.');
    opts[key.slice(2)] = value;
  }
  if (!opts.url || !opts.deals) throw new Error('Usage: node scripts/eval-reader.js --url <site> --deals A,B,C,D,E,F --wait 65');
  opts.wait = Math.max(0, Number(opts.wait || 65));
  opts.deals = opts.deals.split(',').map((item) => item.trim().toUpperCase()).filter(Boolean);
  return opts;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function post(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  let data = {};
  try { data = await response.json(); } catch (e) {}
  return { response, data };
}

async function evaluateDeal(site, id, fallbackWait) {
  const dir = path.join(__dirname, '..', 'tests', 'fixtures', 'deals');
  const txtFile = fs.readdirSync(dir).find((name) => name.startsWith(id + '-') && name.endsWith('.txt'));
  if (!txtFile) throw new Error('No text fixture for deal ' + id);
  const expectedName = txtFile.replace(/\.txt$/, '.expected-facts.json');
  const expected = JSON.parse(fs.readFileSync(path.join(dir, expectedName), 'utf8')).facts;
  const text = fs.readFileSync(path.join(dir, txtFile), 'utf8');
  const started = Date.now();
  let result;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    result = await post(new URL('/extract', site).toString(), { text, filename: txtFile });
    if (![429, 413].includes(result.response.status) || attempt === 1) break;
    const delay = Number(result.data.retryAfterSeconds);
    await sleep((delay > 0 ? delay : fallbackWait) * 1000);
  }
  const actual = result.data && result.data.facts || {};
  const mismatches = [];
  let exactMatches = 0;
  let wrongValues = 0;
  let wronglyMissing = 0;
  let invented = 0;
  for (const [fact, exp] of Object.entries(expected)) {
    const got = actual[fact] || { value: null, state: 'missing' };
    if (got.value === exp.value && got.state === exp.state) {
      exactMatches += 1;
      continue;
    }
    let kind = 'wrong value';
    if (exp.state === 'missing' && got.state === 'found') { kind = 'INVENTED'; invented += 1; }
    else if (exp.state !== 'missing' && got.state === 'missing') { kind = 'wrongly missing'; wronglyMissing += 1; }
    else wrongValues += 1;
    mismatches.push({ fact, expected: { value: exp.value, state: exp.state }, got: { value: got.value, state: got.state }, kind });
  }
  return {
    deal: id,
    fixture: txtFile,
    exactMatches,
    wrongValues,
    wronglyMissing,
    invented,
    secondsTaken: Number(((Date.now() - started) / 1000).toFixed(2)),
    httpStatus: result.response.status,
    mismatches
  };
}

async function main() {
  let opts;
  try { opts = parseArgs(process.argv); } catch (err) { console.error(err.message); process.exitCode = 2; return; }
  const results = [];
  for (const deal of opts.deals) {
    const item = await evaluateDeal(opts.url, deal, opts.wait);
    results.push(item);
    console.log(`${item.deal}: exact matches ${item.exactMatches}, wrong values ${item.wrongValues}, wrongly missing ${item.wronglyMissing}, INVENTED ${item.invented}, ${item.secondsTaken}s`);
    for (const mismatch of item.mismatches) {
      console.log(`  ${mismatch.fact}: expected ${JSON.stringify(mismatch.expected)}, got ${JSON.stringify(mismatch.got)} (${mismatch.kind})`);
    }
  }
  const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const model = (process.env.GROQ_MODEL || 'unknown').replace(/[^A-Za-z0-9._-]/g, '_');
  const output = path.resolve(`eval-results-${model}-${timestamp}.json`);
  fs.writeFileSync(output, JSON.stringify({ model, createdAt: new Date().toISOString(), results }, null, 2) + '\n');
  console.log('Saved ' + path.basename(output));
}

main().catch((err) => { console.error(err.message); process.exitCode = 1; });
