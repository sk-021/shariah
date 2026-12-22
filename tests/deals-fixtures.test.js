'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../engine/engine.js');
const rulepack = require('../engine/rulepack.js');
const schema = require('../relay/schema.json').schema.properties.facts.required;

const fixtureDir = path.join(__dirname, 'fixtures', 'deals');
const factsFiles = fs.readdirSync(fixtureDir).filter((name) => name.endsWith('.expected-facts.json')).sort();
assert.equal(factsFiles.length, 6, 'expected six synthetic deal fixture sets');

for (const factsFile of factsFiles) {
  const expectedFacts = JSON.parse(fs.readFileSync(path.join(fixtureDir, factsFile), 'utf8'));
  const expectedFlags = JSON.parse(fs.readFileSync(path.join(fixtureDir, `${expectedFacts.deal}-${expectedFacts.name}.expected-flags.json`), 'utf8'));
  const document = fs.readFileSync(path.join(fixtureDir, expectedFacts.document), 'utf8');
  const fields = Object.keys(expectedFacts.facts).sort();
  assert.deepEqual(fields, [...schema].sort(), `${expectedFacts.deal} must include every relay schema field`);

  for (const [field, entry] of Object.entries(expectedFacts.facts)) {
    assert.ok(Object.hasOwn(entry, 'value'), `${expectedFacts.deal}.${field} must declare a value`);
    assert.ok(Object.hasOwn(entry, 'sentenceId'), `${expectedFacts.deal}.${field} must declare its source sentence`);
    if (entry.state === 'missing') {
      assert.equal(entry.value, null, `${expectedFacts.deal}.${field} missing values must be null`);
      assert.equal(entry.sentenceId, null, `${expectedFacts.deal}.${field} missing values must not invent a source sentence`);
    } else {
      assert.ok(entry.quote, `${expectedFacts.deal}.${field} must include an evidence sentence`);
      const evidenceQuotes = [entry.quote].concat(entry.additionalQuotes || []);
      for (const quote of evidenceQuotes) {
        assert.ok(quote, `${expectedFacts.deal}.${field} evidence quotes must be non-empty`);
        assert.ok(document.includes(quote), `${expectedFacts.deal}.${field} quote must occur verbatim in its text document`);
      }
    }
  }

  const actual = engine.evaluate(expectedFacts.facts, rulepack).rules
    .filter((rule) => /^R([1-9]|10)$/.test(rule.id))
    .map((rule) => ({ id: rule.id, state: rule.flag, reason: rule.reason }));
  assert.deepEqual(actual, expectedFlags.rules, `${expectedFacts.deal} expected rule states and reasons must match engine output`);
  assert.deepEqual(actual.map((rule) => rule.id).sort(), Array.from({ length: 10 }, (_, i) => `R${i + 1}`).sort());
  console.log(`PASS: ${expectedFacts.deal} facts and expected rule states match (${actual.length} rules)`);
}

console.log(`TOTAL: ${factsFiles.length * 10} rule evaluations across ${factsFiles.length} deals | PASSED | FAILED: 0`);
