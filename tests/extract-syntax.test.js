'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const source = path.join(__dirname, '..', 'functions', 'extract.js');
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'extract-syntax-'));
const moduleCopy = path.join(tempDir, 'extract.mjs');

try {
  fs.copyFileSync(source, moduleCopy);
  const result = spawnSync(process.execPath, ['--check', moduleCopy], { encoding: 'utf8' });
  assert.equal(result.status, 0, `functions/extract.js must parse as an ES module:\n${result.stderr || result.stdout}`);
  console.log('PASS: functions/extract.js parses as an ES module');
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
