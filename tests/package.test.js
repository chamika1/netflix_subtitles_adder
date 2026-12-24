const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

test('Windows ZIP inputs include all manifest and popup dependencies at the archive root', () => {
  const bat = fs.readFileSync(path.join(root, 'package-extension.bat'), 'utf8');
  const match = bat.match(/Compress-Archive -Path (.+?) -DestinationPath/);
  assert.ok(match, 'explicit ZIP input list');
  const inputs = match[1].split(',').map(p => p.replace(/\\/g, '/'));
  const manifest = require('../extension/manifest.json');
  const html = fs.readFileSync(path.join(root, 'extension', manifest.action.default_popup), 'utf8');
  const required = new Set(['manifest.json', manifest.action.default_popup,
    ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon),
    ...manifest.content_scripts.flatMap(s => [...s.js, ...s.css]),
    ...[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1])]);
  for (const file of required) {
    assert.ok(inputs.includes('extension/' + file), 'missing ZIP root file: ' + file);
  }
  for (const input of inputs) assert.ok(fs.existsSync(path.join(root, input)), 'missing input: ' + input);
  assert.equal(new Set(inputs.map(p => path.basename(p))).size, inputs.length, 'no duplicate ZIP root names');
});
