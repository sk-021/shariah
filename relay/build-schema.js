'use strict';

const fs = require('fs');
const path = require('path');

const rulepackPath = path.join(__dirname, '..', 'docs', 'rulepack-v2.json');
const outPath = path.join(__dirname, 'schema.json');

const rulepack = JSON.parse(fs.readFileSync(rulepackPath, 'utf8'));

function valueSchemaForFact(fact) {
  if (fact.type === 'bool') {
    return { type: ['boolean', 'null'] };
  }
  if (fact.type === 'number') {
    return { type: ['number', 'null'] };
  }
  if (fact.type === 'enum') {
    const vals = Array.isArray(fact.values) ? fact.values.slice() : [];
    return { type: ['string', 'null'], enum: vals.concat([null]) };
  }
  return { type: ['string', 'null'] };
}

const properties = {};
const required = [];

for (const fact of rulepack.facts) {
  properties[fact.id] = {
    type: 'object',
    additionalProperties: false,
    required: ['value', 'quote', 'locator', 'confidence', 'state'],
    properties: {
      value: valueSchemaForFact(fact),
      quote: { type: 'string' },
      locator: { type: 'string' },
      confidence: { type: 'number' },
      state: { type: 'string', enum: ['found', 'missing', 'ambiguous'] }
    }
  };
  required.push(fact.id);
}

const schema = {
  name: 'shariahos_murabaha_facts',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['facts'],
    properties: {
      facts: {
        type: 'object',
        additionalProperties: false,
        required: required,
        properties: properties
      }
    }
  }
};

fs.writeFileSync(outPath, JSON.stringify(schema, null, 2) + '\n', 'utf8');
console.log('Generated ' + path.relative(process.cwd(), outPath) + ' with ' + required.length + ' fact fields');
