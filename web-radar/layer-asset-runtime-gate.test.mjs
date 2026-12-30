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

assert.match(html, /async function loadLayerManifest\(\)\{const generation=\+\+layerManifestRefreshGeneration;layerAssetStatus=new Map\(\);try\{/,
  'layer status must be cleared before a refresh so stale availability cannot authorize an image');
assert.match(html, /async function refreshMapAssetStatus\(\)\{const generation=\+\+mapAssetRefreshGeneration;mapAssetStatus=new Map\(\);try\{/,
  'basemap status must be cleared before a refresh so stale availability cannot authorize an image');
assert.match(html, /async function refreshMapAssetStatus\(\)\{const generation=\+\+mapAssetRefreshGeneration;/,
  'overlapping basemap refreshes must receive distinct generations');
assert.match(html, /if\(generation!==mapAssetRefreshGeneration\)return;/,
  'late basemap responses must not overwrite the newest integrity status');
assert.match(html, /async function loadLayerManifest\(\)\{const generation=\+\+layerManifestRefreshGeneration;/,
  'overlapping layer-manifest refreshes must receive distinct generations');

const mapGate = loader.indexOf('if(bundledMap){');
assert.ok(mapGate >= 0, 'bundled default basemaps must consult the server asset status');
assert.ok(imageRequest > mapGate, 'bundled basemap integrity gate must run before requesting the image');
assert.match(loader, /mapAssetStatus\.get\(state\.map\)/, 'bundled basemap status must be selected by map name');
assert.match(loader, /asset\?\.available!==true/, 'bundled basemaps must fail closed when not verified');
assert.match(loader, /fallbackAsset=layerAssetStatus\.get\(overview\.id\)/,
  'overview fallback must consult the server layer asset status');

console.log('Map and floor-layer runtime asset gate tests passed.');
