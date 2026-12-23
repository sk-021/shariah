'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const review = fs.readFileSync(path.join(__dirname, '..', 'review.html'), 'utf8');
const confirmAt = review.indexOf("window.confirm('Start over? Unsigned edits and decisions will be cleared.')", review.indexOf('function handleFileUpload'));
const fetchAt = review.indexOf('return fetch(relayUrl', review.indexOf('function handleFileUpload'));
assert.ok(confirmAt >= 0 && confirmAt < fetchAt, 'upload confirmation must happen before the relay request');
assert.match(review, /if \(hasUnsignedWork && !window\.confirm[\s\S]*?cancelledInput\.value = ''/);

const successStart = review.indexOf("state.auditLog = [];", fetchAt);
const uploadAudit = review.indexOf("addAudit('upload'", successStart);
assert.ok(successStart >= 0 && uploadAudit > successStart, 'successful upload must reset audit history before recording upload');
for (const reset of ['factErrors = {};', 'loggedOverrideReasons = {};', 'lastOverrideReason = {};']) {
  const at = review.indexOf(reset, successStart);
  assert.ok(at >= successStart && at < uploadAudit, reset + ' must clear before upload audit event');
}

assert.ok(review.includes("? '<span>Ambiguous</span><br>' + buildControl(item.id, item.meta, entry) : buildControl(item.id, item.meta, entry)"), 'ambiguous null facts must retain an editable control');
assert.match(review, /No single quote\. Check the document for conflicting statements\./);
assert.match(review, /Facts confirmed by scholar: /);
assert.match(review, /e\.action === 'upload'/);
assert.match(review, /factEntry\.state === 'ambiguous'[\s\S]*?AMBIGUOUS_NO_QUOTE_MESSAGE/);
assert.match(review, /relayError\.upstreamCode = errorData && errorData\.upstreamCode/);
assert.match(review, /err\.upstreamCode === 'json_validate_failed'[\s\S]*?'The AI returned an unreadable result\. Retry in 90 seconds or use a sample\.'/);
assert.match(review, /AI service is busy\. Wait 60 seconds and retry\./);
assert.doesNotMatch(review, /failed_generation/);
assert.match(review, /Record signed and locked by '\s*\+ state\.scholarName \+ ' on '\s*\+ formatLocalTimestamp\(state\.signedAt\)/);
assert.match(review, /spec\.type === 'enum'[\s\S]*?before = displayEnum\(before\)[\s\S]*?after = displayEnum\(after\)/);
assert.match(review, /formatAuditDetail\(ev\.detail, ev\.action\)/);
console.log('PASS: review upload lifecycle, display formatting, and relay error messaging are present');
