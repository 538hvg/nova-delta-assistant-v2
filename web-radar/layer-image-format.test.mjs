import assert from 'node:assert/strict';
import { imageFormat, imageDimensions, assertImageExtensionMatchesFormat } from './layer-image-format.js';

function png(width, height) {
  const data = Buffer.alloc(24);
  data.set([0x89, 0x50, 0x4e, 0x47], 0);
  data.writeUInt32BE(width, 16);
  data.writeUInt32BE(height, 20);
  return data;
}

function webp(width, height) {
  const payload = Buffer.alloc(5);
  payload[0] = 0x2f;
  const w = width - 1, h = height - 1;
  payload[1] = w & 255;
  payload[2] = ((w >> 8) & 63) | ((h & 3) << 6);
  payload[3] = (h >> 2) & 255;
  payload[4] = (h >> 10) & 15;
  const chunk = Buffer.alloc(8);
  chunk.write('VP8L', 0, 'ascii');
  chunk.writeUInt32LE(payload.length, 4);
  const body = Buffer.concat([chunk, payload, Buffer.from([0])]);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.write('WEBP', 8, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  return Buffer.concat([header, body]);
}

const pngData = png(4096, 4096);
assert.equal(imageFormat(pngData), 'PNG');
assert.deepEqual(imageDimensions(pngData), { width: 4096, height: 4096, format: 'PNG' });
assert.equal(assertImageExtensionMatchesFormat('/maps/layers/floor.png', 'PNG'), true);
assert.throws(() => assertImageExtensionMatchesFormat('/maps/layers/floor.jpg', 'PNG'), /bytes are PNG.*expected \.png/);

const webpData = webp(640, 480);
assert.equal(imageFormat(webpData), 'WebP');
assert.deepEqual(imageDimensions(webpData), { width: 640, height: 480, format: 'WebP' });
assert.equal(assertImageExtensionMatchesFormat('/maps/layers/floor.webp', 'WebP'), true);
assert.throws(() => assertImageExtensionMatchesFormat('/maps/layers/floor.png', 'WebP'), /bytes are WebP.*expected \.webp/);

assert.throws(() => imageFormat(Buffer.from('not an image')), /unsupported image encoding/);
assert.throws(() => assertImageExtensionMatchesFormat('floor.gif', 'GIF'), /unsupported declared image format/);
console.log('Layer image format tests passed: PNG/WebP signatures, dimensions, matching and mismatched extensions.');
