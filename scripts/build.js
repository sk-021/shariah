'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const siteFiles = [
  'index.html',
  'review.html',
  'commodity.html',
  '404.html',
  '_redirects',
  '_headers',
  'engine',
  'reader',
  'vendor'
];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const entry of siteFiles) {
  fs.cpSync(path.join(root, entry), path.join(dist, entry), { recursive: true });
}
console.log('Built static site into dist/');
