'use strict';

const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, 'samples.json');
const outPath = path.join(__dirname, 'samples.js');

const raw = fs.readFileSync(srcPath, 'utf8');
const parsed = JSON.parse(raw);

const output = [
  '// Generated from engine/samples.json by engine/build-samples.js.',
  '// Do not edit by hand.',
  '(function (root) {',
  '  \'use strict\';',
  '  var SAMPLES = ' + JSON.stringify(parsed, null, 2) + ';',
  '  if (typeof module !== \'undefined\' && module.exports) {',
  '    module.exports = SAMPLES;',
  '  }',
  '  if (typeof window !== \'undefined\') {',
  '    window.SAMPLES = SAMPLES;',
  '  } else if (root && typeof root === \'object\') {',
  '    root.SAMPLES = SAMPLES;',
  '  }',
  '})(typeof globalThis !== \'undefined\' ? globalThis : this);',
  ''
].join('\n');

fs.writeFileSync(outPath, output, 'utf8');
console.log('Generated ' + path.relative(process.cwd(), outPath) + ' from engine/samples.json');
