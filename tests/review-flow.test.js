'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const review = fs.readFileSync(path.join(__dirname, '..', 'review.html'), 'utf8');
const confirmAt = review.indexOf("window.confirm('Start over? Unsigned edits and decisions will be cleared.')", review.indexOf('function handleFileUpload'));
const fetchAt = review.indexOf('return fetch(relayUrl', review.indexOf('function handleFileUpload'));
assert.ok(confirmAt >= 0 && confirmAt < fetchAt, 'upload confirmation must happen before the relay request');
assert.match(review, /if \(hasUnsignedWork && !window\.confirm[\s\S]*?cancelledInput\.value = ''/);

const clearAt = review.indexOf('clearDeal(normalizeFacts(cleanFacts));', fetchAt);
const uploadAudit = review.indexOf("addAudit('upload'", fetchAt);
assert.ok(clearAt > fetchAt && uploadAudit > clearAt, 'successful upload must clear the old deal before recording upload');
const clearBody = review.slice(review.indexOf('function clearDeal(facts)'), review.indexOf('function evaluateCurrent()'));
for (const reset of ['uploadRun += 1;', 'state.decisions = {};', 'state.checks = {};', "state.dealStage = '';", 'state.signedAt = null;', 'state.frozen = null;', 'state.auditLog = [];', 'factErrors = {};', 'lastNotes = {};']) {
  assert.ok(clearBody.includes(reset), reset + ' must clear with the deal');
}
const lateAt = review.indexOf('stamp !== reviewStamp()', fetchAt);
assert.ok(lateAt > fetchAt && lateAt < clearAt, 'a late upload result must be dropped before anything is cleared');
assert.doesNotMatch(review, /filename: file\.name/, 'the file name must not leave the browser');
assert.match(review, /No single quote\. Check the document for conflicting statements\./);
assert.match(review, /Facts confirmed by officer: /);
assert.match(review, /e\.action === 'upload'/);
assert.match(review, /factEntry\.state === 'ambiguous'[\s\S]*?AMBIGUOUS_NO_QUOTE_MESSAGE/);
assert.match(review, /relayError\.upstreamCode = errorData && errorData\.upstreamCode/);
assert.match(review, /err\.upstreamCode === 'json_validate_failed'[\s\S]*?'The AI returned an unreadable result\. Retry in 90 seconds or use a sample\.'/);
assert.match(review, /AI service is busy\. Wait 60 seconds and retry\./);
assert.doesNotMatch(review, /failed_generation/);
assert.match(review, /Record signed and locked by '\s*\+ state\.officerName \+ ' on '\s*\+ formatLocalTimestamp\(state\.signedAt\)/);
assert.match(review, /spec\.type === 'enum'[\s\S]*?before = displayEnum\(before\)[\s\S]*?after = displayEnum\(after\)/);
assert.match(review, /formatAuditDetail\(ev\.detail, ev\.action\)/);

// Officer role: routes findings, never rules.
for (const text of ['Return to business', 'Refer to ISSC', 'Close with evidence', 'Officer name (required to confirm or sign)']) {
  assert.ok(review.includes(text), text + ' must be present');
}
assert.match(review, /function canClose\(rule\) \{\s*return rule\.flag === 'amber';/, 'only amber findings can be closed by the officer');
const siteText = ['review.html', 'index.html', 'commodity.html', '404.html']
  .map((name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8').replace(/base64,[A-Za-z0-9+/=]+/g, '')).join('\n');
assert.doesNotMatch(siteText, /\b(compliant|non-compliant|halal|haram|approved)\b/i, 'product text must not claim a ruling');
assert.doesNotMatch(siteText, /official CBUAE text not yet checked|unofficial source copy|awaits scholar/i, 'stale source claims must be gone');
assert.doesNotMatch(siteText, /demo\.html/, 'pages must not link to the retired demo');
assert.doesNotMatch(siteText + fs.readFileSync(path.join(__dirname, '..', 'docs', 'rulepack-v2.json'), 'utf8'), /\u2014/, 'no em dashes');

// Every rule must be traceable: each UAE reference has an official https link, each AAOIFI clause an own-words note.
const pack = require('../engine/rulepack.js');
const official = /^https:\/\/(uaelegislation\.gov\.ae|rulebook\.centralbank\.ae|www\.centralbank\.ae|aaoifi\.com)\//;
for (const source of pack.sources) assert.match(source.url, official, source.id + ' must link to the issuer');
for (const rule of pack.rules) {
  assert.ok(rule.uae.length + rule.ss8.length > 0, rule.id + ' needs a source');
  for (const item of rule.uae) {
    assert.match(item.url, official, rule.id + ' ' + item.ref);
    assert.ok(pack.sources.some((source) => source.id === item.source), rule.id + ' cites an unlisted source');
  }
  for (const clause of rule.ss8) assert.ok(pack.clauses[clause], rule.id + ' clause ' + clause + ' has no note');
  for (const check of rule.officerChecks || []) assert.match(check.url, official, check.id);
}
const checkIds = pack.rules.flatMap((rule) => (rule.officerChecks || []).map((check) => check.id));
assert.equal(new Set(checkIds).size, checkIds.length, 'hand check ids must be unique');
console.log('PASS: review upload lifecycle, display formatting, and relay error messaging are present');
