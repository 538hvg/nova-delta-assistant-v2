import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.join(root, 'map-coordinate-guard.js'), 'utf8');
const context = {};
vm.runInNewContext(source, context);
const canUse = context.NovaMapCoordinateGuard.canUseMapCoordinates;
assert.equal(canUse({ imageLoaded: false, layerSelected: false, layerImageLoadState: 'none' }), false);
assert.equal(canUse({ imageLoaded: true, layerSelected: false, layerImageLoadState: 'none' }), true);
assert.equal(canUse({ imageLoaded: true, layerSelected: true, layerImageLoadState: 'pending' }), false);
assert.equal(canUse({ imageLoaded: true, layerSelected: true, layerImageLoadState: 'missing' }), false);
assert.equal(canUse({ imageLoaded: true, layerSelected: true, layerImageLoadState: 'mismatch' }), false);
assert.equal(canUse({ imageLoaded: true, layerSelected: true, layerImageLoadState: 'ready' }), true);
console.log('Map coordinate guard tests passed.');
