'use strict';

const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, '..', 'docs', 'rulepack-v2.json');
const outPath = path.join(__dirname, 'rulepack.js');

const raw = fs.readFileSync(srcPath, 'utf8');
const parsed = JSON.parse(raw);

const banner = [
  '// Generated from docs/rulepack-v2.json by engine/build-rulepack.js.',
  '// Do not edit by hand.',
  '(function (root) {',
  '  \'use strict\';',
  '  var RULEPACK = ' + JSON.stringify(parsed, null, 2) + ';',
  '  if (typeof module !== \'undefined\' && module.exports) {',
  '    module.exports = RULEPACK;',
  '  }',
  '  if (typeof window !== \'undefined\') {',
  '    window.RULEPACK = RULEPACK;',
  '  } else if (root && typeof root === \'object\') {',
  '    root.RULEPACK = RULEPACK;',
  '  }',
  '})(typeof globalThis !== \'undefined\' ? globalThis : this);',
  ''
].join('\n');

fs.writeFileSync(outPath, banner, 'utf8');
console.log('Generated ' + path.relative(process.cwd(), outPath) + ' from docs/rulepack-v2.json');
