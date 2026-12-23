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
  opts.wait = Math.max(0, Number(opts.wait || 0));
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
  for (let attempt = 0; attempt < 3; attempt += 1) {
    result = await post(new URL('/extract', site).toString(), { text, filename: txtFile });
    if (![429, 413].includes(result.response.status) || attempt === 2) break;
    const retryAfter = Number(result.data.retryAfterSeconds) || 0;
    const waitSeconds = Math.max(20, retryAfter + 5, fallbackWait || 0);
    await sleep(waitSeconds * 1000);
  }

  const base = {
    deal: id,
    fixture: txtFile,
    httpStatus: result.response.status,
    upstreamStatus: result.data.upstreamStatus == null ? null : result.data.upstreamStatus,
    upstreamCode: result.data.upstreamCode == null ? null : result.data.upstreamCode,
    upstreamMessage: typeof result.data.upstreamMessage === 'string' ? result.data.upstreamMessage : '',
    usage: result.data.usage || null,
    model: result.data.model || null,
    secondsTaken: Number(((Date.now() - started) / 1000).toFixed(2)),
    mismatches: []
  };
  if (result.response.status !== 200) {
    return Object.assign(base, {
      outcome: 'ERROR', exactMatches: 0, wrongValues: 0, wronglyMissing: 0, invented: 0
    });
  }

  const actual = result.data.facts || {};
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
    base.mismatches.push({ fact, expected: { value: exp.value, state: exp.state }, got: { value: got.value, state: got.state }, kind });
  }
  return Object.assign(base, { outcome: 'OK', exactMatches, wrongValues, wronglyMissing, invented });
}

async function main() {
  let opts;
  try { opts = parseArgs(process.argv); } catch (err) { console.error(err.message); process.exitCode = 2; return; }
  const results = [];
  let model = null;
  for (const deal of opts.deals) {
    const item = await evaluateDeal(opts.url, deal, opts.wait);
    results.push(item);
    if (!model && item.model) model = item.model;
    for (const mismatch of item.mismatches) {
      console.log(`${item.deal} ${mismatch.fact}: expected ${JSON.stringify(mismatch.expected)}, got ${JSON.stringify(mismatch.got)} (${mismatch.kind})`);
    }
  }
  model = model || 'unknown';
  let safeModel = String(model).replace(/[^A-Za-z0-9._-]/g, '_');
  if (/^gsk_/i.test(safeModel)) safeModel = 'redacted-model';
  const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const output = path.resolve(`eval-results-${safeModel}-${timestamp}.json`);
  fs.writeFileSync(output, JSON.stringify({ model: safeModel, createdAt: new Date().toISOString(), results }, null, 2) + '\n');

  const columns = ['deal', 'status', 'matches', 'wrong', 'wrongly missing', 'invented', 'prompt_tokens', 'completion_tokens', 'seconds'];
  const rows = results.map((item) => [
    item.deal + (item.outcome === 'ERROR' ? ' ERROR' : ''),
    item.httpStatus,
    item.exactMatches,
    item.wrongValues,
    item.wronglyMissing,
    item.invented,
    item.usage && item.usage.prompt_tokens != null ? item.usage.prompt_tokens : '-',
    item.usage && item.usage.completion_tokens != null ? item.usage.completion_tokens : '-',
    item.secondsTaken
  ].map(String));
  const widths = columns.map((column, index) => Math.max(column.length, ...rows.map((row) => row[index].length)));
  const line = (row) => '| ' + row.map((cell, index) => cell.padEnd(widths[index])).join(' | ') + ' |';
  console.log(line(columns));
  console.log('|-' + widths.map((width) => '-'.repeat(width)).join('-|-') + '-|');
  for (const row of rows) console.log(line(row));
  console.log('Model: ' + safeModel);
  console.log('Saved ' + path.basename(output));
}

main().catch((err) => { console.error(err.message); process.exitCode = 1; });
