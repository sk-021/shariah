'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');

async function main() {
  let responseMode = 'error';
  const server = http.createServer((req, res) => {
    if (responseMode === 'success') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ model: 'gsk_secret_value', facts: {} }));
      return;
    }
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({
      error: 'Model relay request failed.',
      upstreamStatus: 500,
      upstreamCode: 'server_error',
      upstreamMessage: 'mock upstream error'
    }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-reader-test-'));
  try {
    const script = path.join(__dirname, '..', 'scripts', 'eval-reader.js');
    const child = spawn(process.execPath, [script, '--url', `http://127.0.0.1:${server.address().port}`, '--deals', 'A', '--wait', '0'], {
      cwd: tempDir,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const exitCode = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });
    assert.equal(exitCode, 0, stderr);
    assert.match(stdout, /A ERROR/);
    assert.match(stdout, /\| 0\s+\| 0\s+\| 0\s+\| 0\s+\|/);
    const resultFile = fs.readdirSync(tempDir).find((name) => name.startsWith('eval-results-') && name.endsWith('.json'));
    assert.ok(resultFile);
    const saved = JSON.parse(fs.readFileSync(path.join(tempDir, resultFile), 'utf8')).results[0];
    assert.equal(saved.outcome, 'ERROR');
    assert.equal(saved.httpStatus, 502);
    assert.equal(saved.upstreamStatus, 500);
    assert.equal(saved.upstreamCode, 'server_error');
    assert.equal(saved.upstreamMessage, 'mock upstream error');
    assert.equal(saved.exactMatches, 0);
    assert.equal(saved.wronglyMissing, 0);

    responseMode = 'success';
    const sanitizedChild = spawn(process.execPath, [script, '--url', `http://127.0.0.1:${server.address().port}`, '--deals', 'A'], {
      cwd: tempDir,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let sanitizedOut = '';
    let sanitizedErr = '';
    sanitizedChild.stdout.on('data', (chunk) => { sanitizedOut += chunk; });
    sanitizedChild.stderr.on('data', (chunk) => { sanitizedErr += chunk; });
    const sanitizedCode = await new Promise((resolve, reject) => {
      sanitizedChild.on('error', reject);
      sanitizedChild.on('close', resolve);
    });
    assert.equal(sanitizedCode, 0, sanitizedErr);
    assert.match(sanitizedOut, /Model: redacted-model/);
    const sanitizedFile = fs.readdirSync(tempDir).find((name) => name.includes('redacted-model'));
    assert.ok(sanitizedFile);
    const sanitizedSaved = JSON.parse(fs.readFileSync(path.join(tempDir, sanitizedFile), 'utf8'));
    assert.equal(sanitizedSaved.model, 'redacted-model');
    assert.equal(sanitizedFile.includes('gsk_'), false);
    console.log('PASS: evaluator reports ERROR metadata and sanitizes model output');
  } finally {
    server.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
