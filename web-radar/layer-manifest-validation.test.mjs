import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLayerManifest } from './layer-manifest-validation.mjs';

const allowedMaps = new Set(['零号大坝']);
function manifest(image) {
  return {
    schemaVersion: 1,
    coordinateSystem: 'normalized-image-uv',
    policy: {
      calibration: 'PENDING',
      pointCoordinatesMustBeLayerScoped: true,
      neverConnectPointsAcrossLayersWithoutVerifiedVerticalTransition: true,
      verification: 'Image registration does not verify POI coordinates or walkable paths.'
    },
    layers: [{
      id: 'zero-dam-1f',
      map: '零号大坝',
      building: '全图分层',
      floor: '1F',
      image,
      width: 2407,
      height: 1966,
      sha256: 'a'.repeat(64),
      calibration: 'PENDING'
    }]
  };
}

test('accepts PNG floor assets produced by the user archive importer', () => {
  const value = manifest('/maps/layers/zero-dam-1f.png');
  assert.equal(validateLayerManifest(value, allowedMaps), value);
});

test('continues to accept existing WebP floor assets', () => {
  const value = manifest('/maps/layers/zero-dam-1f.webp');
  assert.equal(validateLayerManifest(value, allowedMaps), value);
});

test('rejects unsupported image extensions and unsafe paths', () => {
  for (const image of [
    '/maps/layers/zero-dam-1f.jpg',
    '/maps/layers/zero-dam-1f.gif',
    '/maps/layers/../zero-dam-1f.png'
  ]) {
    assert.throws(() => validateLayerManifest(manifest(image), allowedMaps), /unsafe or duplicate image path/);
  }
});

test('rejects duplicate logical map/building/floor even with different IDs and image paths', () => {
  const value = manifest('/maps/layers/zero-dam-1f.png');
  const duplicate = { ...value.layers[0], id: 'zero-dam-1f-copy', image: '/maps/layers/zero-dam-1f-copy.webp' };
  value.layers.push(duplicate);
  assert.throws(() => validateLayerManifest(value, allowedMaps), /duplicate map\/building\/floor layer/);
});

test('treats floor labels case-insensitively when detecting duplicate logical layers', () => {
  const value = manifest('/maps/layers/zero-dam-1f.png');
  value.layers.push({ ...value.layers[0], id: 'zero-dam-1f-copy', floor: '1f', image: '/maps/layers/zero-dam-1f-copy.webp' });
  assert.throws(() => validateLayerManifest(value, allowedMaps), /duplicate map\/building\/floor layer/);
});
