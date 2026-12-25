import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const start = html.indexOf('function loadImage(){');
assert.notEqual(start, -1, 'loadImage must exist');
const end = html.indexOf("\n$('clearMap')", start);
assert.notEqual(end, -1, 'loadImage must end before the clear-map handler');
const loader = html.slice(start, end);
const gate = loader.indexOf('if(layer){\n  const asset=layerAssetStatus.get(layer.id);');
const imageRequest = loader.indexOf('if(src){');
assert.ok(gate >= 0, 'floor layer must consult the server asset status');
assert.ok(imageRequest > gate, 'asset integrity gate must run before requesting the image');
assert.match(loader, /asset\?\.available!==true/, 'unverified or unavailable assets must fail closed');
assert.match(loader, /asset\?\.integrity==='mismatch'/, 'integrity mismatch must be reported');
assert.match(loader, /fail\(reason\+/,
  'unavailable floor assets must enter the existing failure path and disable calibration');
console.log('Floor-layer runtime gate tests passed.');
